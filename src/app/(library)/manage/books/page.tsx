import type { Metadata } from 'next'
import Link from 'next/link'

import { CategoryField } from '@/app/(library)/books/category-field'
import { ActionForm } from '@/components/ui/action-form'
import { requireOperator } from '@/modules/accounts/session'
import { listBookCategories } from '@/modules/catalog/queries'

import { registerBookAction } from './actions'

export const metadata: Metadata = { title: '소장본 관리' }

export default async function ManageBooksPage() {
  await requireOperator()
  const categories = await listBookCategories()

  return (
    <>
      <div className="page-intro">
        <h1>소장본 관리</h1>
        <p className="muted">
          판본을 등록한 뒤 도서 상세에서 실물 소장본을 추가하세요.
        </p>
      </div>
      <div className="split">
        <section className="panel stack">
          <h2>새 도서 등록</h2>
          <ActionForm action={registerBookAction} label="도서 등록">
            <label className="field">
              <span>제목</span>
              <input name="title" maxLength={255} required />
            </label>
            <label className="field">
              <span>저자</span>
              <input name="authorsText" maxLength={500} />
            </label>
            <div className="field-row">
              <label className="field">
                <span>출판사</span>
                <input name="publisher" maxLength={255} />
              </label>
              <label className="field">
                <span>ISBN</span>
                <input name="isbn" maxLength={32} />
              </label>
            </div>
            <CategoryField categories={categories} />
          </ActionForm>
        </section>
        <section className="panel stack">
          <h2>기존 도서의 소장본</h2>
          <Link className="button secondary" href="/books">
            도서 찾기
          </Link>
        </section>
      </div>
    </>
  )
}
