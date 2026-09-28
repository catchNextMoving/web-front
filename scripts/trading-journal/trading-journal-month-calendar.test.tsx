// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { createTranslator } from '../../src/app/i18n.ts'
import { JournalMonthCalendar } from '../../src/modules/trading-journal/components/JournalMonthCalendar.tsx'
import { combineJournalOutcomeCalendars, journalMonthCells, shiftJournalMonth } from '../../src/modules/trading-journal/model/journalMonthCalendar.ts'
import type { JournalEpisodeCalendar } from '../../src/modules/trading-journal/api/tradingJournal.ts'

afterEach(cleanup)
const base = { year: 2026, groupTimeZone: 'Asia/Seoul' }
const profits: JournalEpisodeCalendar = { ...base, days: [
  { date: '2026-09-18', fromEpochMs: 1, toEpochMs: 2, episodeCount: 3, netPnlByAsset: { USDT: 125, BTC: 0.5 } },
  { date: '2026-09-19', fromEpochMs: 2, toEpochMs: 3, episodeCount: 0, netPnlByAsset: {} },
  { date: '2026-09-20', fromEpochMs: null, toEpochMs: null, episodeCount: 0, netPnlByAsset: {} },
] }
const losses: JournalEpisodeCalendar = { ...base, days: [
  { date: '2026-09-18', fromEpochMs: 1, toEpochMs: 2, episodeCount: 2, netPnlByAsset: { USDT: -50, BTC: -0.1 } },
  { date: '2026-09-19', fromEpochMs: 2, toEpochMs: 3, episodeCount: 1, netPnlByAsset: { USDT: -25 } },
  { date: '2026-09-20', fromEpochMs: null, toEpochMs: null, episodeCount: 0, netPnlByAsset: {} },
] }
const days = combineJournalOutcomeCalendars(profits, losses)
const props = { days, expanded: true, locale: 'ko' as const, month: '2026-09', today: '2026-09-28',
  onExpandedChange: vi.fn(), onMonthChange: vi.fn(), onRetry: vi.fn(), status: 'success' as const, t: createTranslator('ko') }

test('outcome calendars combine closed wins/losses and P&L only within each asset', () => {
  expect(days[0]).toMatchObject({ wins: 3, losses: 2, netPnlByAsset: { USDT: 75, BTC: 0.4 }, available: true })
  expect(days[1]).toMatchObject({ wins: 0, losses: 1, netPnlByAsset: { USDT: -25 } })
  expect(days[2].available).toBe(false)
})

test('monthly grid aligns weekdays and supports leap years and year boundaries', () => {
  const cells = journalMonthCells('2024-02')
  expect(cells.filter(Boolean)).toHaveLength(29)
  expect(cells[4]).toBe('2024-02-01')
  expect(cells.length % 7).toBe(0)
  expect(shiftJournalMonth('2026-01', -1)).toBe('2025-12')
  expect(shiftJournalMonth('2026-12', 1)).toBe('2027-01')
})

test.each(['ko', 'en'] as const)('monthly cells render wins, losses, signed P&L and color states in %s', (locale) => {
  const t = createTranslator(locale)
  const { container } = render(<JournalMonthCalendar {...props} locale={locale} t={t} />)
  const profitable = container.querySelector('[data-date="2026-09-18"]')!
  expect(profitable.getAttribute('data-tone')).toBe('profit')
  expect(profitable.textContent).toContain(`${t('journal.month.wins')} 3`)
  expect(profitable.textContent).toContain(`${t('journal.month.losses')} 2`)
  expect(profitable.textContent).toContain('+75 USDT')
  expect(profitable.textContent).toContain('+0.4 BTC')
  expect(container.querySelector('[data-date="2026-09-19"]')?.getAttribute('data-tone')).toBe('loss')
  expect(container.querySelector('[data-date="2026-09-20"]')?.textContent).toContain(t('journal.month.unavailable'))
  expect(container.querySelectorAll('td[data-date]')).toHaveLength(30)
})

test('mixed asset signs remain separate and are not treated as an overall win or loss', () => {
  const { container } = render(<JournalMonthCalendar {...props} days={[{ ...days[0], netPnlByAsset: { USDT: -50, BTC: 0.4 } }]} />)
  const cell = container.querySelector('[data-date="2026-09-18"]')!
  expect(cell.getAttribute('data-tone')).toBe('mixed')
  expect(cell.textContent).toContain('-50 USDT')
  expect(cell.textContent).toContain('+0.4 BTC')
  expect(cell.textContent).toContain('자산별 손익')
})

test('collapsed content, month navigation and error retry use independent callbacks', async () => {
  const visitor = userEvent.setup()
  const onExpandedChange = vi.fn(), onMonthChange = vi.fn(), onRetry = vi.fn()
  const view = render(<JournalMonthCalendar {...props} expanded={false} onExpandedChange={onExpandedChange} onMonthChange={onMonthChange} onRetry={onRetry} />)
  expect(screen.queryByRole('table')).toBeNull()
  await visitor.click(screen.getByRole('button', { name: /월별 매매 달력/ }))
  expect(onExpandedChange).toHaveBeenCalledWith(true)
  view.rerender(<JournalMonthCalendar {...props} onMonthChange={onMonthChange} onRetry={onRetry} status="error" days={[]} />)
  await visitor.click(screen.getByRole('button', { name: '이전 달' }))
  expect(onMonthChange).toHaveBeenLastCalledWith('2026-08')
  await visitor.click(screen.getByRole('button', { name: '다음 달' }))
  expect(onMonthChange).toHaveBeenLastCalledWith('2026-10')
  fireEvent.change(screen.getByLabelText('조회 월'), { target: { value: '2024-02' } })
  expect(onMonthChange).toHaveBeenLastCalledWith('2024-02')
  await visitor.click(screen.getByRole('button', { name: '다시 불러오기' }))
  expect(onRetry).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('alert')).toBeTruthy()
  expect(screen.queryByText('+75')).toBeNull()
})

test('loading never exposes prior amounts and an empty available month shows zero counts', () => {
  const view = render(<JournalMonthCalendar {...props} status="loading" />)
  expect(screen.getByRole('table').getAttribute('aria-busy')).toBe('true')
  expect(screen.queryByText('+75')).toBeNull()
  view.rerender(<JournalMonthCalendar {...props} days={[{ ...days[0], wins: 0, losses: 0, netPnlByAsset: {} }]} />)
  expect(screen.getByText('이 달에는 종료된 포지션이 없습니다.')).toBeTruthy()
  expect(screen.getByText('승 0')).toBeTruthy()
  expect(screen.getByText('패 0')).toBeTruthy()
})
