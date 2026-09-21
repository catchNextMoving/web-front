import type { Locale } from '../../../shared/i18n/schema'

const fallbackJournalTimeZone = 'Asia/Seoul'

export function resolveJournalGroupTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || fallbackJournalTimeZone
  } catch {
    return fallbackJournalTimeZone
  }
}

export function calendarDateKeyInTimeZone(value: string | number | Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    day: '2-digit', month: '2-digit', timeZone, year: 'numeric',
  }).formatToParts(new Date(value))
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

export function calendarDateToEpochMs(value: string, timeZone: string) {
  const [year, month, day] = value.split('-').map(Number)
  const targetWallClock = Date.UTC(year, month - 1, day)
  let candidate = targetWallClock
  const formatter = new Intl.DateTimeFormat('en-US', {
    day: '2-digit', hour: '2-digit', hourCycle: 'h23', minute: '2-digit', month: '2-digit',
    second: '2-digit', timeZone, year: 'numeric',
  })

  for (let iteration = 0; iteration < 4; iteration += 1) {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(candidate)).map((part) => [part.type, part.value]))
    const representedWallClock = Date.UTC(
      Number(parts.year), Number(parts.month) - 1, Number(parts.day),
      Number(parts.hour), Number(parts.minute), Number(parts.second),
    )
    const correction = targetWallClock - representedWallClock
    candidate += correction
    if (correction === 0) break
  }
  return candidate
}

export function shiftCalendarDate(value: string, days: number) {
  const date = new Date(`${value}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function formatJournalDateTime(value: string | null | undefined, locale: Locale, timeZone: string) {
  return value ? new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    dateStyle: 'medium', timeStyle: 'short', timeZone,
  }).format(new Date(value)) : '—'
}

export function formatJournalExactTime(value: number, locale: Locale, timeZone: string) {
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    day: '2-digit', fractionalSecondDigits: 3, hour: '2-digit', minute: '2-digit',
    month: 'short', second: '2-digit', timeZone, year: 'numeric',
  }).format(new Date(value))
}
