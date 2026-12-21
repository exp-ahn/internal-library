import type { Metadata } from 'next'
import Link from 'next/link'

import { requireActor } from '@/modules/accounts/session'
import { isOverdue, libraryDay } from '@/modules/circulation/dates'
import { listMyLoans, todayAtLibrary } from '@/modules/circulation/queries'
import { getEnv } from '@/server/env'

export const metadata: Metadata = { title: '내 대출' }

export default async function MyLoansPage() {
  const actor = await requireActor()
  const records = await listMyLoans(actor.id)
  const current = records.filter((loan) => loan.closedAt === null)
  const past = records.filter((loan) => loan.closedAt !== null)
  const today = todayAtLibrary()
  const timeZone = getEnv().LIBRARY_TIME_ZONE

  return (
    <>
      <div className="page-intro">
        <h1>내 대출</h1>
        <p className="muted">현재 대출과 지난 대출 기록을 확인하세요.</p>
      </div>
      <div className="split">
        <section className="panel stack">
          <h2>대출 중인 책</h2>
          {current.length === 0 && (
            <p className="muted">대출 중인 도서가 없습니다.</p>
          )}
          <ul className="record-list">
            {current.map((loan) => (
              <li key={loan.id}>
                <div className="record-title">
                  <Link href={`/books/${loan.bookId}`}>{loan.title}</Link>
                  {isOverdue(loan.dueOn, today) && (
                    <span className="tag warning">연체</span>
                  )}
                </div>
                <p className="muted">반납 예정 {loan.dueOn}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel stack">
          <h2>지난 대출</h2>
          {past.length === 0 && (
            <p className="muted">종료된 대출이 없습니다.</p>
          )}
          <ul className="record-list">
            {past.map((loan) => (
              <li key={loan.id}>
                <div className="record-title">
                  <Link href={`/books/${loan.bookId}`}>{loan.title}</Link>
                  <span className="tag quiet">
                    {loan.closureReason === 'lost' ? '분실' : '반납'}
                  </span>
                </div>
                {loan.closedAt && (
                  <p className="muted">
                    종료일 {libraryDay(loan.closedAt, timeZone)}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
