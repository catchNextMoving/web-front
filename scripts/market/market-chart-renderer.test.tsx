// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

const chartMocks = vi.hoisted(() => {
  type MockSeries = ReturnType<typeof createSeries>
  const state: {
    chart: ReturnType<typeof createChartApi> | null
    createChart: ReturnType<typeof vi.fn>
    emitVisibleRangeOnSetData: boolean
    series: MockSeries[]
  } = {
    chart: null,
    createChart: vi.fn(),
    emitVisibleRangeOnSetData: false,
    series: [],
  }

  function createSeries(initialPane: number) {
    let paneIndex = initialPane
    return {
      applyOptions: vi.fn(),
      barsInLogicalRange: vi.fn(() => ({ barsAfter: 100, barsBefore: 100 })),
      getPane: vi.fn(() => ({ paneIndex: () => paneIndex })),
      moveToPane: vi.fn((nextPane: number) => { paneIndex = nextPane }),
      priceScale: vi.fn(() => ({ applyOptions: vi.fn() })),
      priceToCoordinate: vi.fn((value: number) => value),
      setData: vi.fn(() => {
        if (state.emitVisibleRangeOnSetData) state.chart?.emitVisibleRange()
      }),
    }
  }

  function createChartApi() {
    let visibleRange = { from: 1, to: 3 }
    let visibleRangeHandler: ((range: { from: number; to: number } | null) => void) | null = null
    const timeScale = {
      fitContent: vi.fn(),
      getVisibleLogicalRange: vi.fn(() => visibleRange),
      getVisibleRange: vi.fn(() => ({ from: 1, to: 3 })),
      logicalToCoordinate: vi.fn((value: number) => value * 10),
      options: vi.fn(() => ({ barSpacing: 6 })),
      setVisibleLogicalRange: vi.fn((range: { from: number; to: number }) => { visibleRange = range }),
      setVisibleRange: vi.fn(),
      subscribeVisibleLogicalRangeChange: vi.fn((handler) => { visibleRangeHandler = handler }),
      timeToCoordinate: vi.fn((value: number) => value * 10),
      unsubscribeVisibleLogicalRangeChange: vi.fn(),
    }
    return {
      applyOptions: vi.fn(),
      addSeries: vi.fn((_seriesType, _options, paneIndex = 0) => {
        const series = createSeries(paneIndex)
        state.series.push(series)
        return series
      }),
      emitVisibleRange: () => visibleRangeHandler?.(visibleRange),
      panes: vi.fn(() => Array.from({ length: 16 }, () => ({
        getHeight: () => 100,
        setStretchFactor: vi.fn(),
      }))),
      remove: vi.fn(),
      subscribeCrosshairMove: vi.fn(),
      timeScale: vi.fn(() => timeScale),
      unsubscribeCrosshairMove: vi.fn(),
    }
  }

  state.createChart.mockImplementation(() => {
    state.chart = createChartApi()
    return state.chart
  })

  return {
    createChart: state.createChart,
    reset() {
      state.chart = null
      state.emitVisibleRangeOnSetData = false
      state.series = []
      state.createChart.mockClear()
    },
    state,
  }
})

vi.mock('lightweight-charts', () => ({
  CandlestickSeries: Symbol('CandlestickSeries'),
  ColorType: { Solid: 'solid' },
  HistogramSeries: Symbol('HistogramSeries'),
  LineSeries: Symbol('LineSeries'),
  LineStyle: { Dashed: 2, Solid: 0 },
  createChart: chartMocks.createChart,
}))

import { MarketCandlestickChart } from '../../src/modules/market/components/MarketCandlestickChart.tsx'
import { bindMarketChartGestures } from '../../src/modules/market/model/marketChartGestures.ts'
import {
  cloneMarketIndicatorAppearanceSettings,
  defaultMarketIndicatorAppearanceSettings,
} from '../../src/modules/market/model/marketIndicatorAppearance.ts'
import { defaultMarketIndicatorSettings } from '../../src/modules/market/model/marketIndicatorSettings.ts'
import type { MarketIndicatorId } from '../../src/modules/market/model/marketIndicatorDefinitions.ts'
import { defaultMarketMovingAverageLines } from '../../src/modules/market/model/marketMovingAverageSettings.ts'
import { createTranslator } from '../../src/app/i18n.ts'
import type { MarketCandle } from '../../src/modules/market/api/marketData.ts'

