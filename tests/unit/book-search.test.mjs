import assert from 'node:assert/strict'
import test from 'node:test'

import {
  UNCLASSIFIED_CATEGORY,
  bookSearchUrl,
  readBookSearch,
} from '../../src/modules/catalog/search.ts'

test('keeps keyword and filters when changing views or pages', () => {
  const categories = ['science']
  const search = readBookSearch(
    {
      q: ' 양자 & 물리 ',
      category: 'science',
      availability: 'available',
      page: '2',
    },
    categories,
  )
  const listUrl = new URL(
    bookSearchUrl({ ...search, view: 'list' }),
    'http://localhost',
  )
  const list = readBookSearch(
    Object.fromEntries(listUrl.searchParams),
    categories,
  )

  assert.deepEqual(list, {
    query: '양자 & 물리',
    category: 'science',
    availability: 'available',
    view: 'list',
    page: 2,
  })
  assert.equal(
    new URL(bookSearchUrl({ ...list, page: 3 }), listUrl).searchParams.get(
      'view',
    ),
    'list',
  )
})

test('accepts an unclassified filter and ignores invalid or repeated parameters', () => {
  assert.equal(
    readBookSearch({ category: UNCLASSIFIED_CATEGORY }, []).category,
    UNCLASSIFIED_CATEGORY,
  )
  const search = readBookSearch(
    {
      q: ['양자', '과학'],
      category: 'removed',
      availability: 'unknown',
      view: 'cards',
      page: '9007199254740991',
    },
    [],
  )
  assert.deepEqual(search, {
    query: '',
    category: '',
    availability: '',
    view: 'grid',
    page: 1,
  })
  assert.equal(bookSearchUrl(search), '/books')
})
