export const journalSummaryPeriodPresets = ['1m', '3m', '6m', '1y', '3y', 'all'] as const

export type JournalSummaryPeriodPreset = typeof journalSummaryPeriodPresets[number]

export type JournalSummaryPeriod = {
  from: string
  preset: JournalSummaryPeriodPreset | 'custom'
  to: string
}

export type JournalSummaryPeriodValidation = 'valid' | 'invalid' | 'too-long'

const datePattern = /^\d{4}-\d{2}-\d{2}$/

export function createPresetJournalSummaryPeriod(
  preset: JournalSummaryPeriodPreset,
  now = new Date(),
): JournalSummaryPeriod {
  if (preset === 'all') return { from: '', preset, to: '' }
  const to = formatLocalCalendarDate(now)
  const exclusiveTo = addCalendarDays(to, 1)
  const months = { '1m': 1, '3m': 3, '6m': 6, '1y': 12, '3y': 36 }[preset]
  return { from: shiftCalendarMonths(exclusiveTo, -months), preset, to }
}

export function readJournalSummaryPeriod(
  params: URLSearchParams,
  fallback: JournalSummaryPeriod,
): JournalSummaryPeriod {
  if (params.get('summaryRange') === 'all') return { from: '', preset: 'all', to: '' }
  const requestedFrom = params.get('summaryFrom')
  const requestedTo = params.get('summaryTo')
  if (!requestedFrom || !requestedTo) return fallback
  const from = requestedFrom
  const to = requestedTo
  if (validateJournalSummaryPeriod(from, to) !== 'valid') return fallback

  const requestedPreset = params.get('summaryRange')
  const preset = journalSummaryPeriodPresets.includes(requestedPreset as JournalSummaryPeriodPreset)
    ? requestedPreset as JournalSummaryPeriodPreset
    : 'custom'
  return { from, preset, to }
}

export function journalSummaryPeriodToEpochRange(period: Pick<JournalSummaryPeriod, 'from' | 'to'>) {
  return {
    fromEpochMs: calendarDateToEpochMs(period.from),
    toEpochMs: calendarDateToEpochMs(addCalendarDays(period.to, 1)),
  }
}

export function validateJournalSummaryPeriod(from: string, to: string): JournalSummaryPeriodValidation {
  if (!isCalendarDate(from) || !isCalendarDate(to) || from > to) return 'invalid'
  const exclusiveTo = addCalendarDays(to, 1)
  const earliestAllowed = shiftCalendarMonths(exclusiveTo, -36)
  return from < earliestAllowed ? 'too-long' : 'valid'
}

export function formatLocalCalendarDate(value: Date) {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function isCalendarDate(value: string) {
  if (!datePattern.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day
}

function calendarDateToEpochMs(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

function addCalendarDays(value: string, days: number) {
  const date = new Date(calendarDateToEpochMs(value))
  date.setUTCDate(date.getUTCDate() + days)
  return formatUtcCalendarDate(date)
}

function shiftCalendarMonths(value: string, months: number) {
  const [year, month, day] = value.split('-').map(Number)
  const firstOfTarget = new Date(Date.UTC(year, month - 1 + months, 1))
  const lastDay = new Date(Date.UTC(
    firstOfTarget.getUTCFullYear(),
    firstOfTarget.getUTCMonth() + 1,
    0,
  )).getUTCDate()
  firstOfTarget.setUTCDate(Math.min(day, lastDay))
  return formatUtcCalendarDate(firstOfTarget)
}

function formatUtcCalendarDate(value: Date) {
  return value.toISOString().slice(0, 10)
}
