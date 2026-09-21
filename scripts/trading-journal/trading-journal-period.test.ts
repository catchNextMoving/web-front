import { describe, expect, test } from 'vitest'
import {
  createPresetJournalPeriod,
  formatLocalCalendarDate,
  journalPeriodToEpochRange,
  readJournalPeriod,
  validateJournalPeriod,
} from '../../src/modules/trading-journal/model/journalPeriod.ts'

describe('trading journal period contract', () => {
  test('uses the browser-local calendar day for presets without leaking the UTC day', () => {
    const localEarlyMorning = new Date(2026, 8, 21, 0, 15, 0)
    expect(formatLocalCalendarDate(localEarlyMorning)).toBe('2026-09-21')
    expect(createPresetJournalPeriod('1m', localEarlyMorning)).toEqual({
      from: '2026-08-22',
      preset: '1m',
      to: '2026-09-21',
    })
  })

  test('converts the inclusive UI end date to the next UTC midnight for APIs', () => {
    expect(journalPeriodToEpochRange({ from: '2026-09-01', to: '2026-09-30' })).toEqual({
      fromEpochMs: Date.parse('2026-09-01T00:00:00.000Z'),
      toEpochMs: Date.parse('2026-10-01T00:00:00.000Z'),
    })
    expect(journalPeriodToEpochRange({ from: '2024-02-01', to: '2024-02-29' }).toEpochMs)
      .toBe(Date.parse('2024-03-01T00:00:00.000Z'))
  })

  test('accepts exactly three years and rejects longer or malformed custom ranges', () => {
    expect(validateJournalPeriod('2023-09-22', '2026-09-21')).toBe('valid')
    expect(validateJournalPeriod('2023-09-21', '2026-09-21')).toBe('too-long')
    expect(validateJournalPeriod('2026-10-01', '2026-09-21')).toBe('invalid')
    expect(validateJournalPeriod('2026-02-30', '2026-09-21')).toBe('invalid')
  })

  test('restores a valid custom range from URL state and falls back from invalid state', () => {
    const fallback = createPresetJournalPeriod('1m', new Date(2026, 8, 21, 12))
    expect(readJournalPeriod(new URLSearchParams(), fallback)).toEqual(fallback)
    expect(readJournalPeriod(new URLSearchParams('from=2026-07-01&to=2026-09-21&range=custom'), fallback))
      .toEqual({ from: '2026-07-01', preset: 'custom', to: '2026-09-21' })
    expect(readJournalPeriod(new URLSearchParams('from=2020-01-01&to=2026-09-21&range=custom'), fallback))
      .toEqual(fallback)
  })
})
