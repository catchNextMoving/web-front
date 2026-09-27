export const journalPageSize = 10
export const journalPageGroupSize = 10

export function readJournalPage(value: string | null) {
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1
}

export function getJournalPageNumbers(currentPage: number, totalPages: number) {
  if (totalPages <= 0) return []
  const safeCurrent = Math.min(Math.max(1, currentPage), totalPages)
  const start = Math.floor((safeCurrent - 1) / journalPageGroupSize) * journalPageGroupSize + 1
  const end = Math.min(start + journalPageGroupSize - 1, totalPages)
  return Array.from({ length: end - start + 1 }, (_, index) => start + index)
}

export function getJournalPageGroupTargets(currentPage: number, totalPages: number) {
  const [start] = getJournalPageNumbers(currentPage, totalPages)
  if (start === undefined) return { previous: null, next: null }
  const next = start + journalPageGroupSize
  return {
    previous: start > 1 ? start - journalPageGroupSize : null,
    next: next <= totalPages ? next : null,
  }
}

export function getLastValidJournalPage(totalPages: number) {
  return Math.max(1, totalPages)
}
