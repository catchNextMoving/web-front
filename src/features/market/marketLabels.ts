import type { MarketInstrumentType, AssetClass } from '../../lib/api/marketData'
import type { Translator } from '../../types'

export function getAssetClassLabel(assetClass: AssetClass, t: Translator) {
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

export function getInstrumentTypeLabel(instrumentType: MarketInstrumentType, t: Translator) {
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
