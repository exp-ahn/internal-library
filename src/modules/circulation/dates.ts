export function libraryDay(at: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    calendar: 'iso8601',
    numberingSystem: 'latn',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at)
  const year = parts.find(({ type }) => type === 'year')?.value
  const month = parts.find(({ type }) => type === 'month')?.value
  const day = parts.find(({ type }) => type === 'day')?.value
  return `${year}-${month}-${day}`
}

export function loanDueOn(
  at: Date,
  timeZone: string,
  loanDays: number,
): string {
  const day = new Date(`${libraryDay(at, timeZone)}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + loanDays)
  return day.toISOString().slice(0, 10)
}

export function isOverdue(dueOn: string, today: string) {
  return dueOn < today
}
