import type { Metadata } from 'next'
import Link from 'next/link'

import { requireActor } from '@/modules/accounts/session'
import { listBookCategories, listBooks } from '@/modules/catalog/queries'
import {
  BOOKS_PER_PAGE,
  UNCLASSIFIED_CATEGORY,
  bookSearchUrl,
  readBookSearch,
} from '@/modules/catalog/search'

import styles from './catalog.module.css'

export const metadata: Metadata = { title: '도서 검색' }

const VIEW_OPTIONS = [
  { value: 'grid', label: '그리드' },
  { value: 'list', label: '리스트' },
] as const

type CatalogBook = Awaited<ReturnType<typeof listBooks>>[number]

function Availability({ book }: { book: CatalogBook }) {
  return (
    <span className={book.available > 0 ? 'tag' : 'tag quiet'}>
      대출 가능 {book.available}권
    </span>
  )
}

function BookGrid({ books }: { books: CatalogBook[] }) {
  return (
    <ul className={styles.books}>
      {books.map((book) => (
        <li key={book.id} className={styles.book}>
          <Link className={styles.bookLink} href={`/books/${book.id}`}>
            <span className={styles.category}>
              {book.categoryName ?? '미분류'}
            </span>
            <h3>{book.title}</h3>
            <p className="muted">
              {[book.authorsText, book.publisher].filter(Boolean).join(' · ') ||
                '서지 정보 미등록'}
            </p>
            <div className={styles.bookStock}>
              <Availability book={book} />
              <span className={styles.count}>전체 소장 {book.copies}권</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function BookList({ books }: { books: CatalogBook[] }) {
  return (
    <div
      className={styles.tableScroll}
      role="region"
      aria-label="소장 도서 목록"
      tabIndex={0}
    >
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">제목</th>
            <th scope="col">저자 · 출판사</th>
            <th scope="col">분야</th>
            <th scope="col">전체 소장</th>
            <th scope="col">대출 가능</th>
          </tr>
        </thead>
        <tbody>
          {books.map((book) => (
            <tr key={book.id}>
              <th scope="row">
                <Link href={`/books/${book.id}`}>{book.title}</Link>
              </th>
              <td>
                {book.authorsText || '—'}
                {book.publisher && <small>{book.publisher}</small>}
              </td>
              <td>{book.categoryName ?? '미분류'}</td>
              <td className={styles.tableCount}>{book.copies}권</td>
              <td>
                <Availability book={book} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default async function BooksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await requireActor()
  const [params, categories] = await Promise.all([
    searchParams,
    listBookCategories(),
  ])
  const search = readBookSearch(
    params,
    categories.map(({ slug }) => slug),
  )
  const { query, category, availability, view, page } = search
  const rows = await listBooks(search)
  const books = rows.slice(0, BOOKS_PER_PAGE)
  const hasNext = rows.length > BOOKS_PER_PAGE
  const hasFilters = Boolean(query || category || availability)
  const clearUrl = bookSearchUrl({
    query: '',
    category: '',
    availability: '',
    view,
    page: 1,
  })

  return (
    <>
      <section className={styles.searchPanel} aria-labelledby="search-title">
        <h1 id="search-title">도서 검색</h1>
        <form
          action="/books"
          className={styles.search}
          role="search"
          key={bookSearchUrl({ ...search, page: 1 })}
        >
          <input type="hidden" name="view" value={view} />
          <label className={`field ${styles.query}`}>
            <span>검색어</span>
            <input
              name="q"
              type="search"
              placeholder="제목, 저자 또는 ISBN"
              defaultValue={query}
              maxLength={255}
            />
          </label>
          <label className="field">
            <span>분야</span>
            <select name="category" defaultValue={category}>
              <option value="">전체 분야</option>
              {categories.map(({ slug, name }) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
              <option value={UNCLASSIFIED_CATEGORY}>미분류</option>
            </select>
          </label>
          <label className="field">
            <span>대출 상태</span>
            <select name="availability" defaultValue={availability}>
              <option value="">전체 상태</option>
              <option value="available">대출 가능</option>
              <option value="unavailable">대출 불가</option>
            </select>
          </label>
          <button className="button" type="submit">
            검색
          </button>
        </form>
      </section>
      <section aria-labelledby="results-title" className="stack">
        <div className={styles.resultsHeader}>
          <h2 id="results-title">{hasFilters ? '검색 결과' : '소장 도서'}</h2>
          <div className={styles.resultActions}>
            {hasFilters && <Link href={clearUrl}>조건 초기화</Link>}
            <nav className={styles.viewSwitch} aria-label="목록 보기 방식">
              {VIEW_OPTIONS.map(({ value, label }) => (
                <Link
                  key={value}
                  href={bookSearchUrl({ ...search, view: value })}
                  aria-current={view === value ? 'true' : undefined}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
        {books.length === 0 ? (
          <p className="panel muted">
            {page > 1
              ? '이 페이지에는 도서가 없습니다.'
              : hasFilters
                ? '조건에 맞는 도서가 없습니다.'
                : '등록된 도서가 없습니다.'}
          </p>
        ) : view === 'list' ? (
          <BookList books={books} />
        ) : (
          <BookGrid books={books} />
        )}
        {(hasNext || page > 1) && (
          <nav className="pagination" aria-label="검색 결과 페이지">
            {page > 1 && (
              <Link
                className="button secondary"
                href={bookSearchUrl({ ...search, page: page - 1 })}
              >
                이전
              </Link>
            )}
            <span>{page} 페이지</span>
            {hasNext && (
              <Link
                className="button secondary"
                href={bookSearchUrl({ ...search, page: page + 1 })}
              >
                다음
              </Link>
            )}
          </nav>
        )}
      </section>
    </>
  )
}
