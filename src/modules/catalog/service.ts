import 'server-only'

import { and, eq, isNull } from 'drizzle-orm'

import { isOperator, type Actor } from '@/modules/accounts/session'
import { getDb } from '@/server/db'
import { bookCopies, books, loans } from '@/server/schema'

type NewBook = Pick<
  typeof books.$inferInsert,
  'title' | 'authorsText' | 'isbn13' | 'publisher' | 'categorySlug'
>
type NewCopy = Pick<
  typeof bookCopies.$inferInsert,
  'bookId' | 'inventoryCode' | 'shelfLocation'
>
type Transaction = Parameters<
  Parameters<ReturnType<typeof getDb>['transaction']>[0]
>[0]
type InventoryStatus = typeof bookCopies.$inferSelect.inventoryStatus

export async function registerBook(actor: Actor, book: NewBook) {
  if (!isOperator(actor)) throw new Error('Operator role required')
  const [registered] = await getDb()
    .insert(books)
    .values(book)
    .returning({ id: books.id })
  return registered.id
}

export async function changeBookCategory(
  actor: Actor,
  bookId: string,
  categorySlug: string | null,
) {
  if (!isOperator(actor)) throw new Error('Operator role required')

  const [updated] = await getDb()
    .update(books)
    .set({ categorySlug, updatedAt: new Date() })
    .where(eq(books.id, bookId))
    .returning({ id: books.id })
  return Boolean(updated)
}

export async function registerCopy(actor: Actor, copy: NewCopy) {
  if (!isOperator(actor)) throw new Error('Operator role required')
  const [book] = await getDb()
    .select({ id: books.id })
    .from(books)
    .where(eq(books.id, copy.bookId))
  if (!book) return false

  await getDb().insert(bookCopies).values(copy)
  return true
}

export async function setLockedCopyStatus(
  tx: Transaction,
  copyId: string,
  status: InventoryStatus,
) {
  await tx
    .update(bookCopies)
    .set({ inventoryStatus: status, updatedAt: new Date() })
    .where(eq(bookCopies.id, copyId))
}

export async function changeCopyStatus(
  actor: Actor,
  copyId: string,
  status: InventoryStatus,
) {
  if (!isOperator(actor)) throw new Error('Operator role required')

  return getDb().transaction(async (tx) => {
    const [copy] = await tx
      .select({ id: bookCopies.id })
      .from(bookCopies)
      .where(eq(bookCopies.id, copyId))
      .for('no key update')
    if (!copy) return 'copy_missing'

    const [openLoan] = await tx
      .select({ id: loans.id })
      .from(loans)
      .where(and(eq(loans.bookCopyId, copy.id), isNull(loans.closedAt)))
      .limit(1)
    if (openLoan) return 'loan_open'

    await setLockedCopyStatus(tx, copy.id, status)
    return 'updated'
  })
}
