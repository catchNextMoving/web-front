import type { LocalizedMessages } from './schema'

export type MarketChartMessageKey =
  | 'marketChart.title'
  | 'marketChart.subtitle'
  | 'marketChart.badge'
  | 'marketChart.assetClass'
  | 'marketChart.assetClassCrypto'
  | 'marketChart.assetClassEquity'
  | 'marketChart.assetClassCommodity'
  | 'marketChart.assetClassForex'
  | 'marketChart.assetClassIndex'
  | 'marketChart.exchange'
  | 'marketChart.instrumentType'
  | 'marketChart.instrumentTypeSpotPair'
  | 'marketChart.instrumentTypePerpetualFuture'
  | 'marketChart.instrumentTypeFuturesContract'
  | 'marketChart.instrumentTypeCommonStock'
  | 'marketChart.instrumentTypeEtf'
  | 'marketChart.productForm'
  | 'marketChart.productFormCash'
  | 'marketChart.productFormDerivative'
  | 'marketChart.productFormUnknown'
  | 'marketChart.symbol'
  | 'marketChart.symbolPlaceholder'
  | 'marketChart.symbolNoResults'
  | 'marketChart.symbolToggle'
  | 'marketChart.timeframe'
  | 'marketChart.range'
  | 'marketChart.indicators'
  | 'marketChart.showVolume'
  | 'marketChart.showMovingAverage'
  | 'marketChart.catalogLoading'
  | 'marketChart.catalogErrorTitle'
  | 'marketChart.catalogErrorDescription'
  | 'marketChart.catalogEmptyTitle'
  | 'marketChart.catalogEmptyDescription'
  | 'marketChart.loading'
  | 'marketChart.emptyTitle'
  | 'marketChart.emptyDescription'
  | 'marketChart.errorTitle'
  | 'marketChart.errorDescription'
  | 'marketChart.lastPrice'
  | 'marketChart.change'
  | 'marketChart.high'
  | 'marketChart.low'
  | 'marketChart.volume'
  | 'marketChart.highlightRange'

export const marketChartMessages: LocalizedMessages<MarketChartMessageKey> = {
  ko: {
    'marketChart.title': '실시간 차트 조회',
    'marketChart.subtitle': '백엔드 시장 데이터 API로 실제 캔들 차트를 조회합니다.',
    'marketChart.badge': 'Market Data Preview',
    'marketChart.assetClass': '자산군',
    'marketChart.assetClassCrypto': '가상화폐',
    'marketChart.assetClassEquity': '주식',
    'marketChart.assetClassCommodity': '원자재',
    'marketChart.assetClassForex': '외환',
    'marketChart.assetClassIndex': '지수',
    'marketChart.exchange': '거래소',
    'marketChart.instrumentType': '상품 유형',
    'marketChart.instrumentTypeSpotPair': '현물 페어',
    'marketChart.instrumentTypePerpetualFuture': '무기한 선물',
    'marketChart.instrumentTypeFuturesContract': '선물 계약',
    'marketChart.instrumentTypeCommonStock': '보통주',
    'marketChart.instrumentTypeEtf': 'ETF',
    'marketChart.productForm': '상품 형태',
    'marketChart.productFormCash': '현물',
    'marketChart.productFormDerivative': '파생상품',
    'marketChart.productFormUnknown': '미분류',
    'marketChart.symbol': '심볼',
    'marketChart.symbolPlaceholder': 'BTCUSDT',
    'marketChart.symbolNoResults': '일치하는 심볼이 없습니다.',
    'marketChart.symbolToggle': '심볼 목록 열기',
    'marketChart.timeframe': '타임프레임',
    'marketChart.range': '조회 개수',
    'marketChart.indicators': '지표',
    'marketChart.showVolume': '거래량',
    'marketChart.showMovingAverage': '20 이동평균',
    'marketChart.catalogLoading': '지원하는 시장 목록을 불러오는 중입니다.',
    'marketChart.catalogErrorTitle': '시장 목록을 불러오지 못했습니다',
    'marketChart.catalogErrorDescription': '잠시 후 다시 시도해 주세요.',
    'marketChart.catalogEmptyTitle': '지원하는 시장이 없습니다',
    'marketChart.catalogEmptyDescription': '백엔드 market catalog에 표시 가능한 심볼이 없습니다.',
    'marketChart.loading': '차트 데이터를 불러오는 중입니다.',
    'marketChart.emptyTitle': '데이터가 없습니다',
    'marketChart.emptyDescription': '심볼과 조건을 확인한 뒤 다시 조회해 주세요.',
    'marketChart.errorTitle': '차트를 불러오지 못했습니다',
    'marketChart.errorDescription': '잠시 후 다시 시도하거나 조회 조건을 바꿔 주세요.',
    'marketChart.lastPrice': '현재가',
    'marketChart.change': '변화율',
    'marketChart.high': '고가',
    'marketChart.low': '저가',
    'marketChart.volume': '거래량',
    'marketChart.highlightRange': '검색된 구간',
  },
  en: {
    'marketChart.title': 'Market chart viewer',
    'marketChart.subtitle': 'Load real candle charts from the backend market data API.',
    'marketChart.badge': 'Market Data Preview',
    'marketChart.assetClass': 'Asset class',
    'marketChart.assetClassCrypto': 'Crypto',
    'marketChart.assetClassEquity': 'Stocks',
    'marketChart.assetClassCommodity': 'Commodity',
    'marketChart.assetClassForex': 'Forex',
    'marketChart.assetClassIndex': 'Index',
    'marketChart.exchange': 'Exchange',
    'marketChart.instrumentType': 'Instrument type',
    'marketChart.instrumentTypeSpotPair': 'Spot pair',
    'marketChart.instrumentTypePerpetualFuture': 'Perpetual future',
    'marketChart.instrumentTypeFuturesContract': 'Futures contract',
    'marketChart.instrumentTypeCommonStock': 'Common stock',
    'marketChart.instrumentTypeEtf': 'ETF',
    'marketChart.productForm': 'Product form',
    'marketChart.productFormCash': 'Cash',
    'marketChart.productFormDerivative': 'Derivative',
    'marketChart.productFormUnknown': 'Unknown',
    'marketChart.symbol': 'Symbol',
    'marketChart.symbolPlaceholder': 'BTCUSDT',
    'marketChart.symbolNoResults': 'No matching symbols.',
    'marketChart.symbolToggle': 'Open symbol list',
    'marketChart.timeframe': 'Timeframe',
    'marketChart.range': 'Bars',
    'marketChart.indicators': 'Indicators',
    'marketChart.showVolume': 'Volume',
    'marketChart.showMovingAverage': '20 moving average',
    'marketChart.catalogLoading': 'Loading supported markets.',
    'marketChart.catalogErrorTitle': 'Could not load supported markets',
    'marketChart.catalogErrorDescription': 'Try again in a moment.',
    'marketChart.catalogEmptyTitle': 'No supported markets',
    'marketChart.catalogEmptyDescription': 'The backend market catalog did not return any displayable symbols.',
    'marketChart.loading': 'Loading chart data.',
    'marketChart.emptyTitle': 'No candle data to display',
    'marketChart.emptyDescription': 'Check the symbol and filters, then try again.',
    'marketChart.errorTitle': 'Could not load the chart',
    'marketChart.errorDescription': 'Try again in a moment or change the query.',
    'marketChart.lastPrice': 'Last price',
    'marketChart.change': 'Change',
    'marketChart.high': 'High',
    'marketChart.low': 'Low',
    'marketChart.volume': 'Volume',
    'marketChart.highlightRange': 'Matched range',
  },
}
