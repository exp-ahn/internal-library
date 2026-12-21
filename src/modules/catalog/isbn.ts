function isbn13CheckDigit(firstTwelve: string) {
  const sum = Array.from(firstTwelve).reduce(
    (total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 1 : 3),
    0,
  )
  return String((10 - (sum % 10)) % 10)
}

export function normalizeIsbn(value: string): string | null {
  const isbn = value.toUpperCase().replace(/[\s-]/g, '')

  if (/^(978|979)\d{10}$/.test(isbn)) {
    return isbn13CheckDigit(isbn.slice(0, 12)) === isbn[12] ? isbn : null
  }

  if (!/^\d{9}[\dX]$/.test(isbn)) return null

  const checksum = Array.from(isbn).reduce(
    (sum, digit, index) =>
      sum + (digit === 'X' ? 10 : Number(digit)) * (10 - index),
    0,
  )
  if (checksum % 11 !== 0) return null

  const firstTwelve = `978${isbn.slice(0, 9)}`
  return firstTwelve + isbn13CheckDigit(firstTwelve)
}
