export type MarketIndicatorCategory = 'trend' | 'momentum' | 'volatility' | 'volume'
export type MarketIndicatorPlacement = 'overlay' | 'pane'
export type MarketIndicatorId =
  | 'sma' | 'ema' | 'macd' | 'dmi' | 'sar' | 'supertrend'
  | 'rsi' | 'kdj' | 'stochRsi' | 'williamsR' | 'cci' | 'momentum'
  | 'bollinger' | 'atr'
  | 'volume' | 'vwap' | 'obv' | 'mfi' | 'emv'

export type MarketIndicatorDefinition = {
  category: MarketIndicatorCategory
  color: string
  defaultActive?: boolean
  defaultOrder?: number
  id: MarketIndicatorId
  labelKey: `marketChart.indicator.${MarketIndicatorId}`
  placement: MarketIndicatorPlacement
  quickOrder?: number
}

export const marketIndicatorCategories: MarketIndicatorCategory[] = ['trend', 'momentum', 'volatility', 'volume']

export const marketIndicatorDefinitions: MarketIndicatorDefinition[] = [
  { category: 'trend', color: '#f4b860', defaultActive: true, defaultOrder: 1, id: 'sma', labelKey: 'marketChart.indicator.sma', placement: 'overlay', quickOrder: 0 },
  { category: 'trend', color: '#f97316', id: 'ema', labelKey: 'marketChart.indicator.ema', placement: 'overlay' },
  { category: 'trend', color: '#38bdf8', id: 'macd', labelKey: 'marketChart.indicator.macd', placement: 'pane' },
  { category: 'trend', color: '#22d3ee', id: 'dmi', labelKey: 'marketChart.indicator.dmi', placement: 'pane' },
  { category: 'trend', color: '#e879f9', id: 'sar', labelKey: 'marketChart.indicator.sar', placement: 'overlay' },
  { category: 'trend', color: '#34d399', id: 'supertrend', labelKey: 'marketChart.indicator.supertrend', placement: 'overlay' },
  { category: 'momentum', color: '#a78bfa', id: 'rsi', labelKey: 'marketChart.indicator.rsi', placement: 'pane', quickOrder: 2 },
  { category: 'momentum', color: '#fb7185', id: 'kdj', labelKey: 'marketChart.indicator.kdj', placement: 'pane' },
  { category: 'momentum', color: '#c084fc', id: 'stochRsi', labelKey: 'marketChart.indicator.stochRsi', placement: 'pane' },
  { category: 'momentum', color: '#f472b6', id: 'williamsR', labelKey: 'marketChart.indicator.williamsR', placement: 'pane' },
  { category: 'momentum', color: '#fbbf24', id: 'cci', labelKey: 'marketChart.indicator.cci', placement: 'pane' },
  { category: 'momentum', color: '#60a5fa', id: 'momentum', labelKey: 'marketChart.indicator.momentum', placement: 'pane' },
  { category: 'volatility', color: '#60a5fa', id: 'bollinger', labelKey: 'marketChart.indicator.bollinger', placement: 'overlay', quickOrder: 1 },
  { category: 'volatility', color: '#2dd4bf', id: 'atr', labelKey: 'marketChart.indicator.atr', placement: 'pane' },
  { category: 'volume', color: '#16c79a', defaultActive: true, defaultOrder: 0, id: 'volume', labelKey: 'marketChart.indicator.volume', placement: 'pane', quickOrder: 3 },
  { category: 'volume', color: '#facc15', id: 'vwap', labelKey: 'marketChart.indicator.vwap', placement: 'overlay' },
  { category: 'volume', color: '#14b8a6', id: 'obv', labelKey: 'marketChart.indicator.obv', placement: 'pane' },
  { category: 'volume', color: '#818cf8', id: 'mfi', labelKey: 'marketChart.indicator.mfi', placement: 'pane' },
  { category: 'volume', color: '#f59e0b', id: 'emv', labelKey: 'marketChart.indicator.emv', placement: 'pane' },
]
