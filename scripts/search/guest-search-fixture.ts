export const patternSources = [
  ['database', 'DB 원본 데이터 기반'],
  ['database_with_image_tail', 'DB 데이터 + 이미지 보강'],
  ['image_fallback', '이미지 인식 기반'],
] as const

export const dailyInputPattern = {
  symbol: 'MAGMAUSDT', timeframe: '1d', exchange: null, points: [0.2, 0.6, 0.4],
  sourceChart: {
    symbol: 'MAGMAUSDT', interval: '1d', exchange: null, dateRangeIsInferred: true,
    dateRange: { startTime: '2026-05-24T00:00:00Z', endTime: '2026-12-28T00:00:00Z' },
  },
}

export const guestSession = { cookieMaxRequests: 10, ipMaxRequests: 10, windowSeconds: 3600, timeoutSeconds: 120, maxImageBytes: 8388608, maxPixelCount: 16000000 }
export const guestResult = {
  requestId: 'opaque-guest-id', status: 'SUCCEEDED',
  inputPattern: { symbol: 'BTCUSDT', timeframe: '1h', points: [0, 1, 0.5], pointCount: 3 },
  resultSet: { status: 'succeeded', chartPreviewLimit: 1, resultCount: 1, results: [{
    candidateListing: { listingId: 'binance-btc', symbol: 'BTCUSDT', displayName: 'Bitcoin', assetClass: 'crypto', exchange: 'BINANCE' },
    chartTarget: { listingId: 'binance-btc', timeframe: '1h', startTime: 1700000000, endTime: 1700003600 },
    rank: 1, similarityScore: 0.9,
  }] }, errorCode: null, missingFields: [], warnings: [],
}
