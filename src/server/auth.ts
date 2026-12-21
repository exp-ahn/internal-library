import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { admin } from 'better-auth/plugins'
import { createAccessControl } from 'better-auth/plugins/access'
import { defaultStatements } from 'better-auth/plugins/admin/access'

import { getTrustedAuthOrigins } from './auth-origins'
import { getDb } from './db'
import { getEnv } from './env'
import {
  authAccounts,
  authRateLimits,
  authSessions,
  authUsers,
  authVerifications,
} from './schema'

function createAuth() {
  const env = getEnv()
  const baseUrl = new URL(env.BETTER_AUTH_URL)
  const access = createAccessControl(defaultStatements)

  return betterAuth({
    baseURL: baseUrl.origin,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: getTrustedAuthOrigins(
      baseUrl,
      process.env.NODE_ENV === 'development',
    ),
    database: drizzleAdapter(getDb(), {
      provider: 'pg',
      schema: {
        user: authUsers,
        session: authSessions,
        account: authAccounts,
        verification: authVerifications,
        rateLimit: authRateLimits,
      },
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    session: {
      expiresIn: 12 * 60 * 60,
      disableSessionRefresh: true,
      cookieCache: { enabled: false },
    },
    rateLimit: { enabled: true, storage: 'database' },
    advanced: { useSecureCookies: baseUrl.protocol === 'https:' },
    plugins: [
      admin({
        ac: access,
        defaultRole: 'member',
        adminRoles: ['account_admin'],
        roles: {
          member: access.newRole({}),
          operator: access.newRole({}),
          account_admin: access.newRole({
            user: ['create', 'list', 'get', 'ban', 'set-role'],
          }),
        },
      }),
    ],
  })
}

let auth: ReturnType<typeof createAuth> | undefined

export function getAuth() {
  auth ??= createAuth()
  return auth
}
