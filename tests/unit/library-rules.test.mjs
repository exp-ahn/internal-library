import assert from 'node:assert/strict'
import test from 'node:test'

import { normalizeIsbn } from '../../src/modules/catalog/isbn.ts'
import {
  isOverdue,
  libraryDay,
  loanDueOn,
} from '../../src/modules/circulation/dates.ts'

test('normalizes a valid ISBN-10 to the same edition ISBN-13', () => {
  assert.equal(normalizeIsbn('0-306-40615-2'), '9780306406157')
  assert.equal(normalizeIsbn('978-0-306-40615-7'), '9780306406157')
})

test('accepts an ISBN-10 ending with X and rejects invalid checksums', () => {
  assert.equal(normalizeIsbn('0-8044-2957-x'), '9780804429573')
  assert.equal(normalizeIsbn('9780306406158'), null)
  assert.equal(normalizeIsbn('0306406153'), null)
  assert.equal(normalizeIsbn(''), null)
})

test('uses the library calendar day across midnight and a leap day', () => {
  const checkout = new Date('2028-02-28T15:01:00Z')
  assert.equal(libraryDay(checkout, 'Asia/Seoul'), '2028-02-29')
  assert.equal(loanDueOn(checkout, 'Asia/Seoul', 1), '2028-03-01')
})

test('adds calendar days across a daylight saving transition', () => {
  const checkout = new Date('2026-03-08T04:30:00Z')
  assert.equal(libraryDay(checkout, 'America/New_York'), '2026-03-07')
  assert.equal(loanDueOn(checkout, 'America/New_York', 2), '2026-03-09')
})

test('marks a loan overdue from the first day after its due date', () => {
  assert.equal(isOverdue('2026-12-31', '2026-12-31'), false)
  assert.equal(isOverdue('2026-12-31', '2027-01-01'), true)
})
