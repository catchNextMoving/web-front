import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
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
import type { Page, Translator } from '../types'
import styles from './MarketChartPage.module.css'

type MarketChartPageProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onNavigate: (page: Page) => void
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
  onNavigate,
  t,
  user,
}: MarketChartPageProps) {
  const [catalog, setCatalog] = useState<MarketCatalog | null>(null)
  const [catalogStatus, setCatalogStatus] = useState<CatalogStatus>('loading')
  const [assetClass, setAssetClass] = useState<AssetClass | ''>('')
  const [exchange, setExchange] = useState('')
  const [instrumentType, setInstrumentType] = useState<MarketInstrumentType | ''>('')
  const [listingId, setListingId] = useState('')
  const [timeframe, setTimeframe] = useState<MarketTimeframe>('1d')
  const [limit, setLimit] = useState(180)
  const [reloadKey, setReloadKey] = useState(0)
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

        const firstListing = nextCatalog.symbols[0]
        setCatalog(nextCatalog)

        if (firstListing) {
          setCatalogStatus('success')
          setAssetClass(firstListing.assetClass)
          setExchange(firstListing.exchange)
          setInstrumentType(firstListing.instrumentType)
          setListingId(firstListing.id)
          setTimeframe(getDefaultTimeframe(firstListing))
          setStatus('loading')
        } else {
          setCatalogStatus('empty')
          setCandles([])
          setStatus('empty')
        }
      })
      .catch(() => {
        if (!isMounted) {
          return
        }

        setCatalog(null)
        setCatalogStatus('error')
        setStatus('error')
      })

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    let isMounted = true

    if (!selectedListing) {
      return
    }

    const { endTime, startTime } = getCandleRange(timeframe, limit)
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
  }, [limit, reloadKey, selectedListing, timeframe])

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

  function handleReload() {
    setStatus('loading')
    setReloadKey((key) => key + 1)
  }

  function selectListing(nextListing: MarketListing | undefined) {
    if (!nextListing) {
      setCandles([])
      setStatus('empty')
      return
    }

    setAssetClass(nextListing.assetClass)
    setExchange(nextListing.exchange)
    setInstrumentType(nextListing.instrumentType)
    setListingId(nextListing.id)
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
  }

  return (
    <section className={styles.page}>
      <div className={styles.shell}>
        <AppHeader
          locale={locale}
          onGoogleLogin={onGoogleLogin}
          onLocaleChange={onLocaleChange}
          onLogout={onLogout}
          onNavigate={onNavigate}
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
                <span>{t('marketChart.symbol')}</span>
                <select
                  onChange={(event) => handleListingChange(event.target.value)}
                  value={listingId}
                  disabled={catalogStatus !== 'success'}
                >
                  {symbolOptions.map((listing) => (
                    <option key={listing.id} value={listing.id}>
                      {listing.displayName}
                    </option>
                  ))}
                </select>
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
                    type="button"
                  >
                    {item}
                  </button>
                ))}
              </ControlGroup>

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

              <button
                className={styles.primaryButton}
                disabled={catalogStatus !== 'success' || !selectedListing}
                onClick={handleReload}
                type="button"
              >
                {t('marketChart.load')}
              </button>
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
                  resetKey={`${selectedListing.id}:${timeframe}:${limit}:${reloadKey}`}
                  showMovingAverage={showMovingAverage}
                  showVolume={showVolume}
                />
              ) : null}
            </div>
          </section>
        </section>

        <BusinessFooter onNavigate={onNavigate} />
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
