import assert from 'node:assert/strict'
import test from 'node:test'
import {
  chartTargetPath,
} from '../../src/modules/search/model/chartSearchPresentation.ts'
import { readInputPattern } from '../../src/modules/search/model/chartInputPattern.ts'
import { readResultSet } from '../../src/modules/search/model/chartSearchResponse.ts'
import {
  createSearchContentJson,
  defaultSearchPreferences,
} from '../../src/modules/search/model/searchPreferences.ts'
import { getInitialMarketListing } from '../../src/modules/market/model/marketCatalogSelection.ts'
import { parseMarketCatalog } from '../../src/modules/market/api/marketData.ts'

test('default search preferences require an exact timeframe and the same asset class', () => {
  assert.deepEqual(createSearchContentJson(defaultSearchPreferences), {
    resultLimit: 20,
    resultOffset: 0,
    searchPreferences: {
      assetScope: 'SAME_ASSET_CLASS',
      instrumentTypeScope: 'ANY',
      productFormScope: 'ANY',
      searchProfile: 'fixed_window',
      symbolMode: 'ANY_SYMBOL',
      timeframeMode: 'EXACT_TIMEFRAME',
    },
  })
})

test('same cash or derivative selection maps to productFormScope only', () => {
  const contentJson = createSearchContentJson({
    ...defaultSearchPreferences,
    productFormScope: 'SAME_PRODUCT_FORM',
  })

  assert.equal(contentJson.searchPreferences.productFormScope, 'SAME_PRODUCT_FORM')
  assert.equal(contentJson.searchPreferences.instrumentTypeScope, 'ANY')
})

test('only an explicitly selected admin engine version is serialized', () => {
  const regularUserContent = createSearchContentJson(defaultSearchPreferences)
  const adminContent = createSearchContentJson(defaultSearchPreferences, 'v2')

  assert.equal('searchEngineVersion' in regularUserContent.searchPreferences, false)
  assert.equal(adminContent.searchPreferences.searchEngineVersion, 'v2')
})

test('external stock sourceChart parses with nullable query metadata', () => {
  const pattern = readInputPattern({
    inputPattern: {
      assetClass: 'equity',
      instrumentType: null,
      productForm: null,
      symbol: null,
      timeframe: null,
      points: [{ x: 0, y: 0.2 }, { x: 1, y: 0.4 }],
      sourceChart: {
        sourceType: 'image',
        assetClass: 'equity',
        instrumentName: '온코닉테라퓨틱스',
        symbol: null,
        exchange: 'KRX',
        interval: '1d',
        dateRange: {
          start_time: '2025-08-07T00:00:00Z',
          end_time: '2026-08-06T00:00:00Z',
        },
        instrumentType: 'common_stock',
        productForm: 'cash',
        chartType: 'candlestick',
        confidence: 0.91,
        visibleTimeTicks: ['25/08/07', '08/06'],
        dateRangeIsInferred: true,
      },
    },
  })

  assert.ok(pattern)
  assert.equal(pattern.symbol, null)
  assert.equal(pattern.timeframe, null)
  assert.equal(pattern.sourceChart?.instrumentName, '온코닉테라퓨틱스')
  assert.equal(pattern.sourceChart?.dateRange?.startTime, '2025-08-07T00:00:00Z')
  assert.equal(pattern.sourceChart?.dateRangeIsInferred, true)
})

test('stored inputPattern without sourceChart still parses', () => {
  const pattern = readInputPattern({
    inputPattern: {
      assetClass: 'crypto',
      symbol: 'BTCUSDT',
      timeframe: '1h',
      pointCount: 48,
    },
  })

  assert.equal(pattern?.symbol, 'BTCUSDT')
  assert.equal(pattern?.sourceChart, null)
})

test('current results use candidateListing for display and chartTarget for navigation', () => {
  const resultSet = readResultSet(currentResultFixture())
  const result = resultSet?.results[0]

  assert.ok(result)
  assert.equal(result.candidateListing.symbol, 'BTCUSDT')
  assert.equal(result.chartTarget.timeframe, '4h')
  assert.equal(
    chartTargetPath(result.chartTarget),
    '/charts?endTime=200&listingId=binance-perp-btcusdt&startTime=100&timeframe=4h&highlightStartTime=110&highlightEndTime=190',
  )
})

test('current results with mismatched listing IDs are rejected', () => {
  const fixture = currentResultFixture()
  const resultSet = fixture.resultSet as { results: Array<Record<string, unknown>> }
  resultSet.results[0] = {
    ...resultSet.results[0],
    chartTarget: {
      listingId: 'binance-spot-ethusdt',
      timeframe: '4h',
      startTime: 100,
      endTime: 200,
    },
  }

  assert.deepEqual(readResultSet(fixture)?.results, [])
})

