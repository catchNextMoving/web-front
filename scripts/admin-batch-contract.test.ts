import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AdminBatchApiError,
  ADMIN_BATCH_REQUEST_TIMEOUT_MS,
  getAdminBatchRuns,
  parseAdminBatchRunDetail,
  parseAdminBatchRunPage,
  parseAdminBatchSymbolRunDetail,
  parseAdminBatchSymbolRunPage,
  parseAdminSymbolLifecyclePage,
  parseAdminSymbolLifecycleSummary,
} from '../src/lib/api/adminBatch.ts'
import {
  LIFECYCLE_PAGE_SIZE,
  RUN_PAGE_SIZE,
  SYMBOL_RUN_PAGE_SIZE,
} from '../src/features/adminBatch/adminBatchPresentation.ts'
import {
  adminBatchRequestVersionReducer,
  createInitialLifecycleFilters,
  getTodayInSeoul,
  getYesterdayInSeoul,
  initialAdminBatchRequestVersions,
  lifecycleFilterReducer,
} from '../src/features/adminBatch/adminBatchState.ts'

test('Seoul defaults use the KST calendar day and its previous day', () => {
  const beforeKstMidnight = new Date('2026-08-15T14:59:00Z')
  const afterKstMidnight = new Date('2026-08-15T15:00:00Z')

  assert.equal(getTodayInSeoul(beforeKstMidnight), '2026-08-15')
  assert.equal(getYesterdayInSeoul(beforeKstMidnight), '2026-08-14')
  assert.equal(getTodayInSeoul(afterKstMidnight), '2026-08-16')
  assert.equal(getYesterdayInSeoul(afterKstMidnight), '2026-08-15')
})

test('lifecycle filters default to ALL and scope changes reset category and page', () => {
  const initial = createInitialLifecycleFilters(new Date('2026-08-15T15:00:00Z'))
  const selected = lifecycleFilterReducer(initial, { type: 'category', value: 'NEW' })
  const paged = lifecycleFilterReducer(selected, { type: 'page', value: 3 })
  const exchanged = lifecycleFilterReducer(paged, { type: 'exchange', value: 'BINANCE' })

  assert.deepEqual(initial, {
    assetClass: 'crypto',
    category: 'ALL',
    exchange: 'BINANCE',
    observedOn: '2026-08-16',
    page: 1,
  })
  assert.equal(selected.category, 'NEW')
  assert.equal(selected.page, 1)
  assert.equal(paged.page, 3)
  assert.equal(exchanged.category, 'ALL')
  assert.equal(exchanged.page, 1)
})

test('dashboard page sizes preserve the backend and layout contract', () => {
  assert.equal(RUN_PAGE_SIZE, 20)
  assert.equal(SYMBOL_RUN_PAGE_SIZE, 50)
  assert.equal(LIFECYCLE_PAGE_SIZE, 98)
  assert.ok(LIFECYCLE_PAGE_SIZE <= 100)
  assert.equal(ADMIN_BATCH_REQUEST_TIMEOUT_MS, 15_000)
})

test('targeted retries only advance the failed resource while full refresh is shared', () => {
  const runsRetry = adminBatchRequestVersionReducer(initialAdminBatchRequestVersions, {
    resource: 'runs',
    type: 'resource',
  })
  const lifecycleRetry = adminBatchRequestVersionReducer(runsRetry, {
    resource: 'lifecycle',
    type: 'resource',
  })
  const fullRefresh = adminBatchRequestVersionReducer(lifecycleRetry, { type: 'all' })

  assert.equal(runsRetry.runs, 1)
  assert.equal(runsRetry.lifecycle, 0)
  assert.equal(lifecycleRetry.runs, 1)
  assert.equal(lifecycleRetry.lifecycle, 1)
  assert.equal(fullRefresh.all, 1)
  assert.equal(fullRefresh.runDetail, 0)
})

