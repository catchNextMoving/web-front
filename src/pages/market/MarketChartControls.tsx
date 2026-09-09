import type { KeyboardEvent } from 'react'
import type { Locale } from '../../i18n/messages'
import type {
  AssetClass,
  MarketCatalogAssetClass,
  MarketCatalogExchange,
  MarketCatalogInstrumentType,
  MarketInstrumentType,
  MarketListing,
  MarketProductForm,
  MarketTimeframe,
} from '../../lib/api/marketData'
import type { Translator } from '../../types'
import {
  getAssetClassLabel,
  getInstrumentTypeLabel,
  getMarketListingStatusLabel,
  getProductFormLabel,
  getTimeframeUnitLabel,
} from '../../features/market/marketLabels'
import {
  formatTimeframeOption,
  type TimeframeGroup,
} from '../../features/market/marketTimeframes'
import styles from './MarketChartPage.module.css'
import { useMobileMarketChart } from '../../features/market/useMobileMarketChart'
import { MarketMobileTimeframeControls } from './MarketMobileTimeframeControls'

type MarketChartControlsProps = {
  activeSymbolIndex: number
  assetClass: AssetClass | ''
  assetClassOptions: MarketCatalogAssetClass[]
  catalogStatus: 'empty' | 'error' | 'loading' | 'success'
  exchange: string
  exchangeOptions: MarketCatalogExchange[]
  filteredSymbolOptions: MarketListing[]
  instrumentType: MarketInstrumentType | ''
  instrumentTypeOptions: MarketCatalogInstrumentType[]
  isSymbolComboboxOpen: boolean
  listingId: string
  locale: Locale
  onAssetClassChange: (assetClass: AssetClass) => void
  onExchangeChange: (exchange: string) => void
  onInstrumentTypeChange: (instrumentType: MarketInstrumentType) => void
  onProductFormChange: (productForm: MarketProductForm) => void
  onListingChange: (listingId: string) => void
  onSymbolBlur: () => void
  onSymbolFocus: () => void
  onSymbolInputChange: (query: string) => void
  onSymbolKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
  onSymbolToggle: () => void
  productForm: MarketProductForm | ''
  productFormOptions: MarketProductForm[]
  symbolOptionsCount: number
  symbolQuery: string
  t: Translator
}

type MarketTimeframeControlsProps = {
  availableTimeframeGroups: TimeframeGroup[]
  onTimeframeChange: (timeframe: MarketTimeframe) => void
  t: Translator
  timeframe: MarketTimeframe
}

export function MarketChartControls({
  activeSymbolIndex,
  assetClass,
  assetClassOptions,
  catalogStatus,
  exchange,
  exchangeOptions,
  filteredSymbolOptions,
  instrumentType,
  instrumentTypeOptions,
  isSymbolComboboxOpen,
  listingId,
  locale,
  onAssetClassChange,
  onExchangeChange,
  onInstrumentTypeChange,
  onProductFormChange,
  onListingChange,
  onSymbolBlur,
  onSymbolFocus,
  onSymbolInputChange,
  onSymbolKeyDown,
  onSymbolToggle,
  productForm,
  productFormOptions,
  symbolOptionsCount,
  symbolQuery,
  t,
}: MarketChartControlsProps) {
  return (
    <div className={styles.form}>
      <label className={styles.field}>
        <span>{t('marketChart.assetClass')}</span>
        <select
          disabled={catalogStatus !== 'success'}
          onChange={(event) => onAssetClassChange(event.target.value as AssetClass)}
          value={assetClass}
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
          disabled={catalogStatus !== 'success'}
          onChange={(event) => onExchangeChange(event.target.value)}
          value={exchange}
        >
          {exchangeOptions.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </label>

      <label className={styles.field}>
        <span>{t('marketChart.productForm')}</span>
        <select
          disabled={catalogStatus !== 'success'}
          onChange={(event) => onProductFormChange(event.target.value)}
          value={productForm}
        >
          {productFormOptions.map((item) => (
            <option key={item} value={item}>
              {getProductFormLabel(item, t)}
            </option>
          ))}
        </select>
      </label>

      <label className={styles.field}>
        <span>{t('marketChart.instrumentType')}</span>
        <select
          disabled={catalogStatus !== 'success'}
          onChange={(event) => onInstrumentTypeChange(event.target.value as MarketInstrumentType)}
          value={instrumentType}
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
          <small className={styles.optionCount}>({formatSymbolCount(symbolOptionsCount, locale)})</small>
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
            onBlur={onSymbolBlur}
            onChange={(event) => onSymbolInputChange(event.target.value)}
            onFocus={onSymbolFocus}
            onKeyDown={onSymbolKeyDown}
            placeholder={catalogStatus === 'success' ? t('marketChart.symbolPlaceholder') : ''}
            role="combobox"
            value={symbolQuery}
          />
          <button
            aria-label={t('marketChart.symbolToggle')}
            className={styles.symbolToggleButton}
            disabled={catalogStatus !== 'success'}
            onClick={onSymbolToggle}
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
                    data-trading-supported={listing.tradingSupported}
                    aria-label={
                      listing.tradingSupported
                        ? listing.symbol
                        : `${listing.symbol}: ${t('marketChart.tradingUnsupported')}, ${getMarketListingStatusLabel(listing.status, t)}`
                    }
                    onMouseDown={(event) => {
                      event.preventDefault()
                      onListingChange(listing.id)
                    }}
                    role="option"
                    title={listing.tradingSupported ? undefined : getMarketListingStatusLabel(listing.status, t)}
                    type="button"
                  >
                    <strong>{listing.symbol}</strong>
                  </button>
                ))
              ) : (
                <p className={styles.emptySymbolOptions}>{t('marketChart.symbolNoResults')}</p>
              )}
            </div>
          ) : null}
        </div>
      </label>

    </div>
  )
}

export function MarketTimeframeControls({
  availableTimeframeGroups,
  onTimeframeChange,
  t,
  timeframe,
}: MarketTimeframeControlsProps) {
  const isMobile = useMobileMarketChart()
  if (isMobile) return <MarketMobileTimeframeControls availableTimeframeGroups={availableTimeframeGroups}
    onTimeframeChange={onTimeframeChange} t={t} timeframe={timeframe} />

  return (
    <div className={styles.timeframeGroup}>
      <span>{t('marketChart.timeframe')}</span>
      {availableTimeframeGroups.map((group) => (
        <div className={styles.timeframeRow} key={group.label}>
          <small>
            {getTimeframeUnitLabel(group.label, t)}
          </small>
          <div>
            {group.items.map((item) => (
              <button
                aria-label={group.label === 'other'
                  ? item
                  : `${formatTimeframeOption(item)}${getTimeframeUnitLabel(group.label, t)}`}
                aria-pressed={timeframe === item}
                className={timeframe === item ? `${styles.segment} ${styles.active}` : styles.segment}
                key={item}
                onClick={() => onTimeframeChange(item)}
                type="button"
              >
                {formatTimeframeOption(item)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function formatSymbolCount(count: number, locale: Locale) {
  if (locale === 'ko') {
    return `${count} 개`
  }

  return String(count)
}
