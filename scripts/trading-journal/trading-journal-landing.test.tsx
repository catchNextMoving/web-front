// @vitest-environment jsdom

import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test } from 'vitest'
import { createTranslator } from '../../src/app/i18n.ts'
import { ActionTimelinePreview, PositionReviewPreview } from '../../src/modules/trading-journal/components/JournalLandingTradePreview.tsx'
import { landingActionTime, landingScenarioStats, landingScenarios } from '../../src/modules/trading-journal/components/journalLandingScenarios.ts'

afterEach(cleanup)

test('ETH short profit and BTC long loss use actual candle closes for the hypothetical fills', () => {
  const [eth, btc] = landingScenarios
  expect(eth.candles).toHaveLength(52)
  expect(btc.candles).toHaveLength(52)
  expect(eth.candles[8][3]).toBe(2759.16)
  expect(eth.candles[25][3]).toBe(2667.01)
  expect(eth.candles[44][3]).toBe(2647.6)
  expect(btc.candles[8][3]).toBe(86143.2)
  expect(btc.candles[44][3]).toBe(83231.7)
  expect(landingActionTime(eth, eth.actions[0]).toISOString()).toBe('2026-09-23T00:59:59.999Z')
  expect(landingActionTime(eth, eth.actions[2]).toISOString()).toBe('2026-09-24T12:59:59.999Z')
  expect(landingScenarioStats(eth).netPnl).toBeGreaterThan(0)
  expect(landingScenarioStats(btc).netPnl).toBeLessThan(0)
})

test.each(['ko', 'en'] as const)('%s position preview shows ETH and BTC scenarios with candle charts', (locale) => {
  const t = createTranslator(locale)
  render(<PositionReviewPreview locale={locale} t={t} />)
  expect(screen.getByText('ETHUSDT')).toBeTruthy()
  expect(screen.getByText('BTCUSDT')).toBeTruthy()
  expect(screen.getAllByRole('img')).toHaveLength(2)
  expect(screen.getAllByText(t('journal.landing.preview.virtual'))).toHaveLength(2)
  expect(screen.queryByText('BNBUSDT')).toBeNull()
  expect(screen.queryByText('GUAUSDT')).toBeNull()
  expect(document.querySelectorAll('[data-candle-phase="future"]')).toHaveLength(0)
})

test('timeline exposes and switches all three hypothetical trade actions', async () => {
  const user = userEvent.setup()
  const t = createTranslator('ko')
  render(<ActionTimelinePreview locale="ko" t={t} />)
  const actions = screen.getByLabelText(t('journal.landing.timeline.actions'))
  const entry = within(actions).getByRole('button', { name: `1${t('journal.landing.timeline.initialEntry')}` })
  const additional = within(actions).getByRole('button', { name: `2${t('journal.landing.timeline.additionalEntry')}` })
  const exit = within(actions).getByRole('button', { name: `3${t('journal.landing.timeline.fullExit')}` })
  expect(additional.getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByText('2,667.01 USDT')).toBeTruthy()
  expect(document.querySelectorAll('[data-candle-phase="future"]')).toHaveLength(26)

  await user.click(entry)
  expect(entry.getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByText('2,759.16 USDT')).toBeTruthy()
  expect(document.querySelectorAll('[data-candle-phase="future"]')).toHaveLength(43)

  await user.click(exit)
  expect(exit.getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByText('2,647.60 USDT')).toBeTruthy()
  expect(document.querySelectorAll('[data-candle-phase="future"]')).toHaveLength(7)
})
