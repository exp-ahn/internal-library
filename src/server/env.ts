import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
  BETTER_AUTH_SECRET: z.string().min(32),
  LIBRARY_TIME_ZONE: z.string().refine((zone) => {
    try {
      new Intl.DateTimeFormat('ko-KR', { timeZone: zone })
      return true
    } catch {
      return false
    }
  }, 'Use an IANA time zone'),
  LOAN_PERIOD_DAYS: z.coerce.number().int().positive(),
  MAX_ACTIVE_LOANS: z.coerce.number().int().positive(),
})

let env: z.infer<typeof envSchema> | undefined

export function getEnv() {
  if (!env) {
    const result = envSchema.safeParse(process.env)
    if (!result.success) {
      const fields = result.error.issues.map((issue) => issue.path.join('.'))
      throw new Error(
        `Check server environment variables: ${fields.join(', ')}`,
      )
    }
    env = result.data
  }
  return env
}
