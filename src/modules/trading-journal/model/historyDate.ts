const datePattern = /^\d{4}-\d{2}-\d{2}$/

export function isValidHistoryDate(value: string) {
  if (!datePattern.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

export function historyDateToEpochRange(value: string) {
  if (!isValidHistoryDate(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  const from = new Date(year, month - 1, day)
  const to = new Date(year, month - 1, day + 1)
  return { fromEpochMs: from.getTime(), toEpochMs: to.getTime() }
}
