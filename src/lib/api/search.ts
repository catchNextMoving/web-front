export type SearchStatus = 'idle' | 'loading' | 'error' | 'success'

export type SimilarPatternResult = {
  id: string
  symbol: string
  timeframe: string
  period: string
  similarity: number
  forwardReturn: number
  maxDrawdown: number
  direction: 'up' | 'down' | 'sideways'
  notes: string
}

export type ChartSearchResponse = {
  summary: {
    detectedPattern: string
    imageConfidence: number
    market: string
    comparisonWindow: string
    averageForwardReturn: number
  }
  results: SimilarPatternResult[]
}

export type ChartSearchRequest = {
  image: File
}

export async function searchSimilarChartPatterns({
  image,
}: ChartSearchRequest): Promise<ChartSearchResponse> {
  await new Promise((resolve) => window.setTimeout(resolve, 900))

  if (!image.type.startsWith('image/') || image.size > 8 * 1024 * 1024) {
    throw new Error('Invalid chart image')
  }

  return {
    summary: {
      detectedPattern: 'Ascending consolidation after impulse move',
      imageConfidence: 0.86,
      market: 'Binance USDT perpetuals',
      comparisonWindow: '96 candles',
      averageForwardReturn: 4.7,
    },
    results: [
      {
        id: 'btc-2024-03-04',
        symbol: 'BTCUSDT',
        timeframe: '1h',
        period: '2024.03.04 - 2024.03.08',
        similarity: 0.92,
        forwardReturn: 7.8,
        maxDrawdown: -2.1,
        direction: 'up',
        notes:
          'Breakout followed after volume expansion; pullbacks stayed above the prior range midpoint.',
      },
      {
        id: 'sol-2023-12-18',
        symbol: 'SOLUSDT',
        timeframe: '4h',
        period: '2023.12.18 - 2024.01.02',
        similarity: 0.88,
        forwardReturn: 5.4,
        maxDrawdown: -3.6,
        direction: 'up',
        notes:
          'Momentum continued, but the first retest produced a deeper wick before trend continuation.',
      },
      {
        id: 'eth-2022-08-09',
        symbol: 'ETHUSDT',
        timeframe: '1h',
        period: '2022.08.09 - 2022.08.12',
        similarity: 0.81,
        forwardReturn: -1.9,
        maxDrawdown: -6.8,
        direction: 'down',
        notes:
          'Pattern failed after lower highs formed near resistance; volatility expanded to the downside.',
      },
    ],
  }
}
