// @vitest-environment jsdom

import { cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { MarketIndicatorSettingsDialog } from '../../src/modules/market/components/MarketIndicatorSettingsDialog.tsx'
import { MarketChartMetrics } from '../../src/modules/market/components/MarketChartMetrics.tsx'
import {
  cloneMarketIndicatorAppearanceSettings,
  defaultMarketIndicatorAppearanceSettings,
} from '../../src/modules/market/model/marketIndicatorAppearance.ts'
import { defaultMarketIndicatorSettings } from '../../src/modules/market/model/marketIndicatorSettings.ts'
import { defaultMarketMovingAverageLines } from '../../src/modules/market/model/marketMovingAverageSettings.ts'
import { quickMarketIndicatorIds, toggleMarketIndicator } from '../../src/modules/market/model/marketIndicatorRegistry.ts'
import { useMarketIndicatorCalculationInputs } from '../../src/modules/market/model/useMarketIndicatorCalculationInputs.ts'
import { createTranslator } from '../../src/app/i18n.ts'
import type { MarketListing } from '../../src/modules/market/api/marketData.ts'
import { createTimeframeGroups } from '../../src/modules/market/model/marketTimeframes.ts'
import { MarketChartControls, MarketTimeframeControls } from '../../src/modules/market/pages/MarketChartControls.tsx'
import { MarketMobileTimeframeControls } from '../../src/modules/market/pages/MarketMobileTimeframeControls.tsx'

const t = createTranslator('ko')

afterEach(() => cleanup())

describe('calendar timeframe controls', () => {
  test.each(['ko', 'en'] as const)('mobile picker keeps every supported timeframe including calendar codes in %s', async (locale) => {
    const user = userEvent.setup()
    const onTimeframeChange = vi.fn()
    const translator = createTranslator(locale)
    render(<MarketMobileTimeframeControls
      availableTimeframeGroups={createTimeframeGroups(['15m', '1h', '4h', '1d', '1M', '1y'])}
      onTimeframeChange={onTimeframeChange}
      t={translator}
      timeframe="1d"
    />)
    const picker = screen.getByRole('combobox', { name: translator('marketChart.allTimeframes') })
    expect(screen.getAllByRole('option').map((option) => (option as HTMLOptionElement).value))
      .toEqual(['15m', '1h', '4h', '1d', '1M', '1y'])
    await user.selectOptions(picker, '1M')
    expect(onTimeframeChange).toHaveBeenLastCalledWith('1M')
    await user.selectOptions(picker, '1y')
    expect(onTimeframeChange).toHaveBeenLastCalledWith('1y')
    await user.click(screen.getByRole('button', { name: locale === 'ko' ? '15분' : '15m' }))
    expect(onTimeframeChange).toHaveBeenLastCalledWith('15m')
  })

  test.each(['ko', 'en'] as const)('selects catalog monthly/yearly codes with %s labels by keyboard', async (locale) => {
    const user = userEvent.setup()
    const onTimeframeChange = vi.fn()
    render(<MarketTimeframeControls
      availableTimeframeGroups={createTimeframeGroups(['1M', '1y'])}
      onTimeframeChange={onTimeframeChange}
      t={createTranslator(locale)}
      timeframe="1M"
    />)
    expect(screen.getByText(locale === 'ko' ? '월' : 'M')).toBeTruthy()
    expect(screen.getByText(locale === 'ko' ? '년' : 'y')).toBeTruthy()
    expect(screen.getByRole('button', { name: locale === 'ko' ? '1월' : '1M' }).getAttribute('aria-pressed')).toBe('true')
    await user.tab()
    await user.keyboard('{Enter}')
    expect(onTimeframeChange).toHaveBeenLastCalledWith('1M')
    await user.tab()
    await user.keyboard('{Enter}')
    expect(onTimeframeChange).toHaveBeenLastCalledWith('1y')
  })

  test('does not offer calendar timeframes absent from the selected catalog listing', () => {
    render(<MarketTimeframeControls
      availableTimeframeGroups={createTimeframeGroups(['1d'])}
      onTimeframeChange={vi.fn()}
      t={t}
      timeframe="1d"
    />)
    expect(screen.queryByRole('button', { name: '1월' })).toBeNull()
    expect(screen.queryByRole('button', { name: '1년' })).toBeNull()
  })

  test.each(['1m', '1M', '1y'])('preserves the case-sensitive %s code in the chart summary', (timeframe) => {
    render(<MarketChartMetrics candles={[]} listing={marketListing()} locale="ko" t={t} timeframe={timeframe} />)
    expect(screen.getByText(timeframe)).toBeTruthy()
  })
})

describe('market indicator controls', () => {
  test('quick controls keep MA, BOLL, RSI, and VOL in their configured order', () => {
    expect(quickMarketIndicatorIds).toEqual(['sma', 'bollinger', 'rsi', 'volume'])
    expect(toggleMarketIndicator(['sma', 'volume'], 'rsi')).toEqual(['sma', 'volume', 'rsi'])
    expect(toggleMarketIndicator(['sma', 'volume', 'rsi'], 'rsi')).toEqual(['sma', 'volume'])
  })

  test('BOLL blocks fractional periods and renders translated plot labels', () => {
    renderDialog('bollinger')
    const periodInput = screen.getByLabelText('기간')
    const applyButton = screen.getByRole('button', { name: '적용' })

    expect(screen.getByText('배경')).toBeTruthy()
    expect(screen.getByText('상단선')).toBeTruthy()
    fireEvent.change(periodInput, { target: { value: '20.5' } })
    expect((applyButton as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('입력값의 범위와 형식을 확인해 주세요.')).toBeTruthy()

    fireEvent.change(periodInput, { target: { value: '21' } })
    expect((applyButton as HTMLButtonElement).disabled).toBe(false)
  })

  test('MA reset restores the 7, 20, and 100 defaults', async () => {
    const user = userEvent.setup()
    renderDialog('sma', [
      { ...defaultMarketMovingAverageLines[0], period: 5 },
      ...defaultMarketMovingAverageLines.slice(1),
    ])

    await user.click(screen.getByRole('button', { name: '초기화' }))
    const periodInputs = screen.getAllByRole('spinbutton') as HTMLInputElement[]
    expect(periodInputs.slice(0, 3).map((input) => input.value)).toEqual(['7', '20', '100'])
  })

  test('Escape closes the settings dialog', () => {
    const onClose = vi.fn()
    renderDialog('rsi', defaultMarketMovingAverageLines, onClose)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })

  test('MTM and EMV expose separate calculation and average periods', () => {
    renderDialog('momentum')
    expect((screen.getByLabelText('기간') as HTMLInputElement).value).toBe('10')
    expect((screen.getByLabelText('시그널 기간') as HTMLInputElement).value).toBe('10')
    cleanup()

    renderDialog('emv')
    expect((screen.getByLabelText('기간') as HTMLInputElement).value).toBe('14')
    expect((screen.getByLabelText('시그널 기간') as HTMLInputElement).value).toBe('9')
    expect(screen.getByText('EMV 평균')).toBeTruthy()
  })

  test('visual-only style changes preserve stable indicator calculation inputs', () => {
    const initialAppearance = cloneMarketIndicatorAppearanceSettings(defaultMarketIndicatorAppearanceSettings)
    const { result, rerender } = renderHook(
      ({ appearance }) => useMarketIndicatorCalculationInputs(appearance, defaultMarketMovingAverageLines),
      { initialProps: { appearance: initialAppearance } },
    )
    const initialInputs = result.current
    const colorOnlyAppearance = cloneMarketIndicatorAppearanceSettings(initialAppearance)
    colorOnlyAppearance.rsi.rsi1.color = '#112233'

    rerender({ appearance: colorOnlyAppearance })
    expect(result.current).toBe(initialInputs)

    const periodAppearance = cloneMarketIndicatorAppearanceSettings(colorOnlyAppearance)
    periodAppearance.rsi.rsi1.period = 20
    rerender({ appearance: periodAppearance })
    expect(result.current).not.toBe(initialInputs)
  })
})

describe('market listing availability', () => {
  test('unsupported symbols remain selectable and expose their detailed status in the list', () => {
    const listing = marketListing({ status: 'BREAK', tradingSupported: false })

    render(
      <MarketChartControls
        activeSymbolIndex={0}
        assetClass="crypto"
        assetClassOptions={[{ id: 'crypto', label: '가상화폐' }]}
        catalogStatus="success"
        exchange="BINANCE"
        exchangeOptions={[{ assetClasses: ['crypto'], id: 'BINANCE', label: 'Binance' }]}
        filteredSymbolOptions={[listing]}
        instrumentType="perpetual_future"
        instrumentTypeOptions={[{
          assetClass: 'crypto',
          exchange: 'BINANCE',
          id: 'perpetual_future',
          label: '무기한 선물',
          market: 'futures',
          productForm: 'derivative',
        }]}
        isSymbolComboboxOpen
        listingId={listing.id}
        locale="ko"
        onAssetClassChange={vi.fn()}
        onExchangeChange={vi.fn()}
        onInstrumentTypeChange={vi.fn()}
        onListingChange={vi.fn()}
        onProductFormChange={vi.fn()}
        onSymbolBlur={vi.fn()}
        onSymbolFocus={vi.fn()}
        onSymbolInputChange={vi.fn()}
        onSymbolKeyDown={vi.fn()}
        onSymbolToggle={vi.fn()}
        productForm="derivative"
        productFormOptions={['derivative']}
        symbolOptionsCount={1}
        symbolQuery={listing.displayName}
        t={t}
      />,
    )

    const option = screen.getByRole('option', { name: /BTCUSDT/ })
    expect(option.getAttribute('data-trading-supported')).toBe('false')
    expect(option.getAttribute('title')).toBe('거래 중단')
    expect(option.textContent).toBe('BTCUSDT')
  })

  test('selected unsupported symbols mark the price summary as a warning without blocking chart data', () => {
    const listing = marketListing({ status: 'DELISTED', tradingSupported: false })

    render(
      <MarketChartMetrics
        candles={[{
          close: 101,
          high: 102,
          low: 99,
          open: 100,
          time: 1,
          volume: 10,
        }]}
        listing={listing}
        locale="ko"
        t={t}
        timeframe="1h"
      />,
    )

    const summary = screen.getByRole('region', { name: '차트 조회' })
    expect(summary.getAttribute('data-trading-supported')).toBe('false')
    expect(screen.getByText('거래 미지원 · 상장폐지')).toBeTruthy()
    expect(screen.getByText('최근 종가')).toBeTruthy()
  })
})

function renderDialog(
  indicatorId: 'bollinger' | 'emv' | 'momentum' | 'rsi' | 'sma',
  movingAverageLines = defaultMarketMovingAverageLines,
  onClose = vi.fn(),
) {
  return render(
    <MarketIndicatorSettingsDialog
      indicatorAppearanceSettings={cloneMarketIndicatorAppearanceSettings(
        defaultMarketIndicatorAppearanceSettings,
      )}
      indicatorId={indicatorId}
      indicatorSettings={defaultMarketIndicatorSettings}
      movingAverageLines={movingAverageLines}
      onApply={vi.fn()}
      onClose={onClose}
      t={t}
    />,
  )
}

function marketListing(overrides: Partial<MarketListing> = {}): MarketListing {
  return {
    assetClass: 'crypto',
    baseSymbol: 'BTC',
    currency: 'USDT',
    dataProvider: 'binance',
    displayName: 'Bitcoin Perpetual',
    exchange: 'BINANCE',
    id: 'binance-perp-btcusdt',
    instrumentType: 'perpetual_future',
    market: 'futures',
    marketType: 'USD_M_FUTURES',
    productForm: 'derivative',
    quoteSymbol: 'USDT',
    status: 'TRADING',
    supportedTimeframes: ['1h'],
    symbol: 'BTCUSDT',
    tradingSupported: true,
    ...overrides,
  }
}