beforeEach(() => {
  chartMocks.reset()
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    callback(0)
    return 1
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('market chart renderer lifecycle', () => {
  test('price-axis touch scales while plot touch still allows page scrolling', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })))
    const container = document.createElement('div')
    container.innerHTML = '<table><tbody><tr><td></td><td><canvas></canvas></td><td><canvas></canvas></td></tr><tr><td></td></tr></tbody></table>'
    document.body.append(container)
    const applyOptions = vi.fn()
    const unbind = bindMarketChartGestures({ applyOptions }, container)
    const [plotCanvas, axisCanvas] = container.querySelectorAll('canvas')

    fireEvent.touchStart(plotCanvas, { touches: [{}] })
    expect(applyOptions).toHaveBeenCalledTimes(1)
    fireEvent.touchEnd(window, { touches: [] })
    fireEvent.touchStart(axisCanvas, { touches: [{}] })
    expect(applyOptions).toHaveBeenLastCalledWith({ handleScroll: { vertTouchDrag: true } })
    fireEvent.touchEnd(window, { touches: [] })
    expect(applyOptions).toHaveBeenLastCalledWith({ handleScroll: { vertTouchDrag: false } })

    unbind()
    container.remove()
  })

  test('mobile gestures keep price-axis scaling while releasing page scrolling and restore desktop behavior without resetting the chart', () => {
    let onMediaChange = () => {}
    const media = {
      matches: true,
      addEventListener: vi.fn((_event, listener) => { onMediaChange = listener }),
      removeEventListener: vi.fn(),
    }
    vi.stubGlobal('matchMedia', vi.fn(() => media))
    const { unmount } = renderChart(createCandles(40), createTranslator('ko'))
    const chartApi = chartMocks.state.chart!
    expect(chartApi.applyOptions).toHaveBeenLastCalledWith({
      handleScroll: { horzTouchDrag: true, vertTouchDrag: false },
      handleScale: {
        axisPressedMouseMove: { price: true, time: false },
        pinch: true,
      },
      layout: { panes: { enableResize: false } },
      rightPriceScale: { borderVisible: false },
    })
    chartApi.timeScale().setVisibleLogicalRange({ from: 10, to: 20 })
    act(() => {
      media.matches = false
      onMediaChange()
    })
    expect(chartApi.applyOptions).toHaveBeenLastCalledWith({
      handleScroll: { horzTouchDrag: true, vertTouchDrag: true },
      handleScale: {
        axisPressedMouseMove: { price: true, time: true },
        pinch: true,
      },
      layout: { panes: { enableResize: true } },
      rightPriceScale: { borderVisible: false },
    })
    expect(chartMocks.createChart).toHaveBeenCalledOnce()
    expect(chartApi.timeScale().getVisibleLogicalRange()).toEqual({ from: 10, to: 20 })
    unmount()
    expect(media.removeEventListener).toHaveBeenCalledWith('change', onMediaChange)
  })

  test('creates series only for active and enabled indicators', async () => {
    render(chart(createCandles(3), createTranslator('ko'), {
      activeIndicators: ['sma', 'volume'],
    }))

    await waitFor(() => expect(chartMocks.state.chart?.addSeries).toHaveBeenCalledTimes(5))
  })

  test('rebuilds the chart topology when an indicator is activated', async () => {
    const candles = createCandles(3)
    const { rerender } = render(chart(candles, createTranslator('ko'), {
      activeIndicators: ['volume'],
    }))

    await waitFor(() => expect(chartMocks.state.chart?.addSeries).toHaveBeenCalledTimes(2))
    rerender(chart(candles, createTranslator('ko'), {
      activeIndicators: ['volume', 'rsi'],
    }))

    await waitFor(() => expect(chartMocks.createChart).toHaveBeenCalledTimes(2))
    expect(chartMocks.state.chart?.addSeries).toHaveBeenCalledTimes(7)
    expect(chartMocks.state.chart?.timeScale().setVisibleRange).toHaveBeenCalledWith({
      from: 1,
      to: 3,
    })
  })

  test('locale changes update React overlays without recreating the chart', async () => {
    const candles = createCandles(3)
    const { rerender } = renderChart(candles, createTranslator('ko'))

    await waitFor(() => expect(chartMocks.createChart).toHaveBeenCalledOnce())
    rerender(chart(candles, createTranslator('en')))

    expect(chartMocks.createChart).toHaveBeenCalledOnce()
  })

  test('active pane indicators move named series and cleanup chart subscriptions', async () => {
    const { unmount } = renderChart(createCandles(40), createTranslator('ko'))
    const chartApi = chartMocks.state.chart

    await waitFor(() => expect(chartApi?.addSeries).toHaveBeenCalled())
    expect(chartMocks.state.series.some((series) => series.moveToPane.mock.calls.some(([pane]) => pane > 0))).toBe(true)

    unmount()
    expect(chartApi?.timeScale().unsubscribeVisibleLogicalRangeChange).toHaveBeenCalledOnce()
    expect(chartApi?.unsubscribeCrosshairMove).toHaveBeenCalledOnce()
    expect(chartApi?.remove).toHaveBeenCalledOnce()
  })

  test('prepending candles preserves the visible logical range', async () => {
    const initialCandles = createCandles(3, 2)
    const { rerender } = renderChart(initialCandles, createTranslator('ko'))
    const chartApi = chartMocks.state.chart

    await waitFor(() => expect(chartApi?.timeScale().fitContent).toHaveBeenCalled())
    chartApi?.emitVisibleRange()
    rerender(chart(createCandles(4, 1), createTranslator('ko')))

    await waitFor(() => expect(chartApi?.timeScale().setVisibleLogicalRange).toHaveBeenCalledWith({
      from: 2,
      to: 4,
    }))
  })

  test('trimming candles before the viewport preserves the anchored candle time', async () => {
    const initialCandles = createCandles(5, 1)
    const { rerender } = renderChart(initialCandles, createTranslator('ko'))
    const chartApi = chartMocks.state.chart

    await waitFor(() => expect(chartApi?.timeScale().fitContent).toHaveBeenCalled())
    rerender(chart(createCandles(5, 3), createTranslator('ko')))

    await waitFor(() => expect(chartApi?.timeScale().setVisibleLogicalRange).toHaveBeenCalledWith({
      from: -1,
      to: 1,
    }))
  })

  test.each(['append', 'prepend'] as const)('%s during a drag waits and anchors to the release viewport', (direction) => {
    vi.useFakeTimers()
    const initialCandles = createCandles(100, 101)
    const onLoadMoreAfter = vi.fn()
    const onLoadMoreBefore = vi.fn()
    const props = { onLoadMoreAfter, onLoadMoreBefore }
    const { container, rerender } = render(chart(initialCandles, createTranslator('ko'), props))
    const chartApi = chartMocks.state.chart!
    const priceSeries = chartMocks.state.series[0]
    const chartContainer = container.firstElementChild!.firstElementChild!
    chartApi.timeScale().setVisibleLogicalRange({ from: 20, to: 60 })
    fireEvent.mouseDown(chartContainer, { button: 0 })

    const nextCandles = direction === 'append' ? createCandles(280, 101) : createCandles(200, 1)
    rerender(chart(nextCandles, createTranslator('ko'), props))
    expect(priceSeries.setData).toHaveBeenCalledOnce()

    // The user continues moving while the response is waiting to be applied.
    chartApi.timeScale().setVisibleLogicalRange({ from: 35, to: 75 })
    priceSeries.barsInLogicalRange.mockReturnValue({ barsAfter: 0, barsBefore: 0 })
    act(() => chartApi.emitVisibleRange())
    expect(onLoadMoreAfter).not.toHaveBeenCalled()
    expect(onLoadMoreBefore).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(500))
    expect(priceSeries.setData).toHaveBeenCalledOnce()

    // Release outside the chart must still flush the pending update.
    fireEvent.mouseUp(document, { button: 0 })
    act(() => vi.advanceTimersByTime(120))
    expect(priceSeries.setData).toHaveBeenCalledTimes(2)
    expect(chartApi.timeScale().getVisibleLogicalRange()).toEqual(direction === 'append'
      ? { from: 35, to: 75 }
      : { from: 135, to: 175 })
  })

  test('keeps only the latest pending batch and discards it when the chart is reset', () => {
    vi.useFakeTimers()
    const { container, rerender } = renderChart(createCandles(100), createTranslator('ko'))
    const oldSeries = chartMocks.state.series[0]
    fireEvent.mouseDown(container.firstElementChild!.firstElementChild!, { button: 0 })
    rerender(chart(createCandles(200), createTranslator('ko')))
    rerender(chart(createCandles(300), createTranslator('ko')))
    expect(oldSeries.setData).toHaveBeenCalledOnce()

    rerender(chart(createCandles(10, 1000), createTranslator('ko'), { resetKey: 'another-symbol' }))
    fireEvent.mouseUp(document, { button: 0 })
    act(() => vi.advanceTimersByTime(500))
    expect(oldSeries.setData).toHaveBeenCalledOnce()
    expect(chartMocks.state.series.at(-1)?.setData).toHaveBeenCalledOnce()
  })

  test('series replacement events do not trigger lazy loading callbacks', async () => {
    const onLoadMoreAfter = vi.fn()
    const onLoadMoreBefore = vi.fn()
    const initialCandles = createCandles(3, 2)
    const { rerender } = render(
      chart(initialCandles, createTranslator('ko'), { onLoadMoreAfter, onLoadMoreBefore }),
    )

    await waitFor(() => expect(chartMocks.state.chart?.timeScale().fitContent).toHaveBeenCalled())
    chartMocks.state.series[0].barsInLogicalRange.mockReturnValue({ barsAfter: 0, barsBefore: 0 })
    chartMocks.state.emitVisibleRangeOnSetData = true
    rerender(chart(createCandles(4, 1), createTranslator('ko'), {
      onLoadMoreAfter,
      onLoadMoreBefore,
    }))

    await waitFor(() => expect(chartMocks.state.series[0].setData).toHaveBeenCalledTimes(2))
    expect(onLoadMoreAfter).not.toHaveBeenCalled()
    expect(onLoadMoreBefore).not.toHaveBeenCalled()
  })

  test('requests the full visible historical shortage once without an automatic recheck', async () => {
    const onLoadMoreAfter = vi.fn()
    const onLoadMoreBefore = vi.fn()
    const initialCandles = createCandles(3, 2)
    const { rerender } = render(
      chart(initialCandles, createTranslator('ko'), { onLoadMoreAfter, onLoadMoreBefore }),
    )
    const chartApi = chartMocks.state.chart

    await waitFor(() => expect(chartApi?.timeScale().fitContent).toHaveBeenCalled())
    chartMocks.state.series[0].barsInLogicalRange.mockReturnValue({
      barsAfter: 300,
      barsBefore: -500,
    })
    chartApi?.timeScale().setVisibleLogicalRange({ from: -599, to: 400 })
    chartApi?.emitVisibleRange()

    expect(onLoadMoreBefore).toHaveBeenCalledOnce()
    expect(onLoadMoreBefore).toHaveBeenCalledWith(750)
    expect(onLoadMoreAfter).not.toHaveBeenCalled()

    chartMocks.state.emitVisibleRangeOnSetData = true
    rerender(chart(createCandles(4, 1), createTranslator('ko'), {
      onLoadMoreAfter,
      onLoadMoreBefore,
    }))

    await waitFor(() => expect(chartMocks.state.series[0].setData).toHaveBeenCalledTimes(2))
    expect(onLoadMoreBefore).toHaveBeenCalledOnce()
    expect(onLoadMoreAfter).not.toHaveBeenCalled()
  })

  test('candle updates do not rebuild indicator pane placement', async () => {
    const initialCandles = createCandles(3, 2)
    const { rerender } = renderChart(initialCandles, createTranslator('ko'))

    await waitFor(() => expect(chartMocks.state.series.some((series) => series.moveToPane.mock.calls.length > 0)).toBe(true))
    const initialMoveCount = chartMocks.state.series.reduce(
      (count, series) => count + series.moveToPane.mock.calls.length,
      0,
    )
    rerender(chart(createCandles(4, 1), createTranslator('ko')))

    await waitFor(() => expect(chartMocks.state.series[0].setData).toHaveBeenCalledTimes(2))
    expect(chartMocks.state.series.reduce(
      (count, series) => count + series.moveToPane.mock.calls.length,
      0,
    )).toBe(initialMoveCount)
  })
})

