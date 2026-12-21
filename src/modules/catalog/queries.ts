import 'server-only'

import {
  and,
  asc,
  count,
  eq,
  getTableColumns,
  gt,
  ilike,
  isNull,
  notExists,
  or,
  sql,
} from 'drizzle-orm'

import { getDb } from '@/server/db'
import { bookCategories, bookCopies, books, loans } from '@/server/schema'

import { normalizeIsbn } from './isbn'
import {
  BOOKS_PER_PAGE,
  UNCLASSIFIED_CATEGORY,
  type BookSearch,
} from './search'

export function listBookCategories() {
  return getDb().select().from(bookCategories).orderBy(asc(bookCategories.name))
}

export async function listBooks({
  query,
  category,
  availability,
  page,
}: BookSearch) {
  const db = getDb()
  const isbn = normalizeIsbn(query)
  const pattern = `%${query.replace(/[\\%_]/g, '\\$&')}%`
  const openLoan = db
    .select({ id: loans.id })
    .from(loans)
    .where(and(eq(loans.bookCopyId, bookCopies.id), isNull(loans.closedAt)))
  const isAvailable = and(
    eq(bookCopies.inventoryStatus, 'in_service'),
    notExists(openLoan),
  )
  const inventory = db
    .select({
      copies: count().as('copies'),
      available: sql<number>`count(*) filter (where ${isAvailable})`
        .mapWith(Number)
        .as('available'),
    })
    .from(bookCopies)
    .where(eq(bookCopies.bookId, books.id))
    .as('inventory')
  const categoryFilter =
    category === UNCLASSIFIED_CATEGORY
      ? isNull(books.categorySlug)
      : category
        ? eq(books.categorySlug, category)
        : undefined
  const availabilityFilter =
    availability === 'available'
      ? gt(inventory.available, 0)
      : availability === 'unavailable'
        ? eq(inventory.available, 0)
        : undefined

  return db
    .select({
      id: books.id,
      title: books.title,
      authorsText: books.authorsText,
      publisher: books.publisher,
      categoryName: bookCategories.name,
      copies: inventory.copies,
      available: inventory.available,
    })
    .from(books)
    .leftJoin(bookCategories, eq(books.categorySlug, bookCategories.slug))
    .crossJoinLateral(inventory)
    .where(
      and(
        query
          ? or(
              ilike(books.title, pattern),
              ilike(books.authorsText, pattern),
              isbn ? eq(books.isbn13, isbn) : undefined,
            )
          : undefined,
        categoryFilter,
        availabilityFilter,
      ),
    )
    .orderBy(asc(books.title), asc(books.id))
    .limit(BOOKS_PER_PAGE + 1)
    .offset((page - 1) * BOOKS_PER_PAGE)
}

export async function getBook(id: string) {
  const [book] = await getDb()
    .select({ ...getTableColumns(books), categoryName: bookCategories.name })
    .from(books)
    .leftJoin(bookCategories, eq(books.categorySlug, bookCategories.slug))
    .where(eq(books.id, id))
  return book
}

export function getBookCopies(bookId: string) {
  return getDb()
    .select({
      id: bookCopies.id,
      inventoryCode: bookCopies.inventoryCode,
      shelfLocation: bookCopies.shelfLocation,
      inventoryStatus: bookCopies.inventoryStatus,
      onLoan: sql<boolean>`${loans.id} is not null`,
    })
    .from(bookCopies)
    .leftJoin(
      loans,
      and(eq(loans.bookCopyId, bookCopies.id), isNull(loans.closedAt)),
    )
    .where(eq(bookCopies.bookId, bookId))
    .orderBy(asc(bookCopies.inventoryCode))
}
