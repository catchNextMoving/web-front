import type { MarketListingStatus } from '../api/marketData'
import type { Translator } from '../../../shared/types'

export function getTimeframeUnitLabel(unit: string, t: Translator) {
  const messageKey = {
    s: 'marketChart.timeframeUnit.second',
    m: 'marketChart.timeframeUnit.minute',
    h: 'marketChart.timeframeUnit.hour',
    d: 'marketChart.timeframeUnit.day',
    w: 'marketChart.timeframeUnit.week',
    M: 'marketChart.timeframeUnit.month',
    y: 'marketChart.timeframeUnit.year',
    other: 'marketChart.timeframeUnit.other',
  } as const

  return Object.hasOwn(messageKey, unit)
    ? t(messageKey[unit as keyof typeof messageKey])
    : unit
}

export function getAssetClassLabel(assetClass: string, t: Translator) {
  const messageKey = {
    commodity: 'marketChart.assetClassCommodity',
    crypto: 'marketChart.assetClassCrypto',
    equity: 'marketChart.assetClassEquity',
    forex: 'marketChart.assetClassForex',
    index: 'marketChart.assetClassIndex',
  } as const

  return Object.hasOwn(messageKey, assetClass)
    ? t(messageKey[assetClass as keyof typeof messageKey])
    : assetClass
}

export function getInstrumentTypeLabel(instrumentType: string, t: Translator) {
  const messageKey = {
    common_stock: 'marketChart.instrumentTypeCommonStock',
    etf: 'marketChart.instrumentTypeEtf',
    futures_contract: 'marketChart.instrumentTypeFuturesContract',
    perpetual_future: 'marketChart.instrumentTypePerpetualFuture',
    spot_pair: 'marketChart.instrumentTypeSpotPair',
  } as const

  return Object.hasOwn(messageKey, instrumentType)
    ? t(messageKey[instrumentType as keyof typeof messageKey])
    : instrumentType
}

export function getProductFormLabel(productForm: string, t: Translator) {
  const messageKey = {
    cash: 'marketChart.productFormCash',
    derivative: 'marketChart.productFormDerivative',
    unknown: 'marketChart.productFormUnknown',
  } as const

  return Object.hasOwn(messageKey, productForm)
    ? t(messageKey[productForm as keyof typeof messageKey])
    : productForm
}

export function getMarketListingStatusLabel(status: MarketListingStatus, t: Translator) {
  return t(`marketChart.listingStatus.${status}`)
}
