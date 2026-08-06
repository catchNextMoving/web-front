import { useMemo, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BusinessFooter } from '../components/BusinessFooter'
import { MarketCandlestickChart } from '../components/MarketCandlestickChart'
import { getInstrumentTypeLabel } from '../features/market/marketLabels'
import {
  createTimeframeGroups,
} from '../features/market/marketTimeframes'
import { useMarketCatalogSelection } from '../features/market/useMarketCatalogSelection'
import { useMarketCandles, type ChartTargetRange } from '../features/market/useMarketCandles'
import type { Locale } from '../i18n/messages'
import type { AuthUser } from '../lib/api/auth'
import {
  type MarketCandle,
  type MarketListing,
  type MarketTimeframe,
} from '../lib/api/marketData'
import type { Translator } from '../types'
import styles from './MarketChartPage.module.css'
import { MarketChartControls } from './MarketChartControls'

type MarketChartPageProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}

const limits = [90, 180, 300]

export function MarketChartPage({
  locale,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onWorkspaceClick,
  t,
  user,
}: MarketChartPageProps) {
  const [searchParams] = useSearchParams()
  const [symbolQuery, setSymbolQuery] = useState<string | null>(null)
  const [isSymbolComboboxOpen, setIsSymbolComboboxOpen] = useState(false)
  const [activeSymbolIndex, setActiveSymbolIndex] = useState(0)
  const [limit, setLimit] = useState(180)
  const [showVolume, setShowVolume] = useState(true)
  const [showMovingAverage, setShowMovingAverage] = useState(true)
  const {
    assetClass,
    assetClassOptions,
    catalogStatus,
    exchange,
    exchangeOptions,
    instrumentType,
    instrumentTypeOptions,
    listingId,
    productForm,
    productFormOptions,
    selectAssetClass,
    selectExchange,
    selectInstrumentType,
    selectListing,
    selectProductForm,
    selectedListing,
    setTimeframe,
    symbolOptions,
    timeframe,
  } = useMarketCatalogSelection({
    requestedListingId: searchParams.get('listingId'),
    requestedTimeframe: searchParams.get('timeframe'),
  })
  const chartTargetRange = useMemo(() => {
    const listingIdParam = searchParams.get('listingId')
    const timeframeParam = searchParams.get('timeframe')
    const startTimeParam = Number(searchParams.get('startTime'))
    const endTimeParam = Number(searchParams.get('endTime'))
    const highlightStartTimeParam = Number(searchParams.get('highlightStartTime'))
    const highlightEndTimeParam = Number(searchParams.get('highlightEndTime'))
    const hasHighlightRange =
      Number.isFinite(highlightStartTimeParam) &&
      Number.isFinite(highlightEndTimeParam) &&
      highlightStartTimeParam < highlightEndTimeParam

    if (
      !listingIdParam ||
      !timeframeParam ||
      !Number.isFinite(startTimeParam) ||
      !Number.isFinite(endTimeParam) ||
      startTimeParam >= endTimeParam
    ) {
      return null
    }

    return {
      endTime: endTimeParam,
      highlightEndTime: hasHighlightRange ? highlightEndTimeParam : undefined,
      highlightStartTime: hasHighlightRange ? highlightStartTimeParam : undefined,
      listingId: listingIdParam,
      startTime: startTimeParam,
      timeframe: timeframeParam as MarketTimeframe,
    } satisfies ChartTargetRange
  }, [searchParams])

  const formatPrice = useMemo(
    () =>
      new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2,
      }),
    [locale],
  )
  const formatVolume = useMemo(
    () => new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { notation: 'compact' }),
    [locale],
  )
  const symbolSearchQuery = symbolQuery ?? ''
  const symbolInputValue = symbolQuery ?? selectedListing?.displayName ?? ''
  const filteredSymbolOptions = useMemo(
    () => filterSymbolOptions(symbolOptions, symbolSearchQuery),
    [symbolOptions, symbolSearchQuery],
  )
  const availableTimeframeGroups = useMemo(
    () => createTimeframeGroups(selectedListing?.supportedTimeframes ?? []),
    [selectedListing],
  )
  const {
    candles,
    handleLoadMoreAfter,
    handleLoadMoreBefore,
    status,
  } = useMarketCandles({
    chartTargetRange,
    limit,
    selectedListing,
    timeframe,
  })
  const metrics = useMemo(() => getMetrics(candles), [candles])

  function handleListingChange(nextListingId: string) {
    selectListing(symbolOptions.find((listing) => listing.id === nextListingId))
    setSymbolQuery(null)
    setActiveSymbolIndex(0)
    setIsSymbolComboboxOpen(false)
  }

  function handleSymbolInputChange(nextQuery: string) {
    setSymbolQuery(nextQuery)
    setIsSymbolComboboxOpen(true)
  }

  function handleSymbolToggle() {
    if (catalogStatus !== 'success') {
      return
    }

    setIsSymbolComboboxOpen((isOpen) => !isOpen)
  }

  function handleSymbolKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (catalogStatus !== 'success') {
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setIsSymbolComboboxOpen(true)
      setActiveSymbolIndex((index) =>
        filteredSymbolOptions.length > 0 ? Math.min(index + 1, filteredSymbolOptions.length - 1) : 0,
      )
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setIsSymbolComboboxOpen(true)
      setActiveSymbolIndex((index) => Math.max(index - 1, 0))
    }

    if (event.key === 'Enter') {
      const nextListing = filteredSymbolOptions[activeSymbolIndex]

      if (nextListing) {
        event.preventDefault()
        selectListing(nextListing)
        setSymbolQuery(null)
        setActiveSymbolIndex(0)
        setIsSymbolComboboxOpen(false)
      }
    }

    if (event.key === 'Escape') {
      setIsSymbolComboboxOpen(false)
      setSymbolQuery(null)
    }
  }

  function handleAssetClassChange(nextAssetClass: string) {
    selectAssetClass(nextAssetClass)
    resetSymbolInput()
  }

  function handleExchangeChange(nextExchange: string) {
    selectExchange(nextExchange)
    resetSymbolInput()
  }

  function handleProductFormChange(nextProductForm: string) {
    selectProductForm(nextProductForm)
    resetSymbolInput()
  }

  function handleInstrumentTypeChange(nextInstrumentType: string) {
    selectInstrumentType(nextInstrumentType)
    resetSymbolInput()
  }

  function resetSymbolInput() {
    setSymbolQuery(null)
    setActiveSymbolIndex(0)
    setIsSymbolComboboxOpen(false)
  }

  return (
    <section className={styles.page}>
      <div className={styles.shell}>
        <AppHeader
          locale={locale}
          onGoogleLogin={onGoogleLogin}
          onLocaleChange={onLocaleChange}
          onLogout={onLogout}
          onWorkspaceClick={onWorkspaceClick}
          t={t}
          user={user}
        />

        <section className={styles.metricStrip} aria-label={t('marketChart.title')}>
          <div className={styles.marketIdentity}>
            <span>{selectedListing?.displayName ?? '-'}</span>
            <strong>{timeframe.toUpperCase()}</strong>
            {selectedListing ? (
              <small>
                {selectedListing.exchange} / {getInstrumentTypeLabel(selectedListing.instrumentType, t)}
              </small>
            ) : null}
          </div>
          <div className={styles.metrics}>
            <Metric label={t('marketChart.lastPrice')} value={formatPrice.format(metrics.lastPrice)} />
            <Metric
              label={t('marketChart.change')}
              tone={metrics.changePercent >= 0 ? 'positive' : 'negative'}
              value={formatPercent(metrics.changePercent)}
            />
            <Metric label={t('marketChart.high')} value={formatPrice.format(metrics.high)} />
            <Metric label={t('marketChart.low')} value={formatPrice.format(metrics.low)} />
            <Metric label={t('marketChart.volume')} value={formatVolume.format(metrics.volume)} />
          </div>
        </section>

        <section className={styles.workspace}>
          <aside className={styles.controls}>
            <div className={styles.heading}>
              <p className="eyebrow">{t('marketChart.badge')}</p>
              <h1>{t('marketChart.title')}</h1>
              <p>{t('marketChart.subtitle')}</p>
            </div>

            {catalogStatus === 'loading' ? (
              <InlineState message={t('marketChart.catalogLoading')} />
            ) : null}
            {catalogStatus === 'error' ? (
              <InlineState
                message={t('marketChart.catalogErrorDescription')}
                title={t('marketChart.catalogErrorTitle')}
              />
            ) : null}
            {catalogStatus === 'empty' ? (
              <InlineState
                message={t('marketChart.catalogEmptyDescription')}
                title={t('marketChart.catalogEmptyTitle')}
              />
            ) : null}

            <MarketChartControls
              activeSymbolIndex={activeSymbolIndex}
              assetClass={assetClass}
              assetClassOptions={assetClassOptions}
              availableTimeframeGroups={availableTimeframeGroups}
              catalogStatus={catalogStatus}
              exchange={exchange}
              exchangeOptions={exchangeOptions}
              filteredSymbolOptions={filteredSymbolOptions}
              instrumentType={instrumentType}
              instrumentTypeOptions={instrumentTypeOptions}
              isSymbolComboboxOpen={isSymbolComboboxOpen}
              limit={limit}
              limits={limits}
              listingId={listingId}
              locale={locale}
              onAssetClassChange={handleAssetClassChange}
              onExchangeChange={handleExchangeChange}
              onInstrumentTypeChange={handleInstrumentTypeChange}
              onProductFormChange={handleProductFormChange}
              onLimitChange={setLimit}
              onListingChange={handleListingChange}
              onSymbolBlur={() => setIsSymbolComboboxOpen(false)}
              onSymbolFocus={() => setIsSymbolComboboxOpen(true)}
              onSymbolInputChange={handleSymbolInputChange}
              onSymbolKeyDown={handleSymbolKeyDown}
              onSymbolToggle={handleSymbolToggle}
              onTimeframeChange={setTimeframe}
              productForm={productForm}
              productFormOptions={productFormOptions}
              symbolOptionsCount={symbolOptions.length}
              symbolQuery={symbolInputValue}
              t={t}
              timeframe={timeframe}
            />
          </aside>

          <section className={styles.chartArea}>
            <div className={styles.chartPanel}>
              {catalogStatus === 'loading' ? <StateMessage message={t('marketChart.catalogLoading')} /> : null}
              {catalogStatus === 'error' ? (
                <StateMessage
                  message={t('marketChart.catalogErrorDescription')}
                  title={t('marketChart.catalogErrorTitle')}
                />
              ) : null}
              {catalogStatus === 'empty' ? (
                <StateMessage
                  message={t('marketChart.catalogEmptyDescription')}
                  title={t('marketChart.catalogEmptyTitle')}
                />
              ) : null}
              {catalogStatus === 'success' && status === 'loading' ? (
                <StateMessage message={t('marketChart.loading')} />
              ) : null}
              {catalogStatus === 'success' && status === 'error' ? (
                <StateMessage
                  message={t('marketChart.errorDescription')}
                  title={t('marketChart.errorTitle')}
                />
              ) : null}
              {catalogStatus === 'success' && status === 'empty' ? (
                <StateMessage
                  message={t('marketChart.emptyDescription')}
                  title={t('marketChart.emptyTitle')}
                />
              ) : null}
              {catalogStatus === 'success' && status === 'success' && selectedListing ? (
                <MarketCandlestickChart
                  candles={candles}
                  highlightLabel={t('marketChart.highlightRange')}
                  highlightRange={chartTargetRange}
                  onLoadMoreAfter={handleLoadMoreAfter}
                  onLoadMoreBefore={handleLoadMoreBefore}
                  resetKey={
                    chartTargetRange
                      ? `${selectedListing.id}:${timeframe}:${chartTargetRange.startTime}:${chartTargetRange.endTime}`
                      : `${selectedListing.id}:${timeframe}:latest:${limit}`
                  }
                  showMovingAverage={showMovingAverage}
                  showVolume={showVolume}
                />
              ) : null}
            </div>

            <div className={styles.indicatorPanel}>
              <div className={styles.indicatorHeader}>
                <strong>{t('marketChart.indicators')}</strong>
              </div>
              <div className={styles.switches}>
                <label>
                  <input
                    checked={showVolume}
                    onChange={(event) => setShowVolume(event.target.checked)}
                    type="checkbox"
                  />
                  {t('marketChart.showVolume')}
                </label>
                <label>
                  <input
                    checked={showMovingAverage}
                    onChange={(event) => setShowMovingAverage(event.target.checked)}
                    type="checkbox"
                  />
                  {t('marketChart.showMovingAverage')}
                </label>
              </div>
            </div>
          </section>
        </section>

        <BusinessFooter />
      </div>
    </section>
  )
}

