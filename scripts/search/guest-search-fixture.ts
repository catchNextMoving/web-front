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
