import { calendarDateToEpochMs, resolveJournalGroupTimeZone, shiftCalendarDate } from './journalTimeZone.ts'

const datePattern = /^\d{4}-\d{2}-\d{2}$/

export function isValidHistoryDate(value: string) {
  if (!datePattern.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

export function historyDateToEpochRange(value: string, timeZone = resolveJournalGroupTimeZone()) {
  if (!isValidHistoryDate(value)) return null
  return {
    fromEpochMs: calendarDateToEpochMs(value, timeZone),
    toEpochMs: calendarDateToEpochMs(shiftCalendarDate(value, 1), timeZone),
  }
}