function Metric({
  label,
  tone,
  value,
}: {
  label: string
  tone?: 'negative' | 'positive'
  value: string
}) {
  return (
    <div className={styles.metric}>
      <span>{label}</span>
      <strong className={tone ? styles[tone] : ''}>{value}</strong>
    </div>
  )
}

function StateMessage({ message, title }: { message: string; title?: string }) {
  return (
    <div className={styles.state}>
      {title ? <strong>{title}</strong> : null}
      <p>{message}</p>
    </div>
  )
}

function InlineState({ message, title }: { message: string; title?: string }) {
  return (
    <div className={styles.inlineState}>
      {title ? <strong>{title}</strong> : null}
      <p>{message}</p>
    </div>
  )
}

function getMetrics(candles: MarketCandle[]) {
  if (candles.length === 0) {
    return {
      changePercent: 0,
      high: 0,
      lastPrice: 0,
      low: 0,
      volume: 0,
    }
  }

  const first = candles[0]
  const last = candles[candles.length - 1]

  return {
    changePercent: ((last.close - first.open) / first.open) * 100,
    high: Math.max(...candles.map((candle) => candle.high)),
    lastPrice: last.close,
    low: Math.min(...candles.map((candle) => candle.low)),
    volume: candles.reduce((sum, candle) => sum + candle.volume, 0),
  }
}

function formatPercent(value: number) {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
}

function filterSymbolOptions(options: MarketListing[], query: string) {
  const trimmedQuery = query.trim()

  if (!trimmedQuery) {
    return options
  }

  const lowercaseQuery = trimmedQuery.toLowerCase()
  const normalizedQuery = normalizeSymbolSearchValue(trimmedQuery)

  return options.filter((listing) => {
    const searchableText = [
      listing.displayName,
      listing.symbol,
      listing.baseSymbol ?? '',
      listing.quoteSymbol ?? '',
      listing.currency ?? '',
      listing.dataProvider,
      listing.market,
      listing.marketType,
      listing.exchange,
      listing.instrumentType,
      listing.productForm,
      listing.id,
    ].join(' ')

    return (
      searchableText.toLowerCase().includes(lowercaseQuery) ||
      normalizeSymbolSearchValue(searchableText).includes(normalizedQuery)
    )
  })
}

function normalizeSymbolSearchValue(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}
