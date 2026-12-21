import assert from 'node:assert/strict'
import test from 'node:test'

import { getTrustedAuthOrigins } from '../../src/server/auth-origins.ts'

test('allows the IPv4 loopback alias when development uses localhost', () => {
  assert.deepEqual(
    getTrustedAuthOrigins(new URL('http://localhost:3000'), true),
    ['http://localhost:3000', 'http://127.0.0.1:3000'],
  )
})

test('preserves the configured protocol and port for the localhost alias', () => {
  assert.deepEqual(
    getTrustedAuthOrigins(new URL('https://127.0.0.1:3443'), true),
    ['https://127.0.0.1:3443', 'https://localhost:3443'],
  )
})

test('keeps the configured origin in production and on non-loopback hosts', () => {
  assert.deepEqual(
    getTrustedAuthOrigins(new URL('http://localhost:3000'), false),
    ['http://localhost:3000'],
  )
  assert.deepEqual(
    getTrustedAuthOrigins(new URL('https://dev.example.test'), true),
    ['https://dev.example.test'],
  )
})
