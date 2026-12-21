function isConstraintViolation(
  error: unknown,
  code: string,
  constraint: string,
): boolean {
  if (!(error instanceof Error)) return false
  if ('code' in error && 'constraint' in error) {
    return error.code === code && error.constraint === constraint
  }
  return (
    error.cause instanceof Error &&
    isConstraintViolation(error.cause, code, constraint)
  )
}

export function isUniqueViolation(error: unknown, constraint: string): boolean {
  return isConstraintViolation(error, '23505', constraint)
}

export function isForeignKeyViolation(
  error: unknown,
  constraint: string,
): boolean {
  return isConstraintViolation(error, '23503', constraint)
}