function renderChart(candles: MarketCandle[], t: ReturnType<typeof createTranslator>) {
  return render(chart(candles, t))
}

const activeIndicators: MarketIndicatorId[] = ['volume', 'rsi', 'dmi']

function chart(
  candles: MarketCandle[],
  t: ReturnType<typeof createTranslator>,
  options: {
    activeIndicators?: MarketIndicatorId[]
    resetKey?: string
    onLoadMoreAfter?: (minimumCandleCount?: number) => void
    onLoadMoreBefore?: (minimumCandleCount?: number) => void
  } = {},
) {
  return (
    <MarketCandlestickChart
      activeIndicators={options.activeIndicators ?? activeIndicators}
      candles={candles}
      indicatorAppearanceSettings={cloneMarketIndicatorAppearanceSettings(
        defaultMarketIndicatorAppearanceSettings,
      )}
      indicatorCandles={candles}
      indicatorSettings={defaultMarketIndicatorSettings}
      locale="ko"
      movingAverageLines={defaultMarketMovingAverageLines}
      onLoadMoreAfter={options.onLoadMoreAfter}
      onLoadMoreBefore={options.onLoadMoreBefore}
      resetKey={options.resetKey ?? 'renderer-test'}
      t={t}
      volumeUnit="BTC"
    />
  )
}

function createCandles(count: number, startTime = 1): MarketCandle[] {
  return Array.from({ length: count }, (_, index) => {
    const value = startTime + index
    return {
      close: value + 0.5,
      high: value + 1,
      low: value - 1,
      open: value,
      time: value,
      volume: value * 10,
    }
  })
}
