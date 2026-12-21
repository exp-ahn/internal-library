import 'server-only'

import { and, count, eq, isNull } from 'drizzle-orm'

import { isOperator, type Actor } from '@/modules/accounts/session'
import { setLockedCopyStatus } from '@/modules/catalog/service'
import { isUniqueViolation } from '@/server/constraint'
import { getDb } from '@/server/db'
import { getEnv } from '@/server/env'
import { authUsers, bookCopies, loans } from '@/server/schema'

import { loanDueOn } from './dates'

type CheckoutResult =
  | 'checked_out'
  | 'borrower_unavailable'
  | 'copy_unavailable'
  | 'loan_limit_reached'

export async function checkoutCopy(
  actor: Actor,
  input: { borrowerEmail: string; inventoryCode: string },
): Promise<CheckoutResult> {
  if (!isOperator(actor)) throw new Error('Operator role required')
  const env = getEnv()

  try {
    return await getDb().transaction(
      async (tx): Promise<CheckoutResult> => {
        // Keep borrower then copy lock order for both checkout and closure.
        const [borrower] = await tx
          .select({ id: authUsers.id, banned: authUsers.banned })
          .from(authUsers)
          .where(eq(authUsers.email, input.borrowerEmail))
          .for('no key update')
        if (!borrower || borrower.banned) return 'borrower_unavailable'

        const [copy] = await tx
          .select({ id: bookCopies.id, status: bookCopies.inventoryStatus })
          .from(bookCopies)
          .where(eq(bookCopies.inventoryCode, input.inventoryCode))
          .for('no key update')
        if (!copy || copy.status !== 'in_service') return 'copy_unavailable'

        const [openLoan] = await tx
          .select({ id: loans.id })
          .from(loans)
          .where(and(eq(loans.bookCopyId, copy.id), isNull(loans.closedAt)))
          .limit(1)
        if (openLoan) return 'copy_unavailable'

        const [activeLoans] = await tx
          .select({ total: count() })
          .from(loans)
          .where(and(eq(loans.borrowerId, borrower.id), isNull(loans.closedAt)))
        if (activeLoans.total >= env.MAX_ACTIVE_LOANS)
          return 'loan_limit_reached'

        const checkedOutAt = new Date()
        await tx.insert(loans).values({
          bookCopyId: copy.id,
          borrowerId: borrower.id,
          checkedOutById: actor.id,
          checkedOutAt,
          dueOn: loanDueOn(
            checkedOutAt,
            env.LIBRARY_TIME_ZONE,
            env.LOAN_PERIOD_DAYS,
          ),
        })
        return 'checked_out'
      },
      { isolationLevel: 'read committed' },
    )
  } catch (error) {
    if (isUniqueViolation(error, 'loan_one_open_per_copy'))
      return 'copy_unavailable'
    throw error
  }
}

export async function closeLoan(
  actor: Actor,
  loanId: string,
  reason: 'returned' | 'lost',
) {
  if (!isOperator(actor)) throw new Error('Operator role required')

  return getDb().transaction(
    async (tx) => {
      const [loan] = await tx
        .select({ borrowerId: loans.borrowerId, copyId: loans.bookCopyId })
        .from(loans)
        .where(eq(loans.id, loanId))
      if (!loan) return 'loan_missing'

      await tx
        .select({ id: authUsers.id })
        .from(authUsers)
        .where(eq(authUsers.id, loan.borrowerId))
        .for('no key update')
      await tx
        .select({ id: bookCopies.id })
        .from(bookCopies)
        .where(eq(bookCopies.id, loan.copyId))
        .for('no key update')

      const [current] = await tx
        .select({ reason: loans.closureReason })
        .from(loans)
        .where(eq(loans.id, loanId))
      if (!current) return 'loan_missing'
      if (current.reason)
        return current.reason === reason ? 'closed' : 'already_closed'

      await tx
        .update(loans)
        .set({
          closedAt: new Date(),
          closedById: actor.id,
          closureReason: reason,
        })
        .where(eq(loans.id, loanId))
      if (reason === 'lost') await setLockedCopyStatus(tx, loan.copyId, 'lost')
      return 'closed'
    },
    { isolationLevel: 'read committed' },
  )
}
