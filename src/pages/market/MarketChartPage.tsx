import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AppHeader } from '../../components/AppHeader'
import { BusinessFooter } from '../../components/BusinessFooter'
import { MarketCandlestickChart } from '../../features/market/components/MarketCandlestickChart'
import { MarketIndicatorToolbar } from '../../features/market/components/MarketIndicatorToolbar'
import { MarketChartMetrics } from '../../features/market/components/MarketChartMetrics'
import {
  createTimeframeGroups,
} from '../../features/market/marketTimeframes'
import { useMarketCatalogSelection } from '../../features/market/useMarketCatalogSelection'
import { useMarketCandles, type ChartTargetRange } from '../../features/market/useMarketCandles'
import { useMarketChartPreferences } from '../../features/market/useMarketChartPreferences'
import { useMobileMarketChart } from '../../features/market/useMobileMarketChart'
import { useMarketSymbolCombobox } from '../../features/market/useMarketSymbolCombobox'
import type { Locale } from '../../i18n/messages'
import type { AuthUser } from '../../lib/api/auth'
import {
  type MarketTimeframe,
} from '../../lib/api/marketData'
import type { Translator } from '../../types'
import styles from './MarketChartPage.module.css'
import { MarketChartControls, MarketTimeframeControls } from './MarketChartControls'

type MarketChartPageProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}

