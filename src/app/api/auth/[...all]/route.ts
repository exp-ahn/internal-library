import { getAuth } from '@/server/auth'

const AUTH_ROUTES = new Set([
  'GET /api/auth/get-session',
  'POST /api/auth/sign-in/email',
  'POST /api/auth/sign-out',
])

function handle(request: Request) {
  const route = `${request.method} ${new URL(request.url).pathname}`
  if (!AUTH_ROUTES.has(route)) return new Response(null, { status: 404 })
  return getAuth().handler(request)
}

export { handle as GET, handle as POST }
