import Link from 'next/link'
import type { ReactNode } from 'react'

import { isOperator, requireActor } from '@/modules/accounts/session'

import { SignOut } from './sign-out'

export default async function LibraryLayout({
  children,
}: {
  children: ReactNode
}) {
  const actor = await requireActor()

  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <Link className="wordmark" href="/books">
            <span className="mark" aria-hidden="true">
              書
            </span>{' '}
            사내 도서관
          </Link>
          <nav className="site-nav" aria-label="주 메뉴">
            <Link href="/books">도서 검색</Link>
            <Link href="/my/loans">내 대출</Link>
            {isOperator(actor) && <Link href="/manage/books">소장본 관리</Link>}
            {isOperator(actor) && (
              <Link href="/manage/loans">대출·반납 관리</Link>
            )}
          </nav>
          <div className="user-tools">
            <span className="user-name">{actor.name}</span>
            <SignOut />
          </div>
        </div>
      </header>
      <main id="main-content" className="wrap site-main">
        {children}
      </main>
    </>
  )
}
