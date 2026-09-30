const numberFormatter = new Intl.NumberFormat('ko-KR')
const dateTimeFormatter = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23', timeZone: 'Asia/Seoul',
})

export function formatNumber(value: number | null | undefined) {
  return value === null || value === undefined ? '—' : numberFormatter.format(value)
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date)
}

export function formatMessage(message: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce((result, [key, value]) => result.replace(`{${key}}`, String(value)), message)
}

export function formatEmail(email: string) {
  const characters = Array.from(email)
  return characters.length > 30 ? `${characters.slice(0, 29).join('')}…` : email
}
