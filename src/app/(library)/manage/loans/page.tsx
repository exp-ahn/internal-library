import type { Metadata } from 'next'
import Link from 'next/link'

import { ActionForm } from '@/components/ui/action-form'
import { requireOperator } from '@/modules/accounts/session'
import { isOverdue } from '@/modules/circulation/dates'
import { listOpenLoans, todayAtLibrary } from '@/modules/circulation/queries'

import { checkoutAction, closeLoanAction } from './actions'

export const metadata: Metadata = { title: '대출·반납 관리' }

export default async function ManageLoansPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>
}) {
  await requireOperator()
  const overdueOnly = (await searchParams).status === 'overdue'
  const today = todayAtLibrary()
  const openLoans = await listOpenLoans(overdueOnly, today)

  return (
    <>
      <div className="page-intro">
        <h1>대출·반납 관리</h1>
        <p className="muted">
          직원 이메일과 실물 관리번호로 대출을 처리하세요.
        </p>
      </div>
      <div className="split">
        <section className="panel stack">
          <h2>대출 등록</h2>
          <ActionForm action={checkoutAction} label="대출 등록">
            <label className="field">
              <span>대출자 업무 이메일</span>
              <input name="borrowerEmail" type="email" required />
            </label>
            <label className="field">
              <span>소장본 관리번호</span>
              <input name="inventoryCode" maxLength={64} required />
            </label>
          </ActionForm>
        </section>
        <section className="panel stack">
          <div className="record-title">
            <h2>{overdueOnly ? '연체 목록' : '대출 중'}</h2>
            <Link
              href={
                overdueOnly ? '/manage/loans' : '/manage/loans?status=overdue'
              }
            >
              {overdueOnly ? '전체 대출 보기' : '연체만 보기'}
            </Link>
          </div>
          {openLoans.length === 0 && (
            <p className="muted">
              {overdueOnly
                ? '연체 기록이 없습니다.'
                : '대출 중인 소장본이 없습니다.'}
            </p>
          )}
          <ul className="record-list">
            {openLoans.map((loan) => (
              <li key={loan.id} className="stack">
                <div>
                  <div className="record-title">
                    <strong>{loan.title}</strong>
                    {isOverdue(loan.dueOn, today) && (
                      <span className="tag warning">연체</span>
                    )}
                  </div>
                  <p className="muted">
                    {loan.borrowerName} · {loan.inventoryCode} · 반납 예정{' '}
                    {loan.dueOn}
                  </p>
                </div>
                <ActionForm action={closeLoanAction} label="대출 종료">
                  <input type="hidden" name="loanId" value={loan.id} />
                  <label className="field">
                    <span>{loan.inventoryCode} 처리 사유</span>
                    <select name="reason">
                      <option value="returned">반납</option>
                      <option value="lost">분실</option>
                    </select>
                  </label>
                </ActionForm>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
