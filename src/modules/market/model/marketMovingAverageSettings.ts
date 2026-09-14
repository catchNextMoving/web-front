export type MarketMovingAverageLineWidth = 1 | 2 | 3 | 4

export type MarketMovingAverageLine = {
  color: string
  enabled: boolean
  lineWidth: MarketMovingAverageLineWidth
  period: number
}

export const maximumMovingAverageLineCount = 5

export const defaultMarketMovingAverageLines: MarketMovingAverageLine[] = [
  { color: '#f4b860', enabled: true, lineWidth: 1, period: 7 },
  { color: '#60a5fa', enabled: true, lineWidth: 1, period: 20 },
  { color: '#f472b6', enabled: true, lineWidth: 1, period: 100 },
  { color: '#34d399', enabled: false, lineWidth: 1, period: 50 },
  { color: '#a78bfa', enabled: false, lineWidth: 1, period: 200 },
]
