export function getTrustedAuthOrigins(baseUrl: URL, isDevelopment: boolean) {
  const { hostname, origin } = baseUrl
  if (
    !isDevelopment ||
    (hostname !== 'localhost' && hostname !== '127.0.0.1')
  ) {
    return [origin]
  }

  const alias = new URL(origin)
  alias.hostname = hostname === 'localhost' ? '127.0.0.1' : 'localhost'
  return [origin, alias.origin]
}
