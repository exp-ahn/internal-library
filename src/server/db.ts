import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

import { getEnv } from './env'

let pool: Pool | undefined

export function getPool() {
  pool ??= new Pool({
    connectionString: getEnv().DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 3000,
    statement_timeout: 5000,
  })
  return pool
}

export function getDb() {
  return drizzle(getPool())
}
