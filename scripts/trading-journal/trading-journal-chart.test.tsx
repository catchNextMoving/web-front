// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const chartMocks = vi.hoisted(() => {
  const charts: Array<ReturnType<typeof createChartApi>> = []
  const series: Array<{ applyOptions: ReturnType<typeof vi.fn>; options: Record<string, unknown>; setData: ReturnType<typeof vi.fn>; type: string }> = []

  function createChartApi() {
    const timeScale = { applyOptions: vi.fn(), fitContent: vi.fn() }
    return {
      addSeries: vi.fn((type: string, options: Record<string, unknown>) => {
        const next = { applyOptions: vi.fn(), options, setData: vi.fn(), type }
        series.push(next)
        return next
      }),
      applyOptions: vi.fn(),
      remove: vi.fn(),
      timeScale: vi.fn(() => timeScale),
    }
  }

  return {
    charts,
    createChart: vi.fn(() => {
      const chart = createChartApi()
      charts.push(chart)
      return chart
    }),
    reset() {
      charts.length = 0
      series.length = 0
    },
    series,
  }
})

vi.mock('lightweight-charts', () => ({
  CandlestickSeries: 'candlestick',
  ColorType: { Solid: 'solid' },
  LineSeries: 'line',
  createChart: chartMocks.createChart,
}))

import { createTranslator } from '../../src/app/i18n.ts'
import { JournalCandlestickChart } from '../../src/modules/trading-journal/components/JournalCandlestickChart.tsx'
import { JournalSummaryChart } from '../../src/modules/trading-journal/components/JournalSummaryChart.tsx'
import { createSummaryAxis, formatSummaryAxisAmount } from '../../src/modules/trading-journal/components/summaryAxis.ts'
import {
  resolveJournalPriceFormat,
  resolveMarkerCandleTime,
} from '../../src/modules/trading-journal/components/journalChartPresentation.ts'
import type { JournalCandle, JournalEventChart } from '../../src/modules/trading-journal/api/tradingJournal.ts'

const t = createTranslator('ko')

beforeEach(() => {
  chartMocks.reset()
  chartMocks.createChart.mockClear()
})

afterEach(() => cleanup())

test('renders all 240 candles with a visible right axis and price-anchored fill point series', () => {
  const chart = createEventChart('5m')
  render(<JournalCandlestickChart chart={chart} locale="ko" t={t} />)

  expect(chartMocks.createChart).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({
    autoSize: true,
    rightPriceScale: expect.objectContaining({
      borderVisible: true,
      minimumWidth: 84,
      ticksVisible: true,
      visible: true,
    }),
  }))
  expect(chartMocks.series[0]).toMatchObject({ type: 'candlestick' })
  expect(chartMocks.series[0].setData.mock.calls[0][0]).toHaveLength(240)
  expect(chartMocks.series.slice(1).map((series) => series.type)).toEqual(['line', 'line'])
  expect(chartMocks.series[1].options).toMatchObject({ lineVisible: false, pointMarkersRadius: 7, pointMarkersVisible: true })
  expect(chartMocks.series[2].options).toMatchObject({ lineVisible: false, pointMarkersRadius: 4, pointMarkersVisible: true })
  expect(chartMocks.series[1].setData).toHaveBeenCalledWith([{ time: 36_700, value: 61_123.45 }])
  expect(chartMocks.series[2].setData).toHaveBeenCalledWith([{ time: 36_700, value: 61_123.45 }])
})

test('updates one stable chart instance when timeframe and marker data change', () => {
  const { rerender } = render(<JournalCandlestickChart chart={createEventChart('5m')} locale="ko" t={t} />)
  const firstChart = chartMocks.charts[0]
  window.dispatchEvent(new Event('resize'))
  const nextChart = createEventChart('1h')
  nextChart.markers[0].price = 62_000
  rerender(<JournalCandlestickChart chart={nextChart} locale="ko" t={t} />)

  expect(firstChart.remove).not.toHaveBeenCalled()
  expect(chartMocks.createChart).toHaveBeenCalledTimes(1)
  expect(chartMocks.series.filter((series) => series.type === 'line')).toHaveLength(2)
  expect(chartMocks.series[0].setData).toHaveBeenCalledTimes(2)
  expect(chartMocks.series[1].setData).toHaveBeenLastCalledWith([{ time: 36_700, value: 62_000 }])
})

