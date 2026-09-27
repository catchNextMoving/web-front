import { describe, expect, test } from 'vitest'
import {
  createPresetJournalSummaryPeriod,
  formatLocalCalendarDate,
  journalSummaryPeriodToEpochRange,
  readJournalSummaryPeriod,
  validateJournalSummaryPeriod,
} from '../../src/modules/trading-journal/model/journalPeriod.ts'
import { historyDateToEpochRange, isValidHistoryDate } from '../../src/modules/trading-journal/model/historyDate.ts'
import { getJournalPageGroupTargets, getJournalPageNumbers, readJournalPage } from '../../src/modules/trading-journal/model/journalPagination.ts'
import {
  aggregateHiddenEpisodeCounts,
  groupsWithHiddenCounts,
  journalEpisodeGroupKey,
  journalEpisodeGroupRange,
} from '../../src/modules/trading-journal/model/journalEpisodeGroups.ts'
import { formatJournalPrice } from '../../src/modules/trading-journal/model/formatJournalPrice.ts'
import { formatJournalHoldingDuration } from '../../src/modules/trading-journal/model/formatJournalHoldingDuration.ts'
import { createTranslator } from '../../src/app/i18n.ts'
import { formatJournalDateTime, formatJournalExactTime } from '../../src/modules/trading-journal/model/journalTimeZone.ts'
import type { JournalEpisode } from '../../src/modules/trading-journal/api/tradingJournal.ts'

