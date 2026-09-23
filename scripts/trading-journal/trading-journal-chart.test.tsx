// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const chartMocks = vi.hoisted(() => {
  const charts: Array<ReturnType<typeof createChartApi>> = []
  const series: Array<{
    applyOptions: ReturnType<typeof vi.fn>
    attachPrimitive: ReturnType<typeof vi.fn>
    detachPrimitive: ReturnType<typeof vi.fn>
    options: Record<string, unknown>
    setData: ReturnType<typeof vi.fn>
    type: string
  }> = []

  function createChartApi() {
    const timeScale = { applyOptions: vi.fn(), fitContent: vi.fn() }
    return {
      addSeries: vi.fn((type: string, options: Record<string, unknown>) => {
        const next = { applyOptions: vi.fn(), attachPrimitive: vi.fn(), detachPrimitive: vi.fn(), options, setData: vi.fn(), type }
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
  JOURNAL_CONTINUATION_CANDLE_LIMIT,
  createJournalCumulativeMarkers,
  createJournalMarkerPoints,
  createKstSessionBoundaryTimes,
  mergeJournalChartMarkers,
  prepareJournalCandles,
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

test('keeps the entry candle vivid, dims only following candles, and uses exact-price point series', () => {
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
  expect(chartMocks.series[0].attachPrimitive).toHaveBeenCalledTimes(1)
  expect(chartMocks.series[1].options).toMatchObject({ lineVisible: false, pointMarkersRadius: 7, pointMarkersVisible: true })
  expect(chartMocks.series[2].options).toMatchObject({ lineVisible: false, pointMarkersRadius: 4, pointMarkersVisible: true })
  expect(chartMocks.series[1].setData).toHaveBeenCalledWith([{ time: 36_700, value: 61_123.45 }])
  expect(chartMocks.series[2].setData).toHaveBeenCalledWith([{ time: 36_700, value: 61_123.45 }])
  const candleData = chartMocks.series[0].setData.mock.calls[0][0]
  expect(candleData[119]).not.toHaveProperty('color')
  expect(candleData[120]).toMatchObject({ color: expect.stringContaining('0.22') })
  expect(screen.getByText('진입 후 흐린 구간 · 최대 120봉')).toBeTruthy()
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

test('clears later marker series when moving from final exit back to an earlier action', () => {
  const candles = createCandles()
  const entry = {
    eventType: 'INITIAL_ENTRY' as const, executedAtEpochMs: (candles[10].time + 50) * 1000, id: 'entry',
    orderSide: 'BUY' as const, price: 61_010, quantity: 1,
  }
  const scaleIn = {
    eventType: 'SCALE_IN' as const, executedAtEpochMs: (candles[60].time + 50) * 1000, id: 'scale-in',
    orderSide: 'BUY' as const, price: 61_060, quantity: 1,
  }
  const finalExit = {
    eventType: 'FINAL_EXIT' as const, executedAtEpochMs: (candles[120].time + 50) * 1000, id: 'final-exit',
    orderSide: 'SELL' as const, price: 61_120, quantity: 1,
  }
  const { rerender } = render(<JournalCandlestickChart chart={{ candles, markers: [finalExit], timeframe: '5m' }}
    landmarkMarkers={[entry, scaleIn]} locale="ko" markerCapacity={3} t={t} />)

  expect(chartMocks.series[3].setData).toHaveBeenLastCalledWith([{ time: candles[120].time, value: 61_120 }])
  rerender(<JournalCandlestickChart chart={{ candles, markers: [entry], timeframe: '5m' }}
    landmarkMarkers={[]} locale="ko" markerCapacity={3} t={t} />)

  expect(chartMocks.series[2].setData).toHaveBeenLastCalledWith([])
  expect(chartMocks.series[3].setData).toHaveBeenLastCalledWith([])
  expect(chartMocks.series[5].setData).toHaveBeenLastCalledWith([])
  expect(chartMocks.series[6].setData).toHaveBeenLastCalledWith([])

  rerender(<JournalCandlestickChart chart={{ candles, markers: [scaleIn], timeframe: '5m' }}
    landmarkMarkers={[entry]} locale="ko" markerCapacity={3} t={t} />)
  expect(chartMocks.series[2].setData).toHaveBeenLastCalledWith([{ time: candles[60].time, value: 61_060 }])
  expect(chartMocks.series[3].setData).toHaveBeenLastCalledWith([])
  expect(chartMocks.series[6].setData).toHaveBeenLastCalledWith([])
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

test('caps continuation at 120 candles when the final exit is outside the window', () => {
  const chart = createEventChart('5m')
  chart.candles = createCandles(300)
  chart.continuationStartIndex = 100
  chart.markers.push(finalExitMarker(chart.candles[250], 'outside'))

  const presented = prepareJournalCandles(chart)
  expect(presented).toHaveLength(100 + JOURNAL_CONTINUATION_CANDLE_LIMIT)
  expect(presented[99].continuation).toBe(false)
  expect(presented[100].continuation).toBe(true)
  render(<JournalCandlestickChart chart={chart} locale="ko" t={t} />)
  expect(chartMocks.series[0].setData.mock.calls[0][0]).toHaveLength(220)
  expect(chartMocks.series[2].setData).toHaveBeenLastCalledWith([])
  expect(screen.getByText('최종 종료')).toBeTruthy()
  expect(screen.getByText(/체결 시점을 포함하는 캔들이 없어/)).toBeTruthy()
})

test('stops at an included final exit candle and renders its exact-price point', () => {
  const chart = createEventChart('5m')
  chart.candles = createCandles(260)
  chart.continuationStartIndex = 100
  chart.markers.push(finalExitMarker(chart.candles[145], 'included'))

  expect(prepareJournalCandles(chart)).toHaveLength(146)
  render(<JournalCandlestickChart chart={chart} locale="ko" t={t} />)
  expect(chartMocks.series[2].setData).toHaveBeenCalledWith([{ time: chart.candles[145].time, value: 62_345.67 }])
  expect(chartMocks.series[4].setData).toHaveBeenCalledWith([{ time: chart.candles[145].time, value: 62_345.67 }])
  expect(screen.getByText('최종 종료')).toBeTruthy()
})

test('shows every action from the initial entry through the selected action without duplicating its primary marker', () => {
  const entry = actionEvent('entry', 1, 'INITIAL_ENTRY', 36_750_123, 61_123.45)
  const finalExit = actionEvent('exit', 3, 'FINAL_EXIT', 48_750_123, 62_345.67)
  const selected = actionEvent('partial', 2, 'PARTIAL_EXIT', 42_750_123, 62_000)
  const selectedMarkers = createJournalCumulativeMarkers([selected, finalExit, entry], selected.id)
  const finalMarkers = createJournalCumulativeMarkers([selected, finalExit, entry], finalExit.id)
  const merged = mergeJournalChartMarkers([{
    actionId: selected.id, eventType: selected.type, executedAtEpochMs: selected.executedAtEpochMs, id: selected.id,
    orderSide: selected.orderSide, price: selected.averagePrice, quantity: selected.quantity,
  }, { ...finalMarkers[2], id: 'duplicate-final' }], finalMarkers)

  expect(selectedMarkers.map((marker) => marker.eventType)).toEqual(['INITIAL_ENTRY', 'PARTIAL_EXIT'])
  expect(finalMarkers.map((marker) => marker.eventType)).toEqual(['INITIAL_ENTRY', 'PARTIAL_EXIT', 'FINAL_EXIT'])
  expect(merged.map((marker) => marker.eventType)).toEqual(['INITIAL_ENTRY', 'PARTIAL_EXIT', 'FINAL_EXIT'])
})

test('keeps distinct actions even when their type, millisecond, and price match', () => {
  const first = actionEvent('order-one', 1, 'SCALE_IN', 36_750_123, 61_123.45)
  const second = actionEvent('order-two', 2, 'SCALE_IN', 36_750_123, 61_123.45)
  const landmarks = createJournalCumulativeMarkers([first, second], second.id)

  expect(mergeJournalChartMarkers([], landmarks).map((marker) => marker.actionId)).toEqual(['order-one', 'order-two'])
})

test('separates markers that share one candle while retaining their exact legend prices', () => {
  const candle = createCandles(1)[0]
  const points = createJournalMarkerPoints([candle], [
    finalExitMarker(candle, 'same-candle-a'),
    { ...finalExitMarker(candle, 'same-candle-b'), id: 'final-same-candle-b', price: 62_300 },
  ])

  expect(points).toHaveLength(2)
  expect(points.map((point) => point.time)).toEqual([candle.time, candle.time])
  expect(points.map((point) => point.displayPrice)).not.toEqual(points.map((point) => point.marker.price))
  expect(points[0].displayPrice).not.toBe(points[1].displayPrice)
})

test('marks 09:00 KST daily boundaries only on intraday charts', () => {
  const candles = [
    { close: 1, closeTime: 86_399, high: 1, low: 1, open: 1, time: 82_800, volume: 1 },
    { close: 1, closeTime: 90_000, high: 1, low: 1, open: 1, time: 86_400, volume: 1 },
    { close: 1, closeTime: 176_400, high: 1, low: 1, open: 1, time: 172_800, volume: 1 },
  ]
  expect(createKstSessionBoundaryTimes(candles, '1h')).toEqual([86_400, 172_800])
  expect(createKstSessionBoundaryTimes(candles, '1d')).toEqual([])
  expect(createKstSessionBoundaryTimes([], '5m')).toEqual([])
})

test('selects the containing candle and derives market-appropriate price precision', () => {
  const candles = createCandles()
  expect(resolveMarkerCandleTime(candles, 36_750_123)).toBe(36_700)
  expect(resolveMarkerCandleTime(candles, 1)).toBeNull()
  expect(resolveJournalPriceFormat(candles, [])).toEqual({ minMove: 0.01, precision: 2, type: 'price' })
  expect(resolveJournalPriceFormat([{ ...candles[0], close: 0.004321, high: 0.0045, low: 0.004, open: 0.0042 }], []))
    .toEqual({ minMove: 0.00000001, precision: 8, type: 'price' })
})

test('summary chart keeps its title and endpoint dates inside the SVG axes without a net-change badge', () => {
  render(<JournalSummaryChart locale="ko" summary={{
    from: '2026-09-01T00:00:00Z', to: '2026-10-01T00:00:00Z', realizedPnl: 1,
    fee: 0, funding: 0, deposits: 0, withdrawals: 0, netChange: 0.0012,
    cumulativeChanges: [
      { at: '2026-09-01T00:00:00Z', realizedPnl: 0, fee: 0, funding: 0, deposits: 0, withdrawals: 0, netChange: -0.0004, value: -0.0004 },
      { at: '2026-09-30T00:00:00Z', realizedPnl: 0, fee: 0, funding: 0, deposits: 0, withdrawals: 0, netChange: 0.0016, value: 0.0012 },
    ],
  }} t={t} />)
  const chart = screen.getByRole('img', { name: '누적 순변화액 USDT 차트' })
  expect(chart.getAttribute('viewBox')).toBe('0 0 1200 260')
  const labels = Array.from(chart.querySelectorAll('text')).map((label) => label.textContent)
  expect(labels.filter((label) => label?.endsWith('USDT')).length).toBeGreaterThanOrEqual(3)
  expect(labels).toContain('누적 변화')
  expect(labels).toContain('2026. 9. 1.')
  expect(labels).toContain('2026. 9. 30.')
  expect(screen.getByText('누적 변화').closest('svg')).toBe(chart)
  expect(screen.getByText('2026. 9. 1.').closest('svg')).toBe(chart)
  expect(screen.getByText('2026. 9. 30.').closest('svg')).toBe(chart)
  expect(document.querySelector('[data-tone]')).toBeNull()

  Object.defineProperty(chart, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({ bottom: 300, height: 300, left: 0, right: 1000, top: 0, width: 1000, x: 0, y: 0 }),
  })
  fireEvent.pointerMove(chart, { clientX: 905, clientY: 100 })
  expect(screen.getAllByText('2026. 9. 30.')).toHaveLength(2)
  expect(screen.getAllByText('+0.0012 USDT').length).toBeGreaterThanOrEqual(1)
  fireEvent.pointerLeave(chart)
  expect(screen.queryByText('+0.0012 USDT')).toBeNull()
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

function createCandles(length = 240): JournalCandle[] {
  return Array.from({ length }, (_, index) => {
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

function finalExitMarker(candle: JournalCandle, id: string) {
  return {
    eventType: 'FINAL_EXIT' as const,
    executedAtEpochMs: (candle.time + 50) * 1000,
    id: `final-${id}`,
    orderSide: 'SELL' as const,
    price: 62_345.67,
    quantity: 0.2,
  }
}

function actionEvent(id: string, sequence: number, type: 'INITIAL_ENTRY' | 'PARTIAL_EXIT' | 'FINAL_EXIT', executedAtEpochMs: number, averagePrice: number) {
  return {
    id, sequence, type, orderId: `order-${id}`, orderSide: type === 'INITIAL_ENTRY' ? 'BUY' as const : 'SELL' as const,
    executedAtEpochMs, averagePrice, quantity: 1, positionQuantityAfter: type === 'FINAL_EXIT' ? 0 : 1,
    allocatedRealizedPnl: 0, allocatedCommission: 0, fillCount: 1, aggregated: false, fills: [], charts: [],
  }
}
