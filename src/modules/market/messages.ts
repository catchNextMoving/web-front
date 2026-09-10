import type { LocalizedMessages } from '../../shared/i18n/schema'

export type MarketChartMessageKey =
  | 'marketChart.chooseMarket'
  | 'marketChart.allTimeframes'
  | 'marketChart.moreTimeframes'
  | 'marketChart.title'
  | 'marketChart.badge'
  | 'marketChart.dataDelayTitle'
  | 'marketChart.dataDelayDescription'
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
  | 'marketChart.tradingSupported'
  | 'marketChart.tradingUnsupported'
  | 'marketChart.listingStatus.TRADING'
  | 'marketChart.listingStatus.BREAK'
  | 'marketChart.listingStatus.HALT'
  | 'marketChart.listingStatus.DELISTED'
  | 'marketChart.listingStatus.UNKNOWN'
  | 'marketChart.timeframe'
  | 'marketChart.timeframeUnit.second'
  | 'marketChart.timeframeUnit.minute'
  | 'marketChart.timeframeUnit.hour'
  | 'marketChart.timeframeUnit.day'
  | 'marketChart.timeframeUnit.week'
  | 'marketChart.timeframeUnit.month'
  | 'marketChart.timeframeUnit.year'
  | 'marketChart.timeframeUnit.other'
  | 'marketChart.indicators'
  | 'marketChart.addIndicator'
  | 'marketChart.indicatorPickerTitle'
  | 'marketChart.indicatorPickerDescription'
  | 'marketChart.closeIndicatorPicker'
  | 'marketChart.indicatorSettings'
  | 'marketChart.closeIndicatorSettings'
  | 'marketChart.indicatorSettingsDescription'
  | 'marketChart.movingAverageLines'
  | 'marketChart.movingAverageHelp'
  | 'marketChart.indicatorLine'
  | 'marketChart.indicatorEnabled'
  | 'marketChart.indicatorDisabled'
  | 'marketChart.lineWidth'
  | 'marketChart.lineColor'
  | 'marketChart.settingsReset'
  | 'marketChart.settingsCancel'
  | 'marketChart.settingsApply'
  | 'marketChart.movingAverageRequired'
  | 'marketChart.indicatorParameters'
  | 'marketChart.settingsDirectInputHelp'
  | 'marketChart.indicatorSeries'
  | 'marketChart.indicatorSeriesHelp'
  | 'marketChart.seriesValue'
  | 'marketChart.macdPeriodError'
  | 'marketChart.indicatorSettingsError'
  | 'marketChart.parameter.period'
  | 'marketChart.parameter.fastPeriod'
  | 'marketChart.parameter.slowPeriod'
  | 'marketChart.parameter.signalPeriod'
  | 'marketChart.parameter.stochasticPeriod'
  | 'marketChart.parameter.smoothK'
  | 'marketChart.parameter.smoothD'
  | 'marketChart.parameter.step'
  | 'marketChart.parameter.maximum'
  | 'marketChart.parameter.multiplier'
  | 'marketChart.series.background'
  | 'marketChart.series.upper'
  | 'marketChart.series.middle'
  | 'marketChart.series.lower'
  | 'marketChart.series.atr'
  | 'marketChart.series.cci'
  | 'marketChart.series.plusDi'
  | 'marketChart.series.minusDi'
  | 'marketChart.series.adx'
  | 'marketChart.series.ema1'
  | 'marketChart.series.ema2'
  | 'marketChart.series.ema3'
  | 'marketChart.series.ema4'
  | 'marketChart.series.ema5'
  | 'marketChart.series.emv'
  | 'marketChart.series.emvSignal'
  | 'marketChart.series.k'
  | 'marketChart.series.d'
  | 'marketChart.series.j'
  | 'marketChart.series.dif'
  | 'marketChart.series.dea'
  | 'marketChart.series.macdPositive'
  | 'marketChart.series.macdNegative'
  | 'marketChart.series.mfi1'
  | 'marketChart.series.mfi2'
  | 'marketChart.series.mfi3'
  | 'marketChart.series.momentum'
  | 'marketChart.series.momentumSignal'
  | 'marketChart.series.obv'
  | 'marketChart.series.ma'
  | 'marketChart.series.ema'
  | 'marketChart.series.rsi1'
  | 'marketChart.series.rsi2'
  | 'marketChart.series.rsi3'
  | 'marketChart.series.upperGuide'
  | 'marketChart.series.lowerGuide'
  | 'marketChart.series.sar'
  | 'marketChart.series.stochK'
  | 'marketChart.series.stochD'
  | 'marketChart.series.upTrend'
  | 'marketChart.series.downTrend'
  | 'marketChart.series.volumeUp'
  | 'marketChart.series.volumeDown'
  | 'marketChart.series.vwap'
  | 'marketChart.series.williamsR'
  | 'marketChart.indicatorCompatibilityNote'
  | 'marketChart.indicatorCategory.trend'
  | 'marketChart.indicatorCategory.momentum'
  | 'marketChart.indicatorCategory.volatility'
  | 'marketChart.indicatorCategory.volume'
  | 'marketChart.indicator.sma'
  | 'marketChart.indicator.ema'
  | 'marketChart.indicator.macd'
  | 'marketChart.indicator.dmi'
  | 'marketChart.indicator.sar'
  | 'marketChart.indicator.supertrend'
  | 'marketChart.indicator.rsi'
  | 'marketChart.indicator.kdj'
  | 'marketChart.indicator.stochRsi'
  | 'marketChart.indicator.williamsR'
  | 'marketChart.indicator.cci'
  | 'marketChart.indicator.momentum'
  | 'marketChart.indicator.bollinger'
  | 'marketChart.indicator.atr'
  | 'marketChart.indicator.volume'
  | 'marketChart.indicator.vwap'
  | 'marketChart.indicator.obv'
  | 'marketChart.indicator.mfi'
  | 'marketChart.indicator.emv'
  | 'marketChart.showVolume'
  | 'marketChart.showMovingAverage'
  | 'marketChart.showBollingerBands'
  | 'marketChart.showRsi'
  | 'marketChart.showMacd'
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
  | 'marketChart.loadMoreError'
  | 'marketChart.retry'
  | 'marketChart.latestClose'
  | 'marketChart.rangeHigh'
  | 'marketChart.rangeLow'
  | 'marketChart.rangeTotalVolume'
  | 'marketChart.candleDetails'
  | 'marketChart.open'
  | 'marketChart.close'
  | 'marketChart.candleChange'
  | 'marketChart.high'
  | 'marketChart.low'
  | 'marketChart.volume'
  | 'marketChart.highlightRange'

