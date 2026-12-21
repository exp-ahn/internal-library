export const BOOKS_PER_PAGE = 18
export const UNCLASSIFIED_CATEGORY = '~unclassified'

export type BookSearch = {
  query: string
  category: string
  availability: '' | 'available' | 'unavailable'
  view: 'grid' | 'list'
  page: number
}

export function readBookSearch(
  params: Record<string, string | string[] | undefined>,
  categorySlugs: readonly string[],
): BookSearch {
  const { q, category, availability, view, page } = params
  const pageNumber =
    typeof page === 'string' && /^\d+$/.test(page) ? Number(page) : 1

  return {
    query: typeof q === 'string' ? q.trim().slice(0, 255) : '',
    category:
      typeof category === 'string' &&
      (category === UNCLASSIFIED_CATEGORY || categorySlugs.includes(category))
        ? category
        : '',
    availability:
      availability === 'available' || availability === 'unavailable'
        ? availability
        : '',
    view: view === 'list' ? 'list' : 'grid',
    page:
      pageNumber > 0 && Number.isSafeInteger(pageNumber * BOOKS_PER_PAGE)
        ? pageNumber
        : 1,
  }
}

export function bookSearchUrl({
  query,
  category,
  availability,
  view,
  page,
}: BookSearch) {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  if (category) params.set('category', category)
  if (availability) params.set('availability', availability)
  if (view === 'list') params.set('view', view)
  if (page > 1) params.set('page', String(page))

  return params.size ? `/books?${params}` : '/books'
}
