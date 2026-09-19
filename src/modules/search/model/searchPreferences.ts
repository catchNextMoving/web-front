export type TimeframeMode = 'ANY_TIMEFRAME' | 'EXACT_TIMEFRAME' | 'SAME_TIME_UNIT'
export type SymbolMode = 'ANY_SYMBOL' | 'SAME_SYMBOL_ONLY'
export type AssetScope = 'ANY_ASSET_CLASS' | 'SAME_ASSET_CLASS'
export type InstrumentTypeScope = 'ANY' | 'SAME_INSTRUMENT_TYPE'
export type ProductFormScope = 'ANY' | 'SAME_PRODUCT_FORM'
export type SearchEngineVersion = string

export type SearchEngineVersionOption = {
  displayName: string
  selectable: boolean
  version: SearchEngineVersion
}

export type SearchEngineVersionCatalog = {
  defaultVersion: SearchEngineVersion
  versions: SearchEngineVersionOption[]
}

export type SearchEngineVersionLoadStatus = 'idle' | 'loading' | 'success' | 'error'

export type SearchEngineVersionControl = {
  catalog: SearchEngineVersionCatalog | null
  onReload: () => void
  onSelect: (version: SearchEngineVersion) => void
  selectedVersion: SearchEngineVersion | null
  status: SearchEngineVersionLoadStatus
}

export type SearchPreferences = {
  assetScope: AssetScope
  instrumentTypeScope: InstrumentTypeScope
  productFormScope: ProductFormScope
  resultLimit: number
  symbolMode: SymbolMode
  timeframeMode: TimeframeMode
}

export const defaultSearchPreferences: SearchPreferences = {
  assetScope: 'SAME_ASSET_CLASS',
  instrumentTypeScope: 'ANY',
  productFormScope: 'ANY',
  resultLimit: 20,
  symbolMode: 'ANY_SYMBOL',
  timeframeMode: 'EXACT_TIMEFRAME',
}

export function createSearchContentJson(
  preferences: SearchPreferences,
  searchEngineVersion?: SearchEngineVersion,
) {
  const {
    assetScope,
    instrumentTypeScope,
    productFormScope,
    resultLimit,
    symbolMode,
    timeframeMode,
  } = preferences

  return {
    resultLimit,
    resultOffset: 0,
    searchPreferences: {
      assetScope,
      instrumentTypeScope,
      productFormScope,
      searchProfile: 'fixed_window',
      ...(searchEngineVersion ? { searchEngineVersion } : {}),
      symbolMode,
      timeframeMode,
    },
  }
}
