'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import type { FormState } from '@/components/ui/form-state'
import { requireOperator } from '@/modules/accounts/session'
import { normalizeIsbn } from '@/modules/catalog/isbn'
import {
  changeBookCategory,
  changeCopyStatus,
  registerBook,
  registerCopy,
} from '@/modules/catalog/service'
import { isForeignKeyViolation, isUniqueViolation } from '@/server/constraint'
import { INVENTORY_STATUSES } from '@/server/schema'

const categorySlugField = z.string().trim().max(32)

const bookForm = z.object({
  title: z.string().trim().min(1).max(255),
  authorsText: z.string().trim().max(500),
  publisher: z.string().trim().max(255),
  isbn: z.string().trim().max(32),
  categorySlug: categorySlugField.default(''),
})

const copyForm = z.object({
  bookId: z.uuid(),
  inventoryCode: z.string().trim().min(1).max(64),
  shelfLocation: z.string().trim().min(1).max(100),
})

export async function registerBookAction(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const actor = await requireOperator()
  const input = bookForm.safeParse(Object.fromEntries(form))
  if (!input.success)
    return { ok: false, message: '제목과 각 항목의 길이를 확인해 주세요.' }

  const { isbn, categorySlug, ...data } = input.data
  const isbn13 = isbn ? normalizeIsbn(isbn) : null
  if (isbn && !isbn13) return { ok: false, message: 'ISBN을 확인해 주세요.' }

  let bookId: string
  try {
    bookId = await registerBook(actor, {
      ...data,
      isbn13,
      categorySlug: categorySlug || null,
    })
  } catch (error) {
    if (isUniqueViolation(error, 'books_isbn13_unique')) {
      return {
        ok: false,
        message:
          '이 ISBN으로 등록된 도서가 있습니다. 기존 도서에 소장본을 추가하세요.',
      }
    }
    if (isForeignKeyViolation(error, 'books_category_slug_fk')) {
      return { ok: false, message: '목록에 있는 분야를 선택해 주세요.' }
    }
    throw error
  }

  revalidatePath('/books')
  redirect(`/books/${bookId}`)
}

export async function changeBookCategoryAction(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const actor = await requireOperator()
  const input = z
    .object({ bookId: z.uuid(), categorySlug: categorySlugField })
    .safeParse(Object.fromEntries(form))
  if (!input.success)
    return { ok: false, message: '도서와 분야를 확인해 주세요.' }

  const { bookId, categorySlug } = input.data
  try {
    const updated = await changeBookCategory(
      actor,
      bookId,
      categorySlug || null,
    )
    if (!updated) return { ok: false, message: '도서를 찾을 수 없습니다.' }
  } catch (error) {
    if (isForeignKeyViolation(error, 'books_category_slug_fk')) {
      return { ok: false, message: '목록에 있는 분야를 선택해 주세요.' }
    }
    throw error
  }

  revalidatePath('/books')
  revalidatePath(`/books/${bookId}`)
  return { ok: true, message: '분야를 저장했습니다.' }
}

export async function registerCopyAction(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const actor = await requireOperator()
  const input = copyForm.safeParse(Object.fromEntries(form))
  if (!input.success)
    return { ok: false, message: '관리번호와 선반 위치를 확인해 주세요.' }

  try {
    const registered = await registerCopy(actor, input.data)
    if (!registered) return { ok: false, message: '도서를 찾을 수 없습니다.' }
  } catch (error) {
    if (isUniqueViolation(error, 'book_copies_code_unique')) {
      return { ok: false, message: '이미 사용 중인 관리번호입니다.' }
    }
    throw error
  }

  revalidatePath('/books')
  revalidatePath(`/books/${input.data.bookId}`)
  return { ok: true, message: '소장본을 등록했습니다.' }
}

export async function changeCopyStatusAction(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const actor = await requireOperator()
  const input = z
    .object({ copyId: z.uuid(), status: z.enum(INVENTORY_STATUSES) })
    .safeParse(Object.fromEntries(form))
  if (!input.success)
    return { ok: false, message: '소장본과 변경할 상태를 확인해 주세요.' }

  const result = await changeCopyStatus(
    actor,
    input.data.copyId,
    input.data.status,
  )
  if (result === 'copy_missing')
    return { ok: false, message: '소장본을 찾을 수 없습니다.' }
  if (result === 'loan_open')
    return { ok: false, message: '대출·반납 관리에서 먼저 대출을 종료하세요.' }

  revalidatePath('/books')
  revalidatePath('/books/[bookId]', 'page')
  return { ok: true, message: '소장본 상태를 변경했습니다.' }
}
