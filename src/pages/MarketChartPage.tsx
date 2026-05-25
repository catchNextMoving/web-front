import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BusinessFooter } from '../components/BusinessFooter'
import { MarketCandlestickChart } from '../components/MarketCandlestickChart'
import type { Locale } from '../i18n/messages'
import type { AuthUser } from '../lib/api/auth'
import {
  fetchMarketCatalog,
  fetchMarketCandles,
  timeframeStepSeconds,
  type AssetClass,
  type MarketCandle,
  type MarketCatalog,
  type MarketInstrumentType,
  type MarketListing,
  type MarketTimeframe,
} from '../lib/api/marketData'
import type { Translator } from '../types'
import styles from './MarketChartPage.module.css'

type MarketChartPageProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}

type ChartStatus = 'empty' | 'error' | 'loading' | 'success'
type CatalogStatus = 'empty' | 'error' | 'loading' | 'success'
type LoadDirection = 'after' | 'before'
type LoadedCandleRange = {
  endTime: number
  startTime: number
}

const timeframeGroups: Array<{ items: MarketTimeframe[]; label: string }> = [
  { label: 'm', items: ['5m', '15m', '30m'] },
  { label: 'h', items: ['1h', '2h', '4h', '6h', '8h', '12h'] },
  { label: 'd', items: ['1d', '3d'] },
  { label: 'w', items: ['1w'] },
]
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
  const [catalog, setCatalog] = useState<MarketCatalog | null>(null)
  const [catalogStatus, setCatalogStatus] = useState<CatalogStatus>('loading')
  const [assetClass, setAssetClass] = useState<AssetClass | ''>('')
  const [exchange, setExchange] = useState('')
  const [instrumentType, setInstrumentType] = useState<MarketInstrumentType | ''>('')
  const [listingId, setListingId] = useState('')
  const [symbolQuery, setSymbolQuery] = useState('')
  const [isSymbolComboboxOpen, setIsSymbolComboboxOpen] = useState(false)
  const [activeSymbolIndex, setActiveSymbolIndex] = useState(0)
  const [timeframe, setTimeframe] = useState<MarketTimeframe>('1d')
  const [limit, setLimit] = useState(180)
  const [showVolume, setShowVolume] = useState(true)
  const [showMovingAverage, setShowMovingAverage] = useState(true)
  const [status, setStatus] = useState<ChartStatus>('loading')
  const [candles, setCandles] = useState<MarketCandle[]>([])
  const loadedRangeRef = useRef<LoadedCandleRange | null>(null)
  const requestedRangeKeysRef = useRef<Set<string>>(new Set())
  const isLoadingMoreBeforeRef = useRef(false)
  const isLoadingMoreAfterRef = useRef(false)
  const hasMoreBeforeRef = useRef(true)
  const hasMoreAfterRef = useRef(true)
  const activeSeriesKeyRef = useRef('')
  const chartTargetRange = useMemo(() => {
    const listingIdParam = searchParams.get('listingId')
    const timeframeParam = searchParams.get('timeframe')
    const startTimeParam = Number(searchParams.get('startTime'))
    const endTimeParam = Number(searchParams.get('endTime'))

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
      listingId: listingIdParam,
      startTime: startTimeParam,
      timeframe: timeframeParam as MarketTimeframe,
    }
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
  const metrics = useMemo(() => getMetrics(candles), [candles])
  const assetClassOptions = useMemo(
    () => catalog?.assetClasses ?? [],
    [catalog],
  )
  const exchangeOptions = useMemo(
    () => catalog?.exchanges.filter((item) => item.assetClasses.includes(assetClass as AssetClass)) ?? [],
    [assetClass, catalog],
  )
  const instrumentTypeOptions = useMemo(
    () =>
      catalog?.instrumentTypes.filter(
        (item) => item.assetClass === assetClass && item.exchange === exchange,
      ) ?? [],
    [assetClass, catalog, exchange],
  )
  const symbolOptions = useMemo(
    () =>
      catalog?.symbols.filter(
        (listing) =>
          listing.assetClass === assetClass &&
          listing.exchange === exchange &&
          listing.instrumentType === instrumentType,
      ) ?? [],
    [assetClass, catalog, exchange, instrumentType],
  )
  const selectedListing = useMemo(
    () => symbolOptions.find((listing) => listing.id === listingId) ?? symbolOptions[0] ?? null,
    [listingId, symbolOptions],
  )
  const symbolSearchQuery = symbolQuery === selectedListing?.displayName ? '' : symbolQuery
  const filteredSymbolOptions = useMemo(
    () => filterSymbolOptions(symbolOptions, symbolSearchQuery),
    [symbolOptions, symbolSearchQuery],
  )
  const availableTimeframeGroups = useMemo(
    () => {
      const supportedTimeframes = selectedListing?.supportedTimeframes ?? []

      return timeframeGroups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => supportedTimeframes.includes(item)),
        }))
        .filter((group) => group.items.length > 0)
    },
    [selectedListing],
  )

  useEffect(() => {
    let isMounted = true

    fetchMarketCatalog()
      .then((nextCatalog) => {
        if (!isMounted) {
          return
        }

        const requestedListingId = searchParams.get('listingId')
        const requestedSymbol = searchParams.get('symbol')
        const firstListing =
          nextCatalog.symbols.find((listing) => listing.id === requestedListingId) ??
          nextCatalog.symbols.find((listing) => listing.symbol === requestedSymbol) ??
          nextCatalog.symbols[0]
        setCatalog(nextCatalog)

        if (firstListing) {
          setCatalogStatus('success')
          setAssetClass(firstListing.assetClass)
          setExchange(firstListing.exchange)
          setInstrumentType(firstListing.instrumentType)
          setListingId(firstListing.id)
          setSymbolQuery(firstListing.displayName)
          const requestedTimeframe = searchParams.get('timeframe') as MarketTimeframe | null
          setTimeframe(
            requestedTimeframe && firstListing.supportedTimeframes.includes(requestedTimeframe)
              ? requestedTimeframe
              : getDefaultTimeframe(firstListing),
          )
          setStatus('loading')
        } else {
          setCatalogStatus('empty')
          setCandles([])
          setSymbolQuery('')
          setStatus('empty')
        }
      })
      .catch(() => {
        if (!isMounted) {
          return
        }

        setCatalog(null)
        setCatalogStatus('error')
        setAssetClass('')
        setExchange('')
        setInstrumentType('')
        setListingId('')
        setSymbolQuery('')
        setCandles([])
        setTimeframe('1d')
        setStatus('error')
      })

    return () => {
      isMounted = false
    }
  }, [searchParams])

  useEffect(() => {
    let isMounted = true

    if (!selectedListing) {
      return
    }

    const isChartTargetActive =
      chartTargetRange &&
      chartTargetRange.listingId === selectedListing.id &&
      chartTargetRange.timeframe === timeframe
    const { endTime, startTime } = isChartTargetActive
      ? chartTargetRange
      : getCandleRange(timeframe, limit)
    activeSeriesKeyRef.current = `${selectedListing.id}:${timeframe}`
    loadedRangeRef.current = null
    requestedRangeKeysRef.current.clear()
    isLoadingMoreBeforeRef.current = false
    isLoadingMoreAfterRef.current = false
    hasMoreBeforeRef.current = true
    hasMoreAfterRef.current = true

    fetchMarketCandles({
      endTime,
      listingId: selectedListing.id,
      startTime,
      timeframe,
    })
      .then((response) => {
        if (!isMounted) {
          return
        }

        const nextCandles = sortCandles(response.candles)
        loadedRangeRef.current = getLoadedCandleRange(nextCandles)
        setCandles(nextCandles)
        setStatus(nextCandles.length > 0 ? 'success' : 'empty')
      })
      .catch(() => {
        if (!isMounted) {
          return
        }

        setCandles([])
        setStatus('error')
      })

    return () => {
      isMounted = false
    }
  }, [chartTargetRange, limit, selectedListing, timeframe])

  const loadMoreCandles = useCallback(
    (direction: LoadDirection) => {
      if (!selectedListing || status !== 'success') {
        return
      }

      const loadedRange = loadedRangeRef.current

      if (!loadedRange) {
        return
      }

      if (direction === 'before') {
        if (isLoadingMoreBeforeRef.current || !hasMoreBeforeRef.current) {
          return
        }
        isLoadingMoreBeforeRef.current = true
      } else {
        if (isLoadingMoreAfterRef.current || !hasMoreAfterRef.current) {
          return
        }
        isLoadingMoreAfterRef.current = true
      }

      const stepSeconds = timeframeStepSeconds[timeframe]
      const startTime =
        direction === 'before'
          ? loadedRange.startTime - stepSeconds * limit
          : loadedRange.endTime + stepSeconds
      const endTime =
        direction === 'before'
          ? loadedRange.startTime - stepSeconds
          : loadedRange.endTime + stepSeconds * limit
      const seriesKey = `${selectedListing.id}:${timeframe}`
      const requestKey = `${selectedListing.id}:${timeframe}:${startTime}:${endTime}`

      if (requestedRangeKeysRef.current.has(requestKey)) {
        if (direction === 'before') {
          isLoadingMoreBeforeRef.current = false
        } else {
          isLoadingMoreAfterRef.current = false
        }
        return
      }

      requestedRangeKeysRef.current.add(requestKey)

      fetchMarketCandles({
        endTime,
        listingId: selectedListing.id,
        startTime,
        timeframe,
      })
        .then((response) => {
          if (activeSeriesKeyRef.current !== seriesKey) {
            return
          }

          const nextCandles = sortCandles(response.candles)

          if (nextCandles.length === 0) {
            if (direction === 'before') {
              hasMoreBeforeRef.current = false
            } else {
              hasMoreAfterRef.current = false
            }
            return
          }

          setCandles((currentCandles) => {
            const mergedCandles = mergeCandles(currentCandles, nextCandles)
            loadedRangeRef.current = getLoadedCandleRange(mergedCandles)
            return mergedCandles
          })
        })
        .catch(() => {
          requestedRangeKeysRef.current.delete(requestKey)
        })
        .finally(() => {
          if (direction === 'before') {
            isLoadingMoreBeforeRef.current = false
          } else {
            isLoadingMoreAfterRef.current = false
          }
        })
    },
    [limit, selectedListing, status, timeframe],
  )

  const handleLoadMoreBefore = useCallback(() => {
    loadMoreCandles('before')
  }, [loadMoreCandles])

  const handleLoadMoreAfter = useCallback(() => {
    loadMoreCandles('after')
  }, [loadMoreCandles])

  function selectListing(nextListing: MarketListing | undefined) {
    if (!nextListing) {
      setCandles([])
      setSymbolQuery('')
      setActiveSymbolIndex(0)
      setStatus('empty')
      return
    }

    setAssetClass(nextListing.assetClass)
    setExchange(nextListing.exchange)
    setInstrumentType(nextListing.instrumentType)
    setListingId(nextListing.id)
    setSymbolQuery(nextListing.displayName)
    setActiveSymbolIndex(0)
    setTimeframe((current) =>
      nextListing.supportedTimeframes.includes(current) ? current : getDefaultTimeframe(nextListing),
    )
    setStatus('loading')
  }

  function handleAssetClassChange(nextAssetClass: AssetClass) {
    if (!catalog) {
      return
    }

    selectListing(
      catalog.symbols.find((listing) => listing.assetClass === nextAssetClass) ?? catalog.symbols[0],
    )
  }

  function handleExchangeChange(nextExchange: string) {
    if (!catalog) {
      return
    }

    selectListing(
      catalog.symbols.find(
        (listing) => listing.assetClass === assetClass && listing.exchange === nextExchange,
      ) ?? catalog.symbols[0],
    )
  }

  function handleInstrumentTypeChange(nextInstrumentType: MarketInstrumentType) {
    if (!catalog) {
      return
    }

    selectListing(
      catalog.symbols.find(
        (listing) =>
          listing.assetClass === assetClass &&
          listing.exchange === exchange &&
          listing.instrumentType === nextInstrumentType,
      ) ?? catalog.symbols[0],
    )
  }

  function handleListingChange(nextListingId: string) {
    selectListing(
      symbolOptions.find((listing) => listing.id === nextListingId) ??
        symbolOptions[0],
    )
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
        setIsSymbolComboboxOpen(false)
      }
    }

    if (event.key === 'Escape') {
      setIsSymbolComboboxOpen(false)
      setSymbolQuery(selectedListing?.displayName ?? '')
    }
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

            <div className={styles.form}>
              <label className={styles.field}>
                <span>{t('marketChart.assetClass')}</span>
                <select
                  onChange={(event) => handleAssetClassChange(event.target.value as AssetClass)}
                  value={assetClass}
                  disabled={catalogStatus !== 'success'}
                >
                  {assetClassOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {getAssetClassLabel(item.id, t)}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.field}>
                <span>{t('marketChart.exchange')}</span>
                <select
                  onChange={(event) => handleExchangeChange(event.target.value)}
                  value={exchange}
                  disabled={catalogStatus !== 'success'}
                >
                  {exchangeOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.field}>
                <span>{t('marketChart.instrumentType')}</span>
                <select
                  onChange={(event) => handleInstrumentTypeChange(event.target.value as MarketInstrumentType)}
                  value={instrumentType}
                  disabled={catalogStatus !== 'success'}
                >
                  {instrumentTypeOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {getInstrumentTypeLabel(item.id, t)}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.field}>
                <span>
                  {t('marketChart.symbol')}
                  <small className={styles.optionCount}>({formatSymbolCount(symbolOptions.length, locale)})</small>
                </span>
                <div className={styles.symbolCombobox}>
                  <input
                    aria-activedescendant={
                      isSymbolComboboxOpen && filteredSymbolOptions[activeSymbolIndex]
                        ? `market-symbol-${filteredSymbolOptions[activeSymbolIndex].id}`
                        : undefined
                    }
                    aria-autocomplete="list"
                    aria-controls="market-symbol-options"
                    aria-expanded={isSymbolComboboxOpen}
                    disabled={catalogStatus !== 'success'}
                    onBlur={() => setIsSymbolComboboxOpen(false)}
                    onChange={(event) => handleSymbolInputChange(event.target.value)}
                    onFocus={() => setIsSymbolComboboxOpen(true)}
                    onKeyDown={handleSymbolKeyDown}
                    placeholder={catalogStatus === 'success' ? t('marketChart.symbolPlaceholder') : ''}
                    role="combobox"
                    value={symbolQuery}
                  />
                  <button
                    aria-label={t('marketChart.symbolToggle')}
                    className={styles.symbolToggleButton}
                    disabled={catalogStatus !== 'success'}
                    onClick={handleSymbolToggle}
                    onMouseDown={(event) => event.preventDefault()}
                    type="button"
                  />
                  {isSymbolComboboxOpen && catalogStatus === 'success' ? (
                    <div className={styles.symbolOptions} id="market-symbol-options" role="listbox">
                      {filteredSymbolOptions.length > 0 ? (
                        filteredSymbolOptions.map((listing, index) => (
                          <button
                            aria-selected={listing.id === listingId}
                            className={
                              index === activeSymbolIndex
                                ? `${styles.symbolOption} ${styles.activeSymbolOption}`
                                : styles.symbolOption
                            }
                            id={`market-symbol-${listing.id}`}
                            key={listing.id}
                            onMouseDown={(event) => {
                              event.preventDefault()
                              handleListingChange(listing.id)
                            }}
                            role="option"
                            type="button"
                          >
                            <strong>{listing.displayName}</strong>
                            <span>{listing.symbol}</span>
                          </button>
                        ))
                      ) : (
                        <p className={styles.emptySymbolOptions}>{t('marketChart.symbolNoResults')}</p>
                      )}
                    </div>
                  ) : null}
                </div>
              </label>

              <div className={styles.timeframeGroup}>
                <span>{t('marketChart.timeframe')}</span>
              {availableTimeframeGroups.map((group) => (
                  <div className={styles.timeframeRow} key={group.label}>
                    <small>{group.label}</small>
                    <div>
                      {group.items.map((item) => (
                        <button
                          className={timeframe === item ? `${styles.segment} ${styles.active}` : styles.segment}
                          key={item}
                          onClick={() => {
                            setStatus('loading')
                            setTimeframe(item)
                          }}
                          type="button"
                        >
                          {item.replace(group.label, '')}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <ControlGroup label={t('marketChart.range')}>
                {limits.map((item) => (
                  <button
                    className={limit === item ? `${styles.segment} ${styles.active}` : styles.segment}
                    key={item}
                    onClick={() => {
                      setStatus('loading')
                      setLimit(item)
                    }}
                    disabled={catalogStatus !== 'success'}
                    type="button"
                  >
                    {item}
                  </button>
                ))}
              </ControlGroup>

            </div>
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
              {catalogStatus === 'success' && status === 'success' ? (
                <MarketCandlestickChart
                  candles={candles}
                  onLoadMoreAfter={handleLoadMoreAfter}
                  onLoadMoreBefore={handleLoadMoreBefore}
                  resetKey={`${selectedListing.id}:${timeframe}:${limit}`}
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

function ControlGroup({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className={styles.controlGroup}>
      <span>{label}</span>
      <div>{children}</div>
    </div>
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
      listing.baseSymbol,
      listing.quoteSymbol ?? '',
      listing.market,
      listing.exchange,
      listing.instrumentType,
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

function formatSymbolCount(count: number, locale: Locale) {
  if (locale === 'ko') {
    return `${count} 개`
  }

  return String(count)
}

function getCandleRange(timeframe: MarketTimeframe, limit: number) {
  const endTime = Math.floor(Date.now() / 1000)
  const startTime = endTime - timeframeStepSeconds[timeframe] * limit

  return {
    endTime,
    startTime,
  }
}

function getLoadedCandleRange(candles: MarketCandle[]): LoadedCandleRange | null {
  if (candles.length === 0) {
    return null
  }

  return {
    endTime: candles[candles.length - 1].time,
    startTime: candles[0].time,
  }
}

function mergeCandles(currentCandles: MarketCandle[], nextCandles: MarketCandle[]) {
  const candlesByTime = new Map<number, MarketCandle>()

  currentCandles.forEach((candle) => {
    candlesByTime.set(candle.time, candle)
  })
  nextCandles.forEach((candle) => {
    candlesByTime.set(candle.time, candle)
  })

  return sortCandles(Array.from(candlesByTime.values()))
}

function sortCandles(candles: MarketCandle[]) {
  return [...candles].sort((a, b) => a.time - b.time)
}

function getDefaultTimeframe(listing: MarketListing) {
  if (listing.supportedTimeframes.includes('1d')) {
    return '1d'
  }

  return listing.supportedTimeframes[0] ?? '1d'
}

function getAssetClassLabel(assetClass: AssetClass, t: Translator) {
  if (assetClass === 'crypto') {
    return t('marketChart.assetClassCrypto')
  }

  if (assetClass === 'equity') {
    return t('marketChart.assetClassEquity')
  }

  if (assetClass === 'etf') {
    return t('marketChart.assetClassEtf')
  }

  if (assetClass === 'forex') {
    return t('marketChart.assetClassForex')
  }

  return t('marketChart.assetClassIndex')
}

function getInstrumentTypeLabel(instrumentType: MarketInstrumentType, t: Translator) {
  if (instrumentType === 'spot') {
    return t('marketChart.instrumentTypeSpot')
  }

  if (instrumentType === 'perpetual') {
    return t('marketChart.instrumentTypePerpetual')
  }

  if (instrumentType === 'coinm_perpetual') {
    return t('marketChart.instrumentTypeCoinmPerpetual')
  }

  return t('marketChart.instrumentTypeCommonStock')
}
