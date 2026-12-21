'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import type { FormState } from '@/components/ui/form-state'
import { requireOperator } from '@/modules/accounts/session'
import { checkoutCopy, closeLoan } from '@/modules/circulation/service'

function refreshLoanViews() {
  revalidatePath('/books')
  revalidatePath('/books/[bookId]', 'page')
  revalidatePath('/my/loans')
  revalidatePath('/manage/loans')
}

export async function checkoutAction(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const actor = await requireOperator()
  const parsed = z
    .object({
      borrowerEmail: z.string().trim().toLowerCase().pipe(z.email()),
      inventoryCode: z.string().trim().min(1).max(64),
    })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success)
    return {
      ok: false,
      message: '대출자 이메일과 소장본 관리번호를 확인하세요.',
    }

  const result = await checkoutCopy(actor, parsed.data)
  switch (result) {
    case 'borrower_unavailable':
      return { ok: false, message: '대출 가능한 직원 계정을 찾을 수 없습니다.' }
    case 'copy_unavailable':
      return {
        ok: false,
        message: '해당 관리번호의 소장본은 대출할 수 없습니다.',
      }
    case 'loan_limit_reached':
      return { ok: false, message: '이 직원은 최대 대출 권수에 도달했습니다.' }
    case 'checked_out':
      refreshLoanViews()
      return { ok: true, message: '대출을 등록했습니다.' }
  }
}

export async function closeLoanAction(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const actor = await requireOperator()
  const parsed = z
    .object({ loanId: z.uuid(), reason: z.enum(['returned', 'lost']) })
    .safeParse(Object.fromEntries(form))
  if (!parsed.success)
    return { ok: false, message: '대출 건과 처리 사유를 확인하세요.' }

  const result = await closeLoan(actor, parsed.data.loanId, parsed.data.reason)
  if (result === 'loan_missing')
    return { ok: false, message: '대출 기록을 찾을 수 없습니다.' }
  if (result === 'already_closed')
    return { ok: false, message: '다른 사유로 이미 종료된 대출입니다.' }

  refreshLoanViews()
  return {
    ok: true,
    message:
      parsed.data.reason === 'returned'
        ? '반납을 기록했습니다.'
        : '분실을 기록했습니다.',
  }
}
