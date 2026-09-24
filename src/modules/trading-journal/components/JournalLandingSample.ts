export const sampleCalendarDays = Array.from({ length: 84 }, (_, index) => {
  const date = new Date(Date.UTC(2026, 6, 5 + index)).toISOString().slice(0, 10)
  const count = index % 13 === 0 || index % 17 === 0 ? 0 : (index * 7 + Math.floor(index / 5)) % 7 + 1
  return {
    count: date === '2026-09-17' ? 3 : count,
    date,
    tone: date === '2026-09-17' || index % 5 === 2 || index % 11 === 0 ? 'loss' : 'profit',
  }
})

export const sampleJournalTradeCount = sampleCalendarDays.reduce((total, day) => total + day.count, 0)