const automaticCandleBatchSize = 180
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
  const isMobile = useMobileMarketChart()
  const [isMobileControlsOpen, setIsMobileControlsOpen] = useState(false)
  const {
    activeIndicators,
    indicatorAppearanceSettings,
    indicatorSettings,
    movingAverageLines,
    setActiveIndicators,
    setIndicatorAppearanceSettings,
    setIndicatorSettings,
    setMovingAverageLines,
    warmupCandleCount,
  } = useMarketChartPreferences()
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

  const symbolCombobox = useMarketSymbolCombobox({
    catalogStatus,
    onSelectListing: selectListing,
    selectedListing,
    symbolOptions,
  })
  const availableTimeframeGroups = useMemo(
    () => createTimeframeGroups(selectedListing?.supportedTimeframes ?? []),
    [selectedListing],
  )
  const {
    candles,
    handleLoadMoreAfter,
    handleLoadMoreBefore,
    indicatorCandles,
    loadMoreErrorDirection,
    retryLoadMore,
    status,
  } = useMarketCandles({
    chartTargetRange,
    limit: automaticCandleBatchSize,
    selectedListing,
    timeframe,
    warmupCandleCount,
  })
  const volumeUnit = selectedListing?.baseSymbol
  function handleAssetClassChange(nextAssetClass: string) {
    selectAssetClass(nextAssetClass)
    symbolCombobox.reset()
  }

  function handleExchangeChange(nextExchange: string) {
    selectExchange(nextExchange)
    symbolCombobox.reset()
  }

  function handleProductFormChange(nextProductForm: string) {
    selectProductForm(nextProductForm)
    symbolCombobox.reset()
  }

  function handleInstrumentTypeChange(nextInstrumentType: string) {
    selectInstrumentType(nextInstrumentType)
    symbolCombobox.reset()
  }

  return (
    <section className={styles.page}>
      <div className={styles.shell}>
        <div className={styles.viewportStage}>
          <AppHeader
            locale={locale}
            onGoogleLogin={onGoogleLogin}
            onLocaleChange={onLocaleChange}
            onLogout={onLogout}
            onWorkspaceClick={onWorkspaceClick}
            t={t}
            user={user}
          />

          <section className={styles.workspace}>
            {isMobile ? (
              <details className={`${styles.dataDelayNotice} ${styles.mobileDataDelayNotice}`}>
                <summary>{t('marketChart.dataDelayTitle')}</summary>
                <p>{t('marketChart.dataDelayDescription')}</p>
              </details>
            ) : null}
            <aside className={styles.controls} data-expanded={isMobileControlsOpen}>
              <button className={styles.mobileControlsToggle} type="button" aria-expanded={isMobileControlsOpen}
                aria-controls="market-catalog-controls" onClick={() => setIsMobileControlsOpen((current) => !current)}>
                <span>{t('marketChart.chooseMarket')}</span>
                <strong>{selectedListing?.displayName ?? t('marketChart.title')}</strong>
                <span aria-hidden="true">{isMobileControlsOpen ? '−' : '+'}</span>
              </button>
              <div id="market-catalog-controls" className={styles.catalogControls}>
                <div className={styles.controlsHeader}>
                  <div className={styles.heading}>
                    <p className="eyebrow">{t('marketChart.badge')}</p>
                    <h1>{t('marketChart.title')}</h1>
                  </div>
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
                  activeSymbolIndex={symbolCombobox.activeIndex}
                  assetClass={assetClass}
                  assetClassOptions={assetClassOptions}
                  catalogStatus={catalogStatus}
                  exchange={exchange}
                  exchangeOptions={exchangeOptions}
                  filteredSymbolOptions={symbolCombobox.filteredOptions}
                  instrumentType={instrumentType}
                  instrumentTypeOptions={instrumentTypeOptions}
                  isSymbolComboboxOpen={symbolCombobox.isOpen}
                  listingId={listingId}
                  locale={locale}
                  onAssetClassChange={handleAssetClassChange}
                  onExchangeChange={handleExchangeChange}
                  onInstrumentTypeChange={handleInstrumentTypeChange}
                  onProductFormChange={handleProductFormChange}
                  onListingChange={symbolCombobox.selectListingId}
                  onSymbolBlur={symbolCombobox.handleBlur}
                  onSymbolFocus={symbolCombobox.handleFocus}
                  onSymbolInputChange={symbolCombobox.handleInputChange}
                  onSymbolKeyDown={symbolCombobox.handleKeyDown}
                  onSymbolToggle={symbolCombobox.handleToggle}
                  productForm={productForm}
                  productFormOptions={productFormOptions}
                  symbolOptionsCount={symbolOptions.length}
                  symbolQuery={symbolCombobox.inputValue}
                  t={t}
                />
              </div>
            </aside>

            <section className={styles.chartArea}>
              {!isMobile ? (
                <aside className={styles.dataDelayNotice}>
                  <strong>{t('marketChart.dataDelayTitle')}</strong>
                  <p>{t('marketChart.dataDelayDescription')}</p>
                </aside>
              ) : null}

              <section className={styles.chartModule}>
                <MarketChartMetrics
                  candles={candles}
                  listing={selectedListing}
                  locale={locale}
                  t={t}
                  timeframe={timeframe}
                />

                <div className={styles.chartToolbar}>
                  <MarketTimeframeControls
                    availableTimeframeGroups={availableTimeframeGroups}
                    onTimeframeChange={setTimeframe}
                    t={t}
                    timeframe={timeframe}
                  />

                  <MarketIndicatorToolbar
                    activeIndicators={activeIndicators}
                    indicatorAppearanceSettings={indicatorAppearanceSettings}
                    indicatorSettings={indicatorSettings}
                    movingAverageLines={movingAverageLines}
                    setActiveIndicators={setActiveIndicators}
                    setIndicatorAppearanceSettings={setIndicatorAppearanceSettings}
                    setIndicatorSettings={setIndicatorSettings}
                    setMovingAverageLines={setMovingAverageLines}
                    t={t}
                  />
                </div>

                <div className={styles.chartPanel}>
                  {catalogStatus === 'success' && status === 'success' && loadMoreErrorDirection ? (
                    <div className={styles.loadMoreNotice} role="status">
                      <span>{t('marketChart.loadMoreError')}</span>
                      <button onClick={retryLoadMore} type="button">
                        {t('marketChart.retry')}
                      </button>
                    </div>
                  ) : null}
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
                      indicatorCandles={indicatorCandles}
                      highlightLabel={t('marketChart.highlightRange')}
                      highlightRange={chartTargetRange}
                      locale={locale}
                      onLoadMoreAfter={handleLoadMoreAfter}
                      onLoadMoreBefore={handleLoadMoreBefore}
                      resetKey={
                        chartTargetRange
                          ? `${selectedListing.id}:${timeframe}:${chartTargetRange.startTime}:${chartTargetRange.endTime}`
                          : `${selectedListing.id}:${timeframe}:latest:${automaticCandleBatchSize}`
                      }
                      activeIndicators={activeIndicators}
                      indicatorAppearanceSettings={indicatorAppearanceSettings}
                      indicatorSettings={indicatorSettings}
                      movingAverageLines={movingAverageLines}
                      t={t}
                      volumeUnit={volumeUnit}
                    />
                  ) : null}
                </div>
              </section>
            </section>
          </section>

        </div>
        <BusinessFooter t={t} />
      </div>
    </section>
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
