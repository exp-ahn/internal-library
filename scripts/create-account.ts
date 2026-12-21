import { inArray } from 'drizzle-orm'
import { z } from 'zod'

import { getAuth } from '../src/server/auth'
import { getDb, getPool } from '../src/server/db'
import { getEnv } from '../src/server/env'
import { authUsers } from '../src/server/schema'

const accountSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  name: z.string().trim().min(1).max(150),
  role: z.enum(['member', 'operator']),
})
type Account = z.infer<typeof accountSchema>

const DEMO_ACCOUNTS: Account[] = [
  { email: 'admin@example.test', name: '예시 운영자', role: 'operator' },
  { email: 'user@example.test', name: '예시 임직원', role: 'member' },
]
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

async function main() {
  const [email, name, role] = process.argv.slice(2)
  const demo = email === '--demo'
  const password = z
    .string()
    .min(12)
    .max(128)
    .safeParse(process.env.LIBRARY_ACCOUNT_PASSWORD)
  const requested = z
    .array(accountSchema)
    .safeParse(demo ? DEMO_ACCOUNTS : [{ email, name, role }])

  if (!password.success || !requested.success) {
    console.error(
      demo
        ? 'LIBRARY_ACCOUNT_PASSWORD에 12~128자 비밀번호를 지정하세요.'
        : '이메일, 이름, 역할(member 또는 operator)과 12~128자 비밀번호 환경값을 확인하세요.',
    )
    process.exitCode = 1
    return
  }

  let pool: ReturnType<typeof getPool> | undefined
  try {
    const env = getEnv()
    if (
      demo &&
      (process.env.NODE_ENV === 'production' ||
        !LOCAL_HOSTS.has(new URL(env.DATABASE_URL).hostname) ||
        !LOCAL_HOSTS.has(new URL(env.BETTER_AUTH_URL).hostname))
    ) {
      console.error('예시 계정 생성은 로컬 개발 앱과 로컬 DB에서 실행하세요.')
      process.exitCode = 1
      return
    }

    pool = getPool()
    const auth = getAuth()
    const existing = demo
      ? await getDb()
          .select({ email: authUsers.email })
          .from(authUsers)
          .where(
            inArray(
              authUsers.email,
              requested.data.map((account) => account.email),
            ),
          )
      : []
    const existingEmails = new Set(existing.map((account) => account.email))

    for (const account of requested.data) {
      if (existingEmails.has(account.email)) {
        console.log(`${account.email} 기존 계정을 사용합니다.`)
        continue
      }

      await auth.api.createUser({
        body: { ...account, password: password.data },
      })
      console.log(`${account.email} 계정을 만들었습니다.`)
    }
  } catch {
    console.error(
      '계정을 만들지 못했습니다. DB 설정과 기존 이메일을 확인하세요.',
    )
    process.exitCode = 1
  } finally {
    await pool?.end()
  }
}

void main()
