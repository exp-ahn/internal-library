import 'server-only'

import { and, asc, desc, eq, isNull, lt } from 'drizzle-orm'

import { getDb } from '@/server/db'
import { getEnv } from '@/server/env'
import { authUsers, bookCopies, books, loans } from '@/server/schema'

import { libraryDay } from './dates'

export function todayAtLibrary() {
  return libraryDay(new Date(), getEnv().LIBRARY_TIME_ZONE)
}

export function listMyLoans(borrowerId: string) {
  return getDb()
    .select({
      id: loans.id,
      title: books.title,
      bookId: books.id,
      dueOn: loans.dueOn,
      checkedOutAt: loans.checkedOutAt,
      closedAt: loans.closedAt,
      closureReason: loans.closureReason,
    })
    .from(loans)
    .innerJoin(bookCopies, eq(loans.bookCopyId, bookCopies.id))
    .innerJoin(books, eq(bookCopies.bookId, books.id))
    .where(eq(loans.borrowerId, borrowerId))
    .orderBy(desc(loans.checkedOutAt), desc(loans.id))
}

export function listOpenLoans(overdueOnly: boolean, today: string) {
  return getDb()
    .select({
      id: loans.id,
      title: books.title,
      inventoryCode: bookCopies.inventoryCode,
      borrowerName: authUsers.name,
      dueOn: loans.dueOn,
    })
    .from(loans)
    .innerJoin(bookCopies, eq(loans.bookCopyId, bookCopies.id))
    .innerJoin(books, eq(bookCopies.bookId, books.id))
    .innerJoin(authUsers, eq(loans.borrowerId, authUsers.id))
    .where(
      and(
        isNull(loans.closedAt),
        overdueOnly ? lt(loans.dueOn, today) : undefined,
      ),
    )
    .orderBy(asc(loans.dueOn), asc(loans.id))
}
