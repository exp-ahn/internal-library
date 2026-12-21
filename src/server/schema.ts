import { sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

const instant = (name: string) => timestamp(name, { withTimezone: true })

export const authUsers = pgTable('auth_users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  role: text('role').notNull().default('member'),
  banned: boolean('banned').notNull().default(false),
  banReason: text('ban_reason'),
  banExpires: instant('ban_expires'),
  createdAt: instant('created_at').notNull().defaultNow(),
  updatedAt: instant('updated_at').notNull().defaultNow(),
})

export const authSessions = pgTable(
  'auth_sessions',
  {
    id: text('id').primaryKey(),
    token: text('token').notNull().unique(),
    userId: text('user_id')
      .notNull()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    expiresAt: instant('expires_at').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    impersonatedBy: text('impersonated_by'),
    createdAt: instant('created_at').notNull().defaultNow(),
    updatedAt: instant('updated_at').notNull().defaultNow(),
  },
  (session) => [index('auth_sessions_user_idx').on(session.userId)],
)

export const authAccounts = pgTable(
  'auth_accounts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    password: text('password'),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: instant('access_token_expires_at'),
    refreshTokenExpiresAt: instant('refresh_token_expires_at'),
    scope: text('scope'),
    createdAt: instant('created_at').notNull().defaultNow(),
    updatedAt: instant('updated_at').notNull().defaultNow(),
  },
  (account) => [
    index('auth_accounts_user_idx').on(account.userId),
    uniqueIndex('auth_accounts_provider_account_uidx').on(
      account.providerId,
      account.accountId,
    ),
  ],
)

export const authVerifications = pgTable(
  'auth_verifications',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: instant('expires_at').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
    updatedAt: instant('updated_at').notNull().defaultNow(),
  },
  (item) => [index('auth_verifications_identifier_idx').on(item.identifier)],
)

export const authRateLimits = pgTable('auth_rate_limits', {
  id: text('id').primaryKey(),
  key: text('key').notNull().unique(),
  count: integer('count').notNull(),
  lastRequest: bigint('last_request', { mode: 'number' }).notNull(),
})

export const bookCategories = pgTable('book_categories', {
  slug: varchar('slug', { length: 32 }).primaryKey(),
  name: varchar('name', { length: 80 })
    .notNull()
    .unique('book_categories_name_unique'),
})

export const books = pgTable(
  'books',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    authorsText: varchar('authors_text', { length: 500 }).notNull().default(''),
    isbn13: varchar('isbn13', { length: 13 }).unique('books_isbn13_unique'),
    publisher: varchar('publisher', { length: 255 }).notNull().default(''),
    categorySlug: varchar('category_slug', { length: 32 }),
    createdAt: instant('created_at').notNull().defaultNow(),
    updatedAt: instant('updated_at').notNull().defaultNow(),
  },
  (book) => [
    foreignKey({
      columns: [book.categorySlug],
      foreignColumns: [bookCategories.slug],
      name: 'books_category_slug_fk',
    }).onDelete('restrict'),
    index('books_category_slug_idx').on(book.categorySlug),
  ],
)

export const INVENTORY_STATUSES = [
  'in_service',
  'damaged',
  'lost',
  'withdrawn',
] as const

export const bookCopies = pgTable(
  'book_copies',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookId: uuid('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'restrict' }),
    inventoryCode: varchar('inventory_code', { length: 64 })
      .notNull()
      .unique('book_copies_code_unique'),
    shelfLocation: varchar('shelf_location', { length: 100 }).notNull(),
    inventoryStatus: varchar('inventory_status', {
      length: 16,
      enum: INVENTORY_STATUSES,
    })
      .notNull()
      .default('in_service'),
    createdAt: instant('created_at').notNull().defaultNow(),
    updatedAt: instant('updated_at').notNull().defaultNow(),
  },
  (copy) => [
    index('book_copies_book_idx').on(copy.bookId),
    check(
      'book_copies_status_check',
      sql`${copy.inventoryStatus} in ('in_service', 'damaged', 'lost', 'withdrawn')`,
    ),
  ],
)

export const loans = pgTable(
  'loans',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookCopyId: uuid('book_copy_id')
      .notNull()
      .references(() => bookCopies.id, { onDelete: 'restrict' }),
    borrowerId: text('borrower_id')
      .notNull()
      .references(() => authUsers.id, { onDelete: 'restrict' }),
    checkedOutById: text('checked_out_by_id')
      .notNull()
      .references(() => authUsers.id, { onDelete: 'restrict' }),
    checkedOutAt: instant('checked_out_at').notNull(),
    dueOn: date('due_on', { mode: 'string' }).notNull(),
    closedAt: instant('closed_at'),
    closedById: text('closed_by_id').references(() => authUsers.id, {
      onDelete: 'restrict',
    }),
    closureReason: varchar('closure_reason', {
      length: 16,
      enum: ['returned', 'lost'],
    }),
  },
  (loan) => [
    uniqueIndex('loan_one_open_per_copy')
      .on(loan.bookCopyId)
      .where(sql`${loan.closedAt} is null`),
    index('loans_copy_idx').on(loan.bookCopyId),
    index('loans_borrower_history_idx').on(
      loan.borrowerId,
      loan.checkedOutAt.desc(),
      loan.id.desc(),
    ),
    index('loans_open_due_idx')
      .on(loan.dueOn, loan.id)
      .where(sql`${loan.closedAt} is null`),
    check(
      'loans_closure_check',
      sql`
      (${loan.closedAt} is null and ${loan.closedById} is null and ${loan.closureReason} is null)
      or (${loan.closedAt} >= ${loan.checkedOutAt} and ${loan.closedAt} is not null
        and ${loan.closedById} is not null and ${loan.closureReason} is not null
        and ${loan.closureReason} in ('returned', 'lost'))
    `,
    ),
  ],
)