test('current results require similarityScore instead of legacy score fields', () => {
  const fixture = currentResultFixture()
  const resultSet = fixture.resultSet as { results: Array<Record<string, unknown>> }
  const resultWithoutSimilarityScore = { ...resultSet.results[0] }
  delete resultWithoutSimilarityScore.similarityScore
  resultSet.results[0] = { ...resultWithoutSimilarityScore, score: 0.99 }

  assert.deepEqual(readResultSet(fixture)?.results, [])
})

test('legacy result.market is adapted only when candidateListing is absent', () => {
  const resultSet = readResultSet({
    resultSet: {
      status: 'ok',
      results: [{
        rank: 1,
        similarityScore: 0.7,
        market: {
          listingId: 'binance-spot-btcusdt',
          symbol: 'BTCUSDT',
          displayName: 'BTC/USDT',
          timeframe: '1h',
        },
        chartTarget: {
          listingId: 'binance-spot-btcusdt',
          timeframe: '1h',
          startTime: 100,
          endTime: 200,
        },
      }],
    },
  })

  assert.equal(resultSet?.results[0]?.candidateListing.symbol, 'BTCUSDT')
})

test('catalog parser preserves future classification and provider values', () => {
  const catalog = parseMarketCatalog({
    assetClasses: [{ id: 'carbon_credit', label: 'Carbon credits' }],
    defaultListingId: 'futurex-carbon-001',
    exchanges: [{ id: 'FUTUREX', label: 'Future X', assetClasses: ['carbon_credit'] }],
    instrumentTypes: [{
      id: 'tokenized_forward',
      label: 'Tokenized forward',
      assetClass: 'carbon_credit',
      exchange: 'FUTUREX',
      productForm: 'hybrid',
    }],
    symbols: [{
      id: 'futurex-carbon-001',
      assetClass: 'carbon_credit',
      exchange: 'FUTUREX',
      instrumentType: 'tokenized_forward',
      productForm: 'hybrid',
      marketType: 'TOKENIZED_FORWARD',
      symbol: 'CARBON001',
      displayName: 'Carbon 001',
      baseSymbol: 'CARBON',
      quoteSymbol: 'USD',
      dataProvider: 'future-provider',
      currency: 'USD',
      status: 'DELISTED',
      supportedTimeframes: ['2d'],
      tradingSupported: false,
    }],
  })

  assert.equal(catalog.assetClasses[0]?.id, 'carbon_credit')
  assert.equal(catalog.defaultListingId, 'futurex-carbon-001')
  assert.equal(catalog.instrumentTypes[0]?.id, 'tokenized_forward')
  assert.equal(catalog.symbols[0]?.dataProvider, 'future-provider')
  assert.equal(catalog.symbols[0]?.market, null)
  assert.equal(catalog.symbols[0]?.status, 'DELISTED')
  assert.deepEqual(catalog.symbols[0]?.supportedTimeframes, ['2d'])
  assert.equal(catalog.symbols[0]?.tradingSupported, false)
  assert.equal(getInitialMarketListing(catalog, null)?.id, 'futurex-carbon-001')
  assert.equal(getInitialMarketListing({ ...catalog, defaultListingId: 'missing' }, null)?.id, 'futurex-carbon-001')
})

function currentResultFixture(): Record<string, unknown> {
  return {
    inputPattern: {
      sourceChart: {
        instrumentName: '삼성전자',
        symbol: '005930',
      },
    },
    resultSet: {
      status: 'ok',
      resultCount: 1,
      results: [{
        rank: 1,
        similarityScore: 0.87,
        market: {
          listingId: 'krx-kospi-005930',
          symbol: '005930',
          displayName: '삼성전자',
          timeframe: '1d',
        },
        candidateListing: {
          listingId: 'binance-perp-btcusdt',
          symbol: 'BTCUSDT',
          displayName: 'BTC/USDT Perp',
          assetClass: 'crypto',
          exchange: 'BINANCE',
          marketType: 'USD_M_FUTURES',
          instrumentType: 'perpetual_future',
          productForm: 'derivative',
          dataProvider: 'binance',
          currency: 'USDT',
        },
        chartTarget: {
          listingId: 'binance-perp-btcusdt',
          timeframe: '4h',
          startTime: 100,
          endTime: 200,
          highlightStartTime: 110,
          highlightEndTime: 190,
        },
      }],
    },
  }
}