test('run page and detail parsers accept the current backend response contract', () => {
  const run = runSummaryFixture()
  const page = parseAdminBatchRunPage({
    items: [run],
    pagination: paginationFixture(),
  })
  const detail = parseAdminBatchRunDetail({
    run,
    symbolStatusCounts: { COMPLETED: 12, FAILED: 1 },
  })

  assert.equal(page.items[0]?.status, 'COMPLETED')
  assert.equal(detail.symbolStatusCounts.COMPLETED, 12)
})

test('run parser rejects an unknown status instead of trusting a type assertion', () => {
  assert.throws(
    () => parseAdminBatchRunPage({
      items: [{ ...runSummaryFixture(), status: 'NEW_BACKEND_STATUS' }],
      pagination: paginationFixture(),
    }),
    /Invalid admin batch run status/,
  )
})

test('admin API preserves server-provided 403 messages as operator-facing errors', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({
    code: 'ADMIN_FORBIDDEN',
    message: '관리자 권한이 필요합니다.',
  }), {
    headers: { 'content-type': 'application/json' },
    status: 403,
  })

  try {
    await assert.rejects(
      () => getAdminBatchRuns({ page: 1 }),
      (error: unknown) => error instanceof AdminBatchApiError
        && error.status === 403
        && error.userMessage
        && error.message === '관리자 권한이 필요합니다.',
    )
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('admin API aborts a stalled request and returns REQUEST_TIMEOUT', async () => {
  const originalFetch = globalThis.fetch
  const originalSetTimeout = globalThis.setTimeout

  globalThis.setTimeout = ((callback: (...args: unknown[]) => void) => {
    queueMicrotask(callback)
    return 1
  }) as typeof globalThis.setTimeout
  globalThis.fetch = ((_input: RequestInfo | URL, init?: RequestInit) => new Promise<Response>(
    (_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        reject(new DOMException('The operation was aborted.', 'AbortError'))
      }, { once: true })
    },
  )) as typeof globalThis.fetch

  try {
    await assert.rejects(
      () => getAdminBatchRuns({ page: 1 }),
      (error: unknown) => error instanceof AdminBatchApiError
        && error.code === 'REQUEST_TIMEOUT'
        && error.status === 0
        && !error.userMessage,
    )
  } finally {
    globalThis.fetch = originalFetch
    globalThis.setTimeout = originalSetTimeout
  }
})

test('symbol run page and detail parsers validate nested file data', () => {
  const symbolRun = symbolRunFixture()
  const page = parseAdminBatchSymbolRunPage({
    runId: 1,
    items: [symbolRun],
    pagination: paginationFixture(),
  })
  const detail = parseAdminBatchSymbolRunDetail({
    symbolRun,
    timeline: {
      ingestionStartedAt: null,
      ingestionCompletedAt: null,
      aggregationStartedAt: null,
      aggregationCompletedAt: null,
      featureStartedAt: null,
      featureCompletedAt: null,
    },
    expectedFiles: [{
      id: 100,
      interval: '1h',
      status: 'READY',
      checkedAt: '2026-08-15T01:00:00Z',
      sourceUrl: 'https://example.test/data.zip',
      checksumUrl: 'https://example.test/data.zip.checksum',
      dataFile: dataFileFixture(),
    }],
  })

  assert.equal(page.items[0]?.symbol, 'BTCUSDT')
  assert.equal(detail.expectedFiles[0]?.dataFile?.status, 'IMPORTED')
})

test('lifecycle summary and page parsers validate categories and counts', () => {
  const summary = parseAdminSymbolLifecycleSummary({
    observedOn: '2026-08-16',
    observationZone: 'Asia/Seoul',
    newSymbolCount: 2,
    activeSymbolCount: 98,
    unsupportedCandidateCount: 1,
    unsupportedCompletedCount: 3,
  })
  const page = parseAdminSymbolLifecyclePage({
    category: 'ALL',
    observedOn: '2026-08-16',
    observationZone: 'Asia/Seoul',
    items: [lifecycleItemFixture()],
    pagination: paginationFixture(),
  })

  assert.equal(summary.activeSymbolCount, 98)
  assert.equal(page.items[0]?.lifecycleCategory, 'ACTIVE')
  assert.throws(
    () => parseAdminSymbolLifecyclePage({
      category: 'REMOVED',
      observedOn: '2026-08-16',
      observationZone: 'Asia/Seoul',
      items: [],
      pagination: paginationFixture(),
    }),
    /Invalid symbol lifecycle category/,
  )
})

