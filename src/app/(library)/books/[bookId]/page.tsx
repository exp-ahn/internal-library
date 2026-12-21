import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'

import {
  changeBookCategoryAction,
  changeCopyStatusAction,
  registerCopyAction,
} from '@/app/(library)/manage/books/actions'
import { ActionForm } from '@/components/ui/action-form'
import { isOperator, requireActor } from '@/modules/accounts/session'
import {
  getBook,
  getBookCopies,
  listBookCategories,
} from '@/modules/catalog/queries'
import { INVENTORY_STATUSES } from '@/server/schema'

import { CategoryField } from '../category-field'

const STATUS_LABELS = {
  in_service: '대출 가능',
  damaged: '파손',
  lost: '분실',
  withdrawn: '이용 중지',
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ bookId: string }>
}) {
  const actor = await requireActor()
  const { bookId } = await params
  if (!z.uuid().safeParse(bookId).success) notFound()
  const book = await getBook(bookId)
  if (!book) notFound()

  const operator = isOperator(actor)
  const [copies, categories] = await Promise.all([
    getBookCopies(bookId),
    operator ? listBookCategories() : [],
  ])
  const available = copies.filter(
    (copy) => !copy.onLoan && copy.inventoryStatus === 'in_service',
  ).length

  return (
    <>
      <div className="page-intro">
        <Link href="/books">도서 검색</Link>
        <h1>{book.title}</h1>
        <p className="muted">
          {[
            book.authorsText,
            book.publisher,
            book.isbn13 ? `ISBN ${book.isbn13}` : null,
            book.categoryName ?? '미분류',
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <span className={available > 0 ? 'tag' : 'tag quiet'}>
          대출 가능 {available}권 / 소장 {copies.length}권
        </span>
      </div>
      <div className={operator ? 'split' : undefined}>
        <section className="panel stack">
          <h2>소장 위치</h2>
          {copies.length === 0 && (
            <p className="muted">등록된 소장본이 없습니다.</p>
          )}
          <ul className="record-list">
            {copies.map((copy) => (
              <li key={copy.id} className="stack">
                <div className="record-title">
                  <div>
                    <strong>{copy.shelfLocation}</strong>
                    {operator && <p className="muted">{copy.inventoryCode}</p>}
                  </div>
                  <span
                    className={
                      copy.inventoryStatus === 'in_service' && !copy.onLoan
                        ? 'tag'
                        : 'tag quiet'
                    }
                  >
                    {copy.onLoan
                      ? '대출 중'
                      : STATUS_LABELS[copy.inventoryStatus]}
                  </span>
                </div>
                {operator && !copy.onLoan && (
                  <ActionForm action={changeCopyStatusAction} label="상태 변경">
                    <input type="hidden" name="copyId" value={copy.id} />
                    <label className="field">
                      <span>소장본 {copy.inventoryCode} 상태</span>
                      <select name="status" defaultValue={copy.inventoryStatus}>
                        {INVENTORY_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </label>
                  </ActionForm>
                )}
              </li>
            ))}
          </ul>
        </section>
        {operator && (
          <div className="stack">
            <section className="panel stack">
              <h2>소장본 등록</h2>
              <ActionForm action={registerCopyAction} label="소장본 추가">
                <input type="hidden" name="bookId" value={book.id} />
                <label className="field">
                  <span>관리번호</span>
                  <input name="inventoryCode" maxLength={64} required />
                </label>
                <label className="field">
                  <span>선반 위치</span>
                  <input name="shelfLocation" maxLength={100} required />
                </label>
              </ActionForm>
            </section>
            <section className="panel stack">
              <h2>분야 설정</h2>
              <ActionForm action={changeBookCategoryAction} label="분야 저장">
                <input type="hidden" name="bookId" value={book.id} />
                <CategoryField
                  key={book.categorySlug ?? ''}
                  categories={categories}
                  current={book.categorySlug ?? ''}
                />
              </ActionForm>
            </section>
          </div>
        )}
      </div>
    </>
  )
}