test('does not snap a fill point onto stale candles when its timestamp is unavailable', () => {
  const chart = createEventChart('5m')
  chart.markers[0].executedAtEpochMs = 999_999_000
  render(<JournalCandlestickChart chart={chart} locale="ko" t={t} />)

  expect(chartMocks.series).toHaveLength(3)
  expect(chartMocks.series[1].setData).toHaveBeenLastCalledWith([])
  expect(chartMocks.series[2].setData).toHaveBeenLastCalledWith([])
  expect(screen.getByText(/체결 시점을 포함하는 캔들이 없어/)).toBeTruthy()
})

test('selects the containing candle and derives market-appropriate price precision', () => {
  const candles = createCandles()
  expect(resolveMarkerCandleTime(candles, 36_750_123)).toBe(36_700)
  expect(resolveMarkerCandleTime(candles, 1)).toBeNull()
  expect(resolveJournalPriceFormat(candles, [])).toEqual({ minMove: 0.01, precision: 2, type: 'price' })
  expect(resolveJournalPriceFormat([{ ...candles[0], close: 0.004321, high: 0.0045, low: 0.004, open: 0.0042 }], []))
    .toEqual({ minMove: 0.00000001, precision: 8, type: 'price' })
})

test('summary chart always renders a right-side USDT amount axis', () => {
  render(<JournalSummaryChart locale="ko" summary={{
    from: '2026-09-01T00:00:00Z', to: '2026-10-01T00:00:00Z', realizedPnl: 1,
    fee: 0, funding: 0, deposits: 0, withdrawals: 0, netChange: 0.0012,
    cumulativeChanges: [
      { at: '2026-09-01T00:00:00Z', realizedPnl: 0, fee: 0, funding: 0, deposits: 0, withdrawals: 0, netChange: -0.0004, value: -0.0004 },
      { at: '2026-09-30T00:00:00Z', realizedPnl: 0, fee: 0, funding: 0, deposits: 0, withdrawals: 0, netChange: 0.0016, value: 0.0012 },
    ],
  }} t={t} />)
  const chart = screen.getByRole('img', { name: '누적 순변화액 USDT 차트' })
  expect(chart.querySelectorAll('text').length).toBeGreaterThanOrEqual(3)
  expect(Array.from(chart.querySelectorAll('text')).every((label) => label.textContent?.endsWith('USDT'))).toBe(true)
})

test.each([
  [[0, 100], 0, 100],
  [[-100, 0], -100, 0],
  [[0, 0], -0.5, 0.5],
  [[-0.0004, 0.0012], -0.0004, 0.0012],
] as const)('summary axis remains readable for values %j', (values, expectedMin, expectedMax) => {
  const axis = createSummaryAxis([...values])
  expect(axis.min).toBeLessThanOrEqual(expectedMin)
  expect(axis.max).toBeGreaterThanOrEqual(expectedMax)
  expect(axis.ticks).toContain(0)
  expect(axis.ticks.length).toBeGreaterThanOrEqual(2)
  expect(formatSummaryAxisAmount(axis.ticks[0], 'en')).toMatch(/USDT$/)
})

function createEventChart(timeframe: '5m' | '1h'): JournalEventChart {
  return {
    candles: createCandles(),
    markers: [{
      eventType: 'INITIAL_ENTRY',
      executedAtEpochMs: 36_750_123,
      id: `marker-${timeframe}`,
      orderSide: 'BUY',
      price: 61_123.45,
      quantity: 0.2,
    }],
    timeframe,
  }
}

function createCandles(): JournalCandle[] {
  return Array.from({ length: 240 }, (_, index) => {
    const time = 1_000 + index * 300
    return {
      close: 61_000 + index,
      closeTime: time + 299,
      high: 61_010 + index,
      low: 60_990 + index,
      open: 61_000 + index - 2,
      time,
      volume: 100 + index,
    }
  })
}