describe('trading journal period contract', () => {
  test('formats holding time from exact entry and exit timestamps in both languages', () => {
    const openedAt = '2026-09-18T00:00:00.000Z'
    const ko = createTranslator('ko')
    const en = createTranslator('en')
    expect(formatJournalHoldingDuration(openedAt, '2026-09-18T00:00:07.000Z', ko)).toBe('7초')
    expect(formatJournalHoldingDuration(openedAt, '2026-09-18T00:05:10.000Z', ko)).toBe('5분 10초')
    expect(formatJournalHoldingDuration(openedAt, '2026-09-18T01:05:59.000Z', ko)).toBe('1시간 5분')
    expect(formatJournalHoldingDuration(openedAt, '2026-09-19T09:36:00.000Z', ko)).toBe('1.4일')
    expect(formatJournalHoldingDuration(openedAt, '2026-09-19T09:36:00.000Z', en)).toBe('1.4d')
    expect(formatJournalHoldingDuration(openedAt, null, ko)).toBe('-')
    expect(formatJournalHoldingDuration(openedAt, '2026-09-17T00:00:00.000Z', ko)).toBe('-')
  })

  test('rounds ordinary prices while preserving significant decimals for small prices', () => {
    expect(formatJournalPrice(8.231654, 'ko')).toBe('8.232')
    expect(formatJournalPrice(0.123654, 'ko')).toBe('0.124')
    expect(formatJournalPrice(0.0123456, 'ko')).toBe('0.0123')
    expect(formatJournalPrice(0.0004874, 'ko')).toBe('0.000487')
    expect(formatJournalPrice(0.0004876, 'en')).toBe('0.000488')
    expect(formatJournalPrice(null, 'en')).toBe('—')
  })

  test('uses the browser-local calendar day for presets without leaking the UTC day', () => {
    const localEarlyMorning = new Date(2026, 8, 21, 0, 15, 0)
    expect(formatLocalCalendarDate(localEarlyMorning)).toBe('2026-09-21')
    expect(createPresetJournalSummaryPeriod('1m', localEarlyMorning)).toEqual({
      from: '2026-08-22',
      preset: '1m',
      to: '2026-09-21',
    })
    expect(createPresetJournalSummaryPeriod('all', localEarlyMorning)).toEqual({ from: '', preset: 'all', to: '' })
  })

  test('converts the inclusive UI end date to the next UTC midnight for APIs', () => {
    expect(journalSummaryPeriodToEpochRange({ from: '2026-09-01', to: '2026-09-30' })).toEqual({
      fromEpochMs: Date.parse('2026-09-01T00:00:00.000Z'),
      toEpochMs: Date.parse('2026-10-01T00:00:00.000Z'),
    })
    expect(journalSummaryPeriodToEpochRange({ from: '2024-02-01', to: '2024-02-29' }).toEpochMs)
      .toBe(Date.parse('2024-03-01T00:00:00.000Z'))
  })

  test('accepts exactly three years and rejects longer or malformed custom ranges', () => {
    expect(validateJournalSummaryPeriod('2023-09-22', '2026-09-21')).toBe('valid')
    expect(validateJournalSummaryPeriod('2023-09-21', '2026-09-21')).toBe('too-long')
    expect(validateJournalSummaryPeriod('2026-10-01', '2026-09-21')).toBe('invalid')
    expect(validateJournalSummaryPeriod('2026-02-30', '2026-09-21')).toBe('invalid')
  })

  test('restores a valid custom range from URL state and falls back from invalid state', () => {
    const fallback = createPresetJournalSummaryPeriod('1m', new Date(2026, 8, 21, 12))
    expect(readJournalSummaryPeriod(new URLSearchParams(), fallback)).toEqual(fallback)
    expect(readJournalSummaryPeriod(new URLSearchParams('summaryFrom=2026-07-01&summaryTo=2026-09-21&summaryRange=custom'), fallback))
      .toEqual({ from: '2026-07-01', preset: 'custom', to: '2026-09-21' })
    expect(readJournalSummaryPeriod(new URLSearchParams('summaryFrom=2020-01-01&summaryTo=2026-09-21&summaryRange=custom'), fallback))
      .toEqual(fallback)
    expect(readJournalSummaryPeriod(new URLSearchParams('summaryRange=all'), fallback))
      .toEqual({ from: '', preset: 'all', to: '' })
    expect(readJournalSummaryPeriod(new URLSearchParams('summaryFrom=2020-01-01&summaryTo=2026-09-21&summaryRange=all'), fallback))
      .toEqual({ from: '', preset: 'all', to: '' })
  })

  test('converts a valid local history day to an exclusive next-day range', () => {
    expect(isValidHistoryDate('2026-09-21')).toBe(true)
    expect(isValidHistoryDate('2026-02-30')).toBe(false)
    const range = historyDateToEpochRange('2026-09-21')
    expect(range?.toEpochMs - (range?.fromEpochMs ?? 0)).toBe(24 * 60 * 60 * 1_000)
  })

  test('uses one IANA timezone for date filters, group keys, and DST-aware group ranges', () => {
    const timeZone = 'America/New_York'
    expect(journalEpisodeGroupKey('2026-09-21T02:30:00Z', 'day', timeZone)).toBe('2026-09-20')
    expect(historyDateToEpochRange('2026-03-08', timeZone)).toEqual({
      fromEpochMs: Date.parse('2026-03-08T05:00:00Z'),
      toEpochMs: Date.parse('2026-03-09T04:00:00Z'),
    })
    expect(journalEpisodeGroupRange('2026-03-08', 'day', timeZone)).toEqual(
      historyDateToEpochRange('2026-03-08', timeZone),
    )
  })

  test('shares the selected group timezone with list, detail, and exact event timestamps', () => {
    const instant = '2026-09-21T02:30:00.000Z'
    const timeZone = 'America/New_York'
    expect(journalEpisodeGroupKey(instant, 'day', timeZone)).toBe('2026-09-20')
    expect(formatJournalDateTime(instant, 'en', timeZone)).toContain('Sep 20, 2026')
    expect(formatJournalExactTime(Date.parse(instant), 'en', timeZone)).toContain('Sep 20, 2026')
  })

  test.each([
    ['day', ['2026-09-21', '2026-09-20', '2026-09-19', '2026-09-18']],
    ['week', ['2026-09-21', '2026-09-14', '2026-09-07', '2026-08-31']],
  ] as const)('assigns each hidden %s group to one numeric page without gaps', (groupBy, dates) => {
    const [newest, firstBoundary, secondBoundary, oldest] = dates
    const hiddenCounts = dates.map((date) => ({ count: 1, date }))
    const pageOne = groupsWithHiddenCounts(
      [groupedEpisode('page-one-newest', newest), groupedEpisode('page-one-boundary', firstBoundary)],
      hiddenCounts, groupBy, 'en', 'UTC', 'newest',
    )
    const pageTwo = groupsWithHiddenCounts(
      [groupedEpisode('page-two-shared', firstBoundary), groupedEpisode('page-two-boundary', secondBoundary)],
      hiddenCounts, groupBy, 'en', 'UTC', 'between',
      [groupedEpisode('previous-one-newest', newest), groupedEpisode('previous-one-boundary', firstBoundary)],
    )
    const pageThree = groupsWithHiddenCounts(
      [groupedEpisode('page-three-shared', secondBoundary), groupedEpisode('page-three-oldest', oldest)],
      hiddenCounts, groupBy, 'en', 'UTC', 'oldest',
      [groupedEpisode('previous-two-shared', firstBoundary), groupedEpisode('previous-two-boundary', secondBoundary)],
    )
    const ownedKeys = [pageOne, pageTwo, pageThree].flatMap((groups) => groups
      .filter((group) => group.hiddenCount > 0).map((group) => group.key))

    expect(ownedKeys).toEqual(dates)
    expect(new Set(ownedKeys)).toHaveLength(dates.length)
    expect(pageTwo.find((group) => group.key === firstBoundary)?.hiddenCount).toBe(0)
    expect(pageThree.find((group) => group.key === secondBoundary)?.hiddenCount).toBe(0)
  })

  test.each([
    [0, 1, []], [1, 1, [1]], [10, 10, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
    [11, 11, [11]], [20, 20, [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]], [21, 21, [21]],
  ])('builds page groups at totalPages=%i and currentPage=%i', (totalPages, currentPage, expected) => {
    expect(getJournalPageNumbers(currentPage, totalPages)).toEqual(expected)
  })

  test('starts the next page group when page 10 advances to 11', () => {
    expect(getJournalPageNumbers(11, 21)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20])
    expect(readJournalPage('11')).toBe(11)
    expect(readJournalPage('0')).toBe(1)
  })

  test.each([
    [12, 110, 1, 21],
    [18, 110, 1, 21],
    [10, 110, null, 11],
    [101, 110, 91, null],
    [23, 25, 11, null],
  ])('jumps from page %i to adjacent 10-page groups', (current, total, previous, next) => {
    expect(getJournalPageGroupTargets(current, total)).toEqual({ previous, next })
  })

  test('groups openedAt and hidden counts by the same Asia/Seoul calendar date', () => {
    expect(journalEpisodeGroupKey('2026-09-20T22:34:00Z', 'day', 'Asia/Seoul')).toBe('2026-09-21')
    expect(aggregateHiddenEpisodeCounts([
      { date: '2026-09-21', count: 2 }, { date: '2026-09-22', count: 3 },
    ], 'week')).toEqual(new Map([['2026-09-21', 5]]))
    expect(journalEpisodeGroupRange('2026-09-21', 'day', 'Asia/Seoul')).toEqual({
      fromEpochMs: Date.parse('2026-09-20T15:00:00Z'),
      toEpochMs: Date.parse('2026-09-21T15:00:00Z'),
    })
  })
})

function groupedEpisode(id: string, openedAt: string) {
  return { id, openedAt: `${openedAt}T12:00:00.000Z` } as JournalEpisode
}
