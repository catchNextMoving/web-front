import { useEffect, useMemo, useState } from 'react'
import {
  fetchMarketCandles,
  type MarketCandle,
  type MarketTimeframe,
} from '../../lib/api/marketData'

type MarketCandlePreviewInput = {
  endTime: number
  listingId: string
  startTime: number
  timeframe: string
}

type PreviewStatus = 'empty' | 'error' | 'loading' | 'success'

type PreviewCandleState = {
  candles: MarketCandle[]
  requestKey: string
  status: PreviewStatus
}

export function useMarketCandlePreview({
  endTime,
  listingId,
  startTime,
  timeframe,
}: MarketCandlePreviewInput) {
  const requestKey = useMemo(
    () => [listingId, timeframe, startTime, endTime].join(':'),
    [endTime, listingId, startTime, timeframe],
  )
  const [state, setState] = useState<PreviewCandleState>({
    candles: [],
    requestKey: '',
    status: 'loading',
  })

  useEffect(() => {
    let isMounted = true
    const abortController = new AbortController()

    fetchMarketCandles({
      endTime,
      listingId,
      startTime,
      timeframe: timeframe as MarketTimeframe,
    }, {
      signal: abortController.signal,
    })
      .then((response) => {
        if (isMounted) {
          setState({
            candles: response.candles,
            requestKey,
            status: response.candles.length > 0 ? 'success' : 'empty',
          })
        }
      })
      .catch(() => {
        if (isMounted) {
          setState({
            candles: [],
            requestKey,
            status: 'error',
          })
        }
      })

    return () => {
      isMounted = false
      abortController.abort()
    }
  }, [endTime, listingId, requestKey, startTime, timeframe])

  if (state.requestKey !== requestKey) {
    return { candles: [], status: 'loading' as const }
  }

  return { candles: state.candles, status: state.status }
}