export const marketChartMessages: LocalizedMessages<MarketChartMessageKey> = {
  ko: {
    'marketChart.chooseMarket': '종목·시장 선택',
    'marketChart.allTimeframes': '전체 타임프레임',
    'marketChart.moreTimeframes': '더보기',
    'marketChart.title': '차트 조회',
    'marketChart.badge': 'Market Data Preview',
    'marketChart.dataDelayTitle': '데이터 제공 시점 안내',
    'marketChart.dataDelayDescription': 'Catch Next Trading은 실시간 데이터를 조회하지 않습니다. 평균적으로 현재 시점보다 하루 정도 이전까지의 데이터를 제공합니다.',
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
    'marketChart.tradingSupported': '거래지원',
    'marketChart.tradingUnsupported': '거래 미지원',
    'marketChart.listingStatus.TRADING': '거래 중',
    'marketChart.listingStatus.BREAK': '거래 중단',
    'marketChart.listingStatus.HALT': '거래 정지',
    'marketChart.listingStatus.DELISTED': '상장폐지',
    'marketChart.listingStatus.UNKNOWN': '상태 미확인',
    'marketChart.timeframe': '타임프레임',
    'marketChart.timeframeUnit.second': '초',
    'marketChart.timeframeUnit.minute': '분',
    'marketChart.timeframeUnit.hour': '시',
    'marketChart.timeframeUnit.day': '일',
    'marketChart.timeframeUnit.week': '주',
    'marketChart.timeframeUnit.month': '월',
    'marketChart.timeframeUnit.year': '년',
    'marketChart.timeframeUnit.other': '기타',
    'marketChart.indicators': '지표',
    'marketChart.addIndicator': '지표 추가',
    'marketChart.indicatorPickerTitle': '차트 지표',
    'marketChart.indicatorPickerDescription': '선택한 보조지표는 각각 독립적으로 표시됩니다.',
    'marketChart.closeIndicatorPicker': '지표 선택 닫기',
    'marketChart.indicatorSettings': '지표 설정',
    'marketChart.closeIndicatorSettings': '지표 설정 닫기',
    'marketChart.indicatorSettingsDescription': '차트에 적용할 계산 기준을 설정합니다.',
    'marketChart.movingAverageLines': '이동평균선',
    'marketChart.movingAverageHelp': '최대 5개 · 기간 1~200',
    'marketChart.indicatorLine': '라인',
    'marketChart.indicatorEnabled': '사용',
    'marketChart.indicatorDisabled': '미사용',
    'marketChart.lineWidth': '굵기',
    'marketChart.lineColor': '색상',
    'marketChart.settingsReset': '초기화',
    'marketChart.settingsCancel': '취소',
    'marketChart.settingsApply': '적용',
    'marketChart.movingAverageRequired': '이동평균선을 한 개 이상 활성화해 주세요.',
    'marketChart.indicatorParameters': '계산값',
    'marketChart.settingsDirectInputHelp': '계산값을 직접 입력합니다.',
    'marketChart.indicatorSeries': '표시선',
    'marketChart.indicatorSeriesHelp': '사용 여부·굵기·색상을 설정합니다.',
    'marketChart.seriesValue': '값',
    'marketChart.macdPeriodError': '빠른 기간은 느린 기간보다 작아야 합니다.',
    'marketChart.indicatorSettingsError': '입력값의 범위와 형식을 확인해 주세요.',
    'marketChart.parameter.period': '기간',
    'marketChart.parameter.fastPeriod': '빠른 기간',
    'marketChart.parameter.slowPeriod': '느린 기간',
    'marketChart.parameter.signalPeriod': '시그널 기간',
    'marketChart.parameter.stochasticPeriod': '스토캐스틱 기간',
    'marketChart.parameter.smoothK': 'K 평활',
    'marketChart.parameter.smoothD': 'D 평활',
    'marketChart.parameter.step': '가속 증가값',
    'marketChart.parameter.maximum': '최대 가속값',
    'marketChart.parameter.multiplier': '배수',
    'marketChart.series.background': '배경',
    'marketChart.series.upper': '상단선',
    'marketChart.series.middle': '기준선',
    'marketChart.series.lower': '하단선',
    'marketChart.series.atr': 'ATR',
    'marketChart.series.cci': 'CCI',
    'marketChart.series.plusDi': '+DI',
    'marketChart.series.minusDi': '-DI',
    'marketChart.series.adx': 'ADX',
    'marketChart.series.ema1': 'EMA1',
    'marketChart.series.ema2': 'EMA2',
    'marketChart.series.ema3': 'EMA3',
    'marketChart.series.ema4': 'EMA4',
    'marketChart.series.ema5': 'EMA5',
    'marketChart.series.emv': 'EMV',
    'marketChart.series.emvSignal': 'EMV 평균',
    'marketChart.series.k': 'K',
    'marketChart.series.d': 'D',
    'marketChart.series.j': 'J',
    'marketChart.series.dif': 'DIF',
    'marketChart.series.dea': 'DEA',
    'marketChart.series.macdPositive': 'MACD 상승',
    'marketChart.series.macdNegative': 'MACD 하락',
    'marketChart.series.mfi1': 'MFI1',
    'marketChart.series.mfi2': 'MFI2',
    'marketChart.series.mfi3': 'MFI3',
    'marketChart.series.momentum': 'MTM',
    'marketChart.series.momentumSignal': 'MTM 평균',
    'marketChart.series.obv': 'OBV',
    'marketChart.series.ma': 'MA',
    'marketChart.series.ema': 'EMA',
    'marketChart.series.rsi1': 'RSI1',
    'marketChart.series.rsi2': 'RSI2',
    'marketChart.series.rsi3': 'RSI3',
    'marketChart.series.upperGuide': '상단 기준선',
    'marketChart.series.lowerGuide': '하단 기준선',
    'marketChart.series.sar': 'SAR',
    'marketChart.series.stochK': 'K%',
    'marketChart.series.stochD': 'D%',
    'marketChart.series.upTrend': '상승 추세',
    'marketChart.series.downTrend': '하락 추세',
    'marketChart.series.volumeUp': '상승 거래량',
    'marketChart.series.volumeDown': '하락 거래량',
    'marketChart.series.vwap': 'VWAP',
    'marketChart.series.williamsR': 'WR',
    'marketChart.indicatorCompatibilityNote': '같은 계열 지표도 동시에 선택할 수 있습니다. 유사 지표를 여러 개 사용할 때에는 신호가 중복 해석될 수 있습니다.',
    'marketChart.indicatorCategory.trend': '추세',
    'marketChart.indicatorCategory.momentum': '모멘텀',
    'marketChart.indicatorCategory.volatility': '변동성',
    'marketChart.indicatorCategory.volume': '거래량 · 평균 가격',
    'marketChart.indicator.sma': 'MA',
    'marketChart.indicator.ema': 'EMA',
    'marketChart.indicator.macd': 'MACD',
    'marketChart.indicator.dmi': 'DMI',
    'marketChart.indicator.sar': 'SAR',
    'marketChart.indicator.supertrend': 'Supertrend',
    'marketChart.indicator.rsi': 'RSI',
    'marketChart.indicator.kdj': 'KDJ',
    'marketChart.indicator.stochRsi': 'StochRSI',
    'marketChart.indicator.williamsR': 'WR',
    'marketChart.indicator.cci': 'CCI',
    'marketChart.indicator.momentum': 'MTM',
    'marketChart.indicator.bollinger': 'BOLL',
    'marketChart.indicator.atr': 'ATR',
    'marketChart.indicator.volume': 'VOL',
    'marketChart.indicator.vwap': 'VWAP',
    'marketChart.indicator.obv': 'OBV',
    'marketChart.indicator.mfi': 'MFI',
    'marketChart.indicator.emv': 'EMV',
    'marketChart.showVolume': '거래량',
    'marketChart.showMovingAverage': '20 이동평균',
    'marketChart.showBollingerBands': '볼린저 밴드 (20, 2)',
    'marketChart.showRsi': 'RSI (14)',
    'marketChart.showMacd': 'MACD (12, 26, 9)',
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
    'marketChart.loadMoreError': '추가 차트 데이터를 불러오지 못했습니다.',
    'marketChart.retry': '다시 시도',
    'marketChart.latestClose': '최근 종가',
    'marketChart.rangeHigh': '조회 구간 최고가',
    'marketChart.rangeLow': '조회 구간 최저가',
    'marketChart.rangeTotalVolume': '조회 구간 총 거래량',
    'marketChart.candleDetails': '봉 정보',
    'marketChart.open': '시가',
    'marketChart.close': '종가',
    'marketChart.candleChange': '등락률',
    'marketChart.high': '고가',
    'marketChart.low': '저가',
    'marketChart.volume': '거래량',
    'marketChart.highlightRange': '검색된 구간',
  },
  en: {
    'marketChart.chooseMarket': 'Symbol & market',
    'marketChart.allTimeframes': 'All timeframes',
    'marketChart.moreTimeframes': 'More',
    'marketChart.title': 'Market chart viewer',
    'marketChart.badge': 'Market Data Preview',
    'marketChart.dataDelayTitle': 'Data availability notice',
    'marketChart.dataDelayDescription': 'Catch Next Trading does not provide real-time data. On average, available market data is current through approximately the previous day.',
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
    'marketChart.tradingSupported': 'Supported',
    'marketChart.tradingUnsupported': 'Unsupported',
    'marketChart.listingStatus.TRADING': 'Trading',
    'marketChart.listingStatus.BREAK': 'Break',
    'marketChart.listingStatus.HALT': 'Halted',
    'marketChart.listingStatus.DELISTED': 'Delisted',
    'marketChart.listingStatus.UNKNOWN': 'Status unknown',
    'marketChart.timeframe': 'Timeframe',
    'marketChart.timeframeUnit.second': 's',
    'marketChart.timeframeUnit.minute': 'm',
    'marketChart.timeframeUnit.hour': 'h',
    'marketChart.timeframeUnit.day': 'd',
    'marketChart.timeframeUnit.week': 'w',
    'marketChart.timeframeUnit.month': 'M',
    'marketChart.timeframeUnit.year': 'y',
    'marketChart.timeframeUnit.other': 'Other',
    'marketChart.indicators': 'Indicators',
    'marketChart.addIndicator': 'Add indicator',
    'marketChart.indicatorPickerTitle': 'Chart indicators',
    'marketChart.indicatorPickerDescription': 'Selected indicators are rendered independently.',
    'marketChart.closeIndicatorPicker': 'Close indicator picker',
    'marketChart.indicatorSettings': 'Indicator settings',
    'marketChart.closeIndicatorSettings': 'Close indicator settings',
    'marketChart.indicatorSettingsDescription': 'Configure the calculation inputs applied to the chart.',
    'marketChart.movingAverageLines': 'Moving average lines',
    'marketChart.movingAverageHelp': 'Up to 5 lines · period 1–200',
    'marketChart.indicatorLine': 'Line',
    'marketChart.indicatorEnabled': 'Enabled',
    'marketChart.indicatorDisabled': 'Disabled',
    'marketChart.lineWidth': 'Width',
    'marketChart.lineColor': 'Color',
    'marketChart.settingsReset': 'Reset',
    'marketChart.settingsCancel': 'Cancel',
    'marketChart.settingsApply': 'Apply',
    'marketChart.movingAverageRequired': 'Enable at least one moving average line.',
    'marketChart.indicatorParameters': 'Calculation',
    'marketChart.settingsDirectInputHelp': 'Enter calculation values directly.',
    'marketChart.indicatorSeries': 'Plots',
    'marketChart.indicatorSeriesHelp': 'Configure visibility, width, and color.',
    'marketChart.seriesValue': 'Value',
    'marketChart.macdPeriodError': 'The fast length must be shorter than the slow length.',
    'marketChart.indicatorSettingsError': 'Check the value range and format.',
    'marketChart.parameter.period': 'Period',
    'marketChart.parameter.fastPeriod': 'Fast period',
    'marketChart.parameter.slowPeriod': 'Slow period',
    'marketChart.parameter.signalPeriod': 'Signal period',
    'marketChart.parameter.stochasticPeriod': 'Stochastic period',
    'marketChart.parameter.smoothK': 'K smoothing',
    'marketChart.parameter.smoothD': 'D smoothing',
    'marketChart.parameter.step': 'Acceleration step',
    'marketChart.parameter.maximum': 'Maximum acceleration',
    'marketChart.parameter.multiplier': 'Multiplier',
    'marketChart.series.background': 'Background',
    'marketChart.series.upper': 'Upper',
    'marketChart.series.middle': 'Basis',
    'marketChart.series.lower': 'Lower',
    'marketChart.series.atr': 'ATR',
    'marketChart.series.cci': 'CCI',
    'marketChart.series.plusDi': '+DI',
    'marketChart.series.minusDi': '-DI',
    'marketChart.series.adx': 'ADX',
    'marketChart.series.ema1': 'EMA1',
    'marketChart.series.ema2': 'EMA2',
    'marketChart.series.ema3': 'EMA3',
    'marketChart.series.ema4': 'EMA4',
    'marketChart.series.ema5': 'EMA5',
    'marketChart.series.emv': 'EMV',
    'marketChart.series.emvSignal': 'EMV average',
    'marketChart.series.k': 'K',
    'marketChart.series.d': 'D',
    'marketChart.series.j': 'J',
    'marketChart.series.dif': 'DIF',
    'marketChart.series.dea': 'DEA',
    'marketChart.series.macdPositive': 'MACD positive',
    'marketChart.series.macdNegative': 'MACD negative',
    'marketChart.series.mfi1': 'MFI1',
    'marketChart.series.mfi2': 'MFI2',
    'marketChart.series.mfi3': 'MFI3',
    'marketChart.series.momentum': 'MTM',
    'marketChart.series.momentumSignal': 'MTM average',
    'marketChart.series.obv': 'OBV',
    'marketChart.series.ma': 'MA',
    'marketChart.series.ema': 'EMA',
    'marketChart.series.rsi1': 'RSI1',
    'marketChart.series.rsi2': 'RSI2',
    'marketChart.series.rsi3': 'RSI3',
    'marketChart.series.upperGuide': 'Upper guide',
    'marketChart.series.lowerGuide': 'Lower guide',
    'marketChart.series.sar': 'SAR',
    'marketChart.series.stochK': 'K%',
    'marketChart.series.stochD': 'D%',
    'marketChart.series.upTrend': 'Up trend',
    'marketChart.series.downTrend': 'Down trend',
    'marketChart.series.volumeUp': 'Up volume',
    'marketChart.series.volumeDown': 'Down volume',
    'marketChart.series.vwap': 'VWAP',
    'marketChart.series.williamsR': 'WR',
    'marketChart.indicatorCompatibilityNote': 'Indicators from the same family may be selected together. Similar signals can lead to redundant interpretation.',
    'marketChart.indicatorCategory.trend': 'Trend',
    'marketChart.indicatorCategory.momentum': 'Momentum',
    'marketChart.indicatorCategory.volatility': 'Volatility',
    'marketChart.indicatorCategory.volume': 'Volume · average price',
    'marketChart.indicator.sma': 'MA',
    'marketChart.indicator.ema': 'EMA',
    'marketChart.indicator.macd': 'MACD',
    'marketChart.indicator.dmi': 'DMI',
    'marketChart.indicator.sar': 'SAR',
    'marketChart.indicator.supertrend': 'Supertrend',
    'marketChart.indicator.rsi': 'RSI',
    'marketChart.indicator.kdj': 'KDJ',
    'marketChart.indicator.stochRsi': 'StochRSI',
    'marketChart.indicator.williamsR': 'WR',
    'marketChart.indicator.cci': 'CCI',
    'marketChart.indicator.momentum': 'MTM',
    'marketChart.indicator.bollinger': 'BOLL',
    'marketChart.indicator.atr': 'ATR',
    'marketChart.indicator.volume': 'VOL',
    'marketChart.indicator.vwap': 'VWAP',
    'marketChart.indicator.obv': 'OBV',
    'marketChart.indicator.mfi': 'MFI',
    'marketChart.indicator.emv': 'EMV',
    'marketChart.showVolume': 'Volume',
    'marketChart.showMovingAverage': '20 moving average',
    'marketChart.showBollingerBands': 'Bollinger Bands (20, 2)',
    'marketChart.showRsi': 'RSI (14)',
    'marketChart.showMacd': 'MACD (12, 26, 9)',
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
    'marketChart.loadMoreError': 'Could not load additional chart data.',
    'marketChart.retry': 'Retry',
    'marketChart.latestClose': 'Latest close',
    'marketChart.rangeHigh': 'Range high',
    'marketChart.rangeLow': 'Range low',
    'marketChart.rangeTotalVolume': 'Total range volume',
    'marketChart.candleDetails': 'Candle details',
    'marketChart.open': 'Open',
    'marketChart.close': 'Close',
    'marketChart.candleChange': 'Change',
    'marketChart.high': 'High',
    'marketChart.low': 'Low',
    'marketChart.volume': 'Volume',
    'marketChart.highlightRange': 'Matched range',
  },
}
