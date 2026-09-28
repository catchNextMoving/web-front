import type { JournalEpisodeCalendar } from '../api/tradingJournal.ts'

export type JournalMonthDay = {
  date: string
  available: boolean
  wins: number
  losses: number
  netPnlByAsset: Record<string, number>
}

export function combineJournalOutcomeCalendars(profits: JournalEpisodeCalendar, losses: JournalEpisodeCalendar): JournalMonthDay[] {
  const lossDays = new Map(losses.days.map((day) => [day.date, day]))
  return profits.days.map((day) => {
    const loss = lossDays.get(day.date)
    const amounts = { ...day.netPnlByAsset }
    Object.entries(loss?.netPnlByAsset ?? {}).forEach(([asset, amount]) => { amounts[asset] = (amounts[asset] ?? 0) + amount })
    return {
      date: day.date,
      available: day.fromEpochMs !== null && day.toEpochMs !== null && loss?.fromEpochMs != null && loss.toEpochMs != null,
      wins: day.episodeCount,
      losses: loss?.episodeCount ?? 0,
      netPnlByAsset: amounts,
    }
  })
}

export function journalMonthCells(month: string): Array<string | null> {
  const first = new Date(`${month}-01T00:00:00Z`)
  const year = first.getUTCFullYear()
  const monthIndex = first.getUTCMonth()
  const dayCount = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
  const cells: Array<string | null> = Array.from({ length: first.getUTCDay() }, () => null)
  for (let day = 1; day <= dayCount; day += 1) cells.push(`${month}-${String(day).padStart(2, '0')}`)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

export function shiftJournalMonth(month: string, offset: number) {
  const date = new Date(`${month}-01T00:00:00Z`)
  date.setUTCMonth(date.getUTCMonth() + offset)
  return date.toISOString().slice(0, 7)
}

export function journalPnlTone(amounts: Record<string, number>) {
  const values = Object.values(amounts)
  const positive = values.some((value) => value > 0)
  const negative = values.some((value) => value < 0)
  return positive && negative ? 'mixed' : positive ? 'profit' : negative ? 'loss' : 'neutral'
}