function paginationFixture() {
  return { page: 1, size: 20, totalElements: 1, totalPages: 1 }
}

function runSummaryFixture() {
  return {
    id: 1,
    targetDay: '2026-08-15',
    scopeKey: 'BINANCE:ALL',
    status: 'COMPLETED',
    sourceCheckAttemptCount: 1,
    sourceDelayWarningAttempts: 0,
    sourceStaleAttempts: 0,
    expectedFileCount: 3,
    readyFileCount: 3,
    missingFileCount: 0,
    importedFileCount: 3,
    failedFileCount: 0,
    pipelineAttemptCount: 1,
    aggregatedRowCount: 100,
    generatedFeatureCount: 10,
    affectedFeatureCount: 10,
    skippedFeatureCount: 0,
    failureStage: null,
    errorMessage: null,
    firstSourceCheckedAt: null,
    lastSourceCheckedAt: null,
    nextSourceCheckAt: null,
    sourceReadyAt: null,
    ingestionStartedAt: null,
    ingestionCompletedAt: null,
    aggregationStartedAt: null,
    aggregationCompletedAt: null,
    featureStartedAt: null,
    featureCompletedAt: null,
    completedAt: '2026-08-16T00:00:00Z',
    failedAt: null,
    pipelineLeaseUntil: null,
    createdAt: '2026-08-15T00:00:00Z',
    updatedAt: '2026-08-16T00:00:00Z',
  }
}

function symbolRunFixture() {
  return {
    id: 10,
    runId: 1,
    exchange: 'BINANCE',
    marketType: 'SPOT',
    symbol: 'BTCUSDT',
    displayName: 'BTC/USDT',
    status: 'COMPLETED',
    sourceCheckAttemptCount: 1,
    expectedFileCount: 3,
    readyFileCount: 3,
    missingFileCount: 0,
    pipelineAttemptCount: 1,
    consecutivePipelineFailureCount: 0,
    pipelineFailureLimit: 3,
    importedFileCount: 3,
    failedFileCount: 0,
    aggregatedRowCount: 100,
    generatedFeatureCount: 10,
    affectedFeatureCount: 10,
    skippedFeatureCount: 0,
    failureStage: null,
    errorMessage: null,
    lastSourceCheckedAt: null,
    nextSourceCheckAt: null,
    sourceReadyAt: null,
    pipelineLeaseUntil: null,
    completedAt: '2026-08-16T00:00:00Z',
    failedAt: null,
    retryExhaustedAt: null,
    updatedAt: '2026-08-16T00:00:00Z',
  }
}

function dataFileFixture() {
  return {
    id: 1000,
    status: 'IMPORTED',
    attemptCount: 1,
    rowCount: 100,
    importedRowCount: 100,
    errorMessage: null,
    storagePath: null,
    fileSizeBytes: 2048,
    discoveredAt: null,
    downloadedAt: null,
    claimedAt: null,
    leaseUntil: null,
    nextAttemptAt: null,
    importedAt: '2026-08-16T00:00:00Z',
    updatedAt: '2026-08-16T00:00:00Z',
  }
}

function lifecycleItemFixture() {
  return {
    symbolId: 100,
    lifecycleCategory: 'ACTIVE',
    exchange: 'BINANCE',
    marketType: 'SPOT',
    symbol: 'BTCUSDT',
    displayName: 'BTC/USDT',
    status: 'SUPPORTED',
    providerStatus: 'TRADING',
    missingObservationCount: 0,
    lastMissingObservationDate: null,
    firstSeenAt: '2024-01-01T00:00:00Z',
    lastSeenAt: '2026-08-16T00:00:00Z',
    statusObservedAt: null,
    reasonCode: null,
  }
}
