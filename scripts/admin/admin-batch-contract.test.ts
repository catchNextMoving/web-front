import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AdminBatchApiError,
  ADMIN_BATCH_REQUEST_TIMEOUT_MS,
  createAdminBatchManualRequest,
  getAdminBatchCurrentExecution,
  getAdminBatchExecutions,
  getAdminBatchManualRequest,
  getAdminBatchManualRequests,
  getAdminBatchRuns,
  getAdminBatchSymbolRuns,
  getAdminSymbolLifecycle,
  getAdminSymbolLifecycleSummary,
  getAdminSymbolLifecycleEvents,
  getAdminSymbolLifecycleEventSummary,
  parseAdminBatchCurrentExecution,
  parseAdminBatchExecutionPage,
  parseAdminBatchManualRequest,
  parseAdminBatchManualRequestPage,
  parseAdminBatchRunDetail,
  parseAdminBatchRunPage,
  parseAdminBatchSymbolRunDetail,
  parseAdminBatchSymbolRunPage,
  parseAdminSymbolLifecycleEventPage,
  parseAdminSymbolLifecycleEventSummary,
  parseAdminSymbolLifecyclePage,
  parseAdminSymbolLifecycleSummary,
} from '../../src/modules/admin/batch/api/adminBatch.ts'
import {
  durationBetween,
  EXECUTION_PAGE_SIZE,
  formatDurationMs,
  formatUtcTargetDaySummary,
  HISTORICAL_RECOVERY_TASK_PAGE_SIZE,
  JOB_EXECUTION_PAGE_SIZE,
  LIFECYCLE_PAGE_SIZE,
  MANUAL_REQUEST_PAGE_SIZE,
  RUN_PAGE_SIZE,
  SYMBOL_RUN_PAGE_SIZE,
  sourceFileStatuses,
  statusTone,
} from '../../src/modules/admin/batch/model/adminBatchPresentation.ts'
import {
  createInitialLifecycleFilters,
  getAdminBatchViewRequestPolicy,
  getSymbolRunStatusQuery,
  getTodayInSeoul,
  getYesterdayInSeoul,
  initialLifecycleEventFilters,
  lifecycleEventFilterReducer,
  lifecycleFilterReducer,
  shiftIsoDate,
  toggleExpandedExecution,
} from '../../src/modules/admin/batch/model/adminBatchState.ts'
import {
  getGeneratedIntervals,
  getYesterdayInUtc,
  normalizeManualSymbols,
  validateManualDraft,
} from '../../src/modules/admin/batch/model/adminBatchManual.ts'
import { adminBatchMessages } from '../../src/modules/admin/messages/adminBatch.ts'

test('Seoul defaults use the KST calendar day and its previous day', () => {
  const beforeKstMidnight = new Date('2026-08-15T14:59:00Z')
  const afterKstMidnight = new Date('2026-08-15T15:00:00Z')

  assert.equal(getTodayInSeoul(beforeKstMidnight), '2026-08-15')
  assert.equal(getYesterdayInSeoul(beforeKstMidnight), '2026-08-14')
  assert.equal(getTodayInSeoul(afterKstMidnight), '2026-08-16')
  assert.equal(getYesterdayInSeoul(afterKstMidnight), '2026-08-15')
  assert.equal(shiftIsoDate('2026-08-15', -1), '2026-08-14')
  assert.equal(shiftIsoDate('', 1), '')
})

test('completed-with-warnings uses a distinct muted success tone', () => {
  assert.equal(statusTone('COMPLETED_WITH_WARNINGS'), 'partialSuccess')
  assert.equal(statusTone('COMPLETED'), 'success')
  assert.equal(statusTone('WAITING_FOR_LOCK'), 'warning')
})

test('UTC target-day summaries distinguish one day from a sorted multi-day range', () => {
  const labels = ((key: string) => ({
    'adminBatch.utcTargetDaySummaryLabel': 'UTC 대상일',
    'adminBatch.targetDayCountUnit': '일',
  })[key] ?? key) as import('../../src/shared/types.ts').Translator

  assert.equal(formatUtcTargetDaySummary(['2026-08-27'], labels), 'UTC 대상일 2026-08-27')
  assert.equal(
    formatUtcTargetDaySummary(['2026-08-27', '2026-08-25', '2026-08-26'], labels),
    'UTC 대상일 2026-08-25 ~ 2026-08-27 · 3일',
  )
  assert.equal(formatUtcTargetDaySummary([], labels), null)
})

test('lifecycle filters default to ALL and scope changes reset category and page', () => {
  const initial = createInitialLifecycleFilters()
  const selected = lifecycleFilterReducer(initial, { type: 'category', value: 'ACTIVE' })
  const paged = lifecycleFilterReducer(selected, { type: 'page', value: 3 })
  const exchanged = lifecycleFilterReducer(paged, { type: 'exchange', value: 'BINANCE' })

  assert.deepEqual(initial, {
    assetClass: 'crypto',
    category: 'ALL',
    exchange: 'BINANCE',
    page: 1,
  })
  assert.equal(selected.category, 'ACTIVE')
  assert.equal(selected.page, 1)
  assert.equal(paged.page, 3)
  assert.equal(exchanged.category, 'ALL')
  assert.equal(exchanged.page, 1)
})

test('dashboard page sizes preserve the backend and layout contract', () => {
  assert.equal(RUN_PAGE_SIZE, 20)
  assert.equal(EXECUTION_PAGE_SIZE, 20)
  assert.equal(JOB_EXECUTION_PAGE_SIZE, 20)
  assert.equal(MANUAL_REQUEST_PAGE_SIZE, 10)
  assert.equal(HISTORICAL_RECOVERY_TASK_PAGE_SIZE, 50)
  assert.equal(SYMBOL_RUN_PAGE_SIZE, 50)
  assert.equal(LIFECYCLE_PAGE_SIZE, 98)
  assert.ok(LIFECYCLE_PAGE_SIZE <= 100)
  assert.equal(ADMIN_BATCH_REQUEST_TIMEOUT_MS, 15_000)
})

test('batch execution duration and stage duration use their distinct backend timestamps', () => {
  const execution = executionFixture()
  const page = parseAdminBatchExecutionPage({
    items: [execution],
    pagination: paginationFixture(),
  })
  const current = parseAdminBatchCurrentExecution({ execution: { ...execution, status: 'STARTED' } })

  assert.equal(page.items[0]?.durationMs, 872_000)
  assert.equal(page.items[0]?.targets[0]?.durationMs, 310_000)
  assert.equal(current.execution?.currentTargetDay, '2026-08-15')
  assert.equal(current.execution?.currentStage, 'PROCESSING_TARGET')
  assert.equal(formatDurationMs(page.items[0]?.durationMs, 'ko', '—'), '14분 32초')
  assert.equal(durationBetween('2026-08-16T00:02:00Z', '2026-08-16T00:05:10Z'), 190_000)
  assert.equal(durationBetween('2026-08-16T00:02:00Z', null), null)
})

test('view request policy only enables resources belonging to the active tab', () => {
  assert.deepEqual(getAdminBatchViewRequestPolicy('jobs'), {
    dailyCurrentExecution: false,
    executionHistory: false,
    jobExecutions: true,
    manualRequests: false,
    targetDayDetails: false,
  })
  assert.deepEqual(getAdminBatchViewRequestPolicy('executions'), {
    dailyCurrentExecution: true,
    executionHistory: true,
    jobExecutions: false,
    manualRequests: false,
    targetDayDetails: false,
  })
  assert.deepEqual(getAdminBatchViewRequestPolicy('targetDays'), {
    dailyCurrentExecution: true,
    executionHistory: false,
    jobExecutions: false,
    manualRequests: false,
    targetDayDetails: true,
  })
  assert.deepEqual(getAdminBatchViewRequestPolicy('manual'), {
    dailyCurrentExecution: true,
    executionHistory: false,
    jobExecutions: false,
    manualRequests: true,
    targetDayDetails: false,
  })
})

test('manual request input helpers keep defaults and generated intervals explicit', () => {
  assert.equal(getYesterdayInUtc(new Date('2026-08-19T00:01:00Z')), '2026-08-18')
  assert.deepEqual(normalizeManualSymbols('ethusdt, BTCUSDT\nethusdt'), ['BTCUSDT', 'ETHUSDT'])
  assert.deepEqual(getGeneratedIntervals(['5m', '1d']), ['5m', '15m', '30m', '1d', '3d', '1w'])
  assert.equal(validateManualDraft({
    targetDay: '2026-08-18',
    marketTypes: ['SPOT', 'USD_M_FUTURES'],
    sourceIntervals: ['5m', '1h', '1d'],
    symbolSelectionMode: 'EXPLICIT',
    symbolsInput: 'BTCUSDT',
    reason: '운영 데이터 복구',
  }, '2026-08-19'), null)
  assert.equal(validateManualDraft({
    targetDay: '2026-08-19',
    marketTypes: ['SPOT'],
    sourceIntervals: ['5m'],
    symbolSelectionMode: 'EXPLICIT',
    symbolsInput: 'BTCUSDT',
    reason: '',
  }, '2026-08-19'), 'TARGET_DAY_INVALID')
})

test('manual request parsers validate request statuses and generated intervals', () => {
  const request = manualRequestFixture()
  assert.equal(parseAdminBatchManualRequest(request).status, 'WAITING_FOR_LOCK')
  assert.equal(parseAdminBatchManualRequest({
    ...request,
    status: 'COMPLETED_WITH_WARNINGS',
  }).status, 'COMPLETED_WITH_WARNINGS')
  assert.equal(parseAdminBatchManualRequest({
    ...request,
    symbolSelectionMode: 'ALL',
    symbols: [],
  }).symbolSelectionMode, 'ALL')
  assert.equal(parseAdminBatchManualRequestPage({
    items: [request],
    pagination: paginationFixture(),
  }).items[0]?.generatedIntervals.length, 12)
  assert.throws(
    () => parseAdminBatchManualRequest({ ...request, status: 'PENDING' }),
    /Invalid manual batch request status/,
  )
  assert.throws(
    () => parseAdminBatchManualRequest({ ...request, symbolSelectionMode: 'CURRENT' }),
    /Invalid manual batch symbol selection mode/,
  )
})

test('symbol status filters map unfinished to a server-side status group', () => {
  assert.deepEqual(getSymbolRunStatusQuery(''), {})
  assert.deepEqual(getSymbolRunStatusQuery('COMPLETED'), { status: 'COMPLETED' })
  assert.deepEqual(getSymbolRunStatusQuery('UNFINISHED'), { statusGroup: 'UNFINISHED' })
})

test('lifecycle event filters reset pagination when the event type changes', () => {
  const paged = lifecycleEventFilterReducer(initialLifecycleEventFilters, {
    type: 'page',
    value: 4,
  })
  const filtered = lifecycleEventFilterReducer(paged, {
    type: 'eventType',
    value: 'NEW',
  })
  const reset = lifecycleEventFilterReducer(paged, { type: 'resetPage' })

  assert.deepEqual(filtered, { eventType: 'NEW', page: 1 })
  assert.deepEqual(reset, { eventType: 'ALL', page: 1 })
})

test('all-date lifecycle event responses keep their top-level target day null', () => {
  const summary = parseAdminSymbolLifecycleEventSummary({
    targetDay: null,
    newSymbolCount: 2,
    unsupportedCompletedCount: 1,
  })
  const page = parseAdminSymbolLifecycleEventPage({
    eventType: 'ALL',
    targetDay: null,
    items: [lifecycleEventFixture()],
    pagination: paginationFixture(),
  })

  assert.equal(summary.targetDay, null)
  assert.equal(page.targetDay, null)
  assert.equal(page.items[0]?.targetDay, '2026-08-16')
  assert.equal(page.items[0]?.runId, 1)
})

test('execution expansion toggles one execution at a time', () => {
  assert.equal(toggleExpandedExecution(null, 10), 10)
  assert.equal(toggleExpandedExecution(10, 10), null)
  assert.equal(toggleExpandedExecution(10, 11), 11)
})

test('run page and detail parsers accept the dashboard contract without legacy timing fields', () => {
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
  assert.equal(page.items[0]?.checkErrorFileCount, 1)
  assert.equal(page.items[0]?.sourceCandleRowCount, 432_000)
  assert.equal(page.items[0]?.totalProcessedRowCount, 458_000)
  assert.equal(page.items[0]?.targetDurationMs, 310_000)
  assert.equal(
    parseAdminBatchRunPage({
      items: [{ ...run, targetDurationMs: null }],
      pagination: paginationFixture(),
    }).items[0]?.targetDurationMs,
    null,
  )
  assert.equal(detail.symbolStatusCounts.COMPLETED, 12)
})

test('symbol run parsers still require symbol-level pipeline fields', () => {
  const symbolRun = symbolRunFixture()

  assert.throws(
    () => parseAdminBatchSymbolRunPage({
      runId: 1,
      items: [{ ...symbolRun, pipelineAttemptCount: undefined }],
      pagination: paginationFixture(),
    }),
    /Invalid pipelineAttemptCount/,
  )
  assert.throws(
    () => parseAdminBatchSymbolRunDetail({
      symbolRun,
      timeline: {
        ingestionStartedAt: undefined,
        ingestionCompletedAt: null,
        aggregationStartedAt: null,
        aggregationCompletedAt: null,
        featureStartedAt: null,
        featureCompletedAt: null,
      },
      expectedFiles: [],
    }),
    /Invalid ingestionStartedAt/,
  )
  assert.throws(
    () => parseAdminBatchSymbolRunDetail({
      symbolRun,
      timeline: {
        ingestionStartedAt: null,
        ingestionCompletedAt: null,
        aggregationStartedAt: null,
        aggregationCompletedAt: null,
        featureStartedAt: null,
        featureCompletedAt: null,
        featurePreparationDurationMs: '1000',
      },
      expectedFiles: [],
    }),
    /Invalid featurePreparationDurationMs/,
  )
})

test('vector generation status and measurement fallback have Korean and English labels', () => {
  assert.equal(adminBatchMessages.ko['adminBatch.featureGeneration'], '벡터 생성·저장')
  assert.equal(adminBatchMessages.en['adminBatch.featureGeneration'], 'Vector generation & storage')
  assert.equal(adminBatchMessages.ko['adminBatch.measurementUnavailable'], '측정값 없음')
  assert.equal(adminBatchMessages.en['adminBatch.measurementUnavailable'], 'No measurement')
})

test('execution parser keeps execution stages and target statuses separate from run statuses', () => {
  const execution = executionFixture()
  const planned = parseAdminBatchExecutionPage({
    items: [{
      ...execution,
      currentStage: 'PREPARING',
      targets: [{ ...execution.targets[0], status: 'PLANNED' }],
    }],
    pagination: paginationFixture(),
  })

  assert.equal(planned.items[0]?.currentStage, 'PREPARING')
  assert.equal(planned.items[0]?.targets[0]?.status, 'PLANNED')
  assert.throws(
    () => parseAdminBatchExecutionPage({
      items: [{ ...execution, currentStage: 'INGESTING' }],
      pagination: paginationFixture(),
    }),
    /Invalid admin batch execution stage/,
  )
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
      featurePreparationDurationMs: 12_500,
      featureQueueDurationMs: 0,
      featureWriteDurationMs: null,
    },
    expectedFiles: [{
      id: 100,
      interval: '1h',
      status: 'READY',
      checkedAt: '2026-08-15T01:00:00Z',
      checkErrorMessage: null,
      sourceUrl: 'https://example.test/data.zip',
      checksumUrl: 'https://example.test/data.zip.checksum',
      dataFile: dataFileFixture(),
    }, {
      id: 101,
      interval: '1d',
      status: 'CHECK_ERROR',
      checkedAt: '2026-08-15T01:00:00Z',
      checkErrorMessage: 'Binance responded with HTTP 503.',
      sourceUrl: 'https://example.test/daily.zip',
      checksumUrl: 'https://example.test/daily.zip.checksum',
      dataFile: null,
    }],
  })

  assert.equal(page.items[0]?.symbol, 'BTCUSDT')
  assert.equal(page.items[0]?.checkErrorFileCount, 1)
  assert.equal(page.items[0]?.featureRowCount, 5_000)
  assert.equal(detail.expectedFiles[0]?.dataFile?.status, 'IMPORTED')
  assert.equal(detail.expectedFiles[0]?.dataFile?.deduplicatedRowCount, 4)
  assert.equal(detail.expectedFiles[0]?.dataFile?.ingestionWarningMessage, '4 duplicate rows were collapsed.')
  assert.equal(detail.expectedFiles[1]?.checkErrorMessage, 'Binance responded with HTTP 503.')
  assert.equal(detail.timeline.featurePreparationDurationMs, 12_500)
  assert.equal(detail.timeline.featureQueueDurationMs, 0)
  assert.equal(detail.timeline.featureWriteDurationMs, null)
  assert.ok(sourceFileStatuses.includes('CHECK_ERROR'))

  const detailWithoutFeatureTimings = parseAdminBatchSymbolRunDetail({
    symbolRun,
    timeline: {
      ingestionStartedAt: null,
      ingestionCompletedAt: null,
      aggregationStartedAt: null,
      aggregationCompletedAt: null,
      featureStartedAt: null,
      featureCompletedAt: null,
    },
    expectedFiles: [],
  })
  assert.equal(detailWithoutFeatureTimings.timeline.featurePreparationDurationMs, null)
  assert.equal(detailWithoutFeatureTimings.timeline.featureQueueDurationMs, null)
  assert.equal(detailWithoutFeatureTimings.timeline.featureWriteDurationMs, null)
})

test('lifecycle summary and page parsers validate categories and counts', () => {
  const summary = parseAdminSymbolLifecycleSummary({
    asOf: '2026-08-16T01:00:00Z',
    observationZone: 'Asia/Seoul',
    activeSymbolCount: 98,
    notTradingSymbolCount: 4,
    unsupportedCandidateCount: 1,
    unsupportedCompletedCount: 3,
  })
  const page = parseAdminSymbolLifecyclePage({
    category: 'NOT_TRADING',
    asOf: '2026-08-16T01:00:00Z',
    observationZone: 'Asia/Seoul',
    items: [{
      ...lifecycleItemFixture(),
      lifecycleCategory: 'NOT_TRADING',
      providerStatus: 'BREAK',
      reasonCode: 'PROVIDER_NOT_TRADING',
      status: 'BREAK',
    }],
    pagination: paginationFixture(),
  })

  assert.equal(summary.activeSymbolCount, 98)
  assert.equal(summary.notTradingSymbolCount, 4)
  assert.equal(page.category, 'NOT_TRADING')
  assert.equal(page.items[0]?.lifecycleCategory, 'NOT_TRADING')
  assert.equal(page.items[0]?.providerStatus, 'BREAK')
  assert.equal(page.items[0]?.reasonCode, 'PROVIDER_NOT_TRADING')
  assert.throws(
    () => parseAdminSymbolLifecyclePage({
      category: 'REMOVED',
      asOf: '2026-08-16T01:00:00Z',
      observationZone: 'Asia/Seoul',
      items: [],
      pagination: paginationFixture(),
    }),
    /Invalid symbol lifecycle category/,
  )
})

test('execution and current-lifecycle requests use the redesigned query contract', async () => {
  const originalFetch = globalThis.fetch
  const requestedUrls: string[] = []
  globalThis.fetch = async (input) => {
    requestedUrls.push(String(input))
    if (String(input).endsWith('/executions/current')) {
      return Response.json({ execution: null })
    }
    if (String(input).includes('/symbol-lifecycle/current/summary')) {
      return Response.json({
        asOf: '2026-08-17T01:00:00Z',
        observationZone: 'Asia/Seoul',
        activeSymbolCount: 100,
        notTradingSymbolCount: 3,
        unsupportedCandidateCount: 2,
        unsupportedCompletedCount: 4,
      })
    }
    if (String(input).includes('/symbol-lifecycle/current?')) {
      return Response.json({
        asOf: '2026-08-17T01:00:00Z',
        observationZone: 'Asia/Seoul',
        category: 'NOT_TRADING',
        items: [{
          ...lifecycleItemFixture(),
          lifecycleCategory: 'NOT_TRADING',
          providerStatus: 'HALT',
          reasonCode: 'PROVIDER_NOT_TRADING',
          status: 'HALT',
        }],
        pagination: paginationFixture(),
      })
    }
    if (String(input).includes('/runs/1/symbols')) {
      return Response.json({
        runId: 1,
        items: [symbolRunFixture()],
        pagination: paginationFixture(),
      })
    }
    if (String(input).includes('/symbol-lifecycle/events/summary')) {
      return Response.json({
        targetDay: '2026-08-16',
        newSymbolCount: 2,
        unsupportedCompletedCount: 1,
      })
    }
    if (String(input).includes('/symbol-lifecycle/events')) {
      return Response.json({
        eventType: 'ALL',
        targetDay: '2026-08-16',
        items: [lifecycleEventFixture()],
        pagination: paginationFixture(),
      })
    }
    return Response.json({ items: [executionFixture()], pagination: paginationFixture() })
  }

  try {
    await getAdminBatchExecutions({ executedOn: '2026-08-17', page: 2, size: 20 })
    await getAdminBatchCurrentExecution()
    await getAdminSymbolLifecycleSummary({ assetClass: 'crypto', exchange: 'BINANCE' })
    await getAdminSymbolLifecycle({
      assetClass: 'crypto',
      category: 'NOT_TRADING',
      exchange: 'BINANCE',
      page: 1,
      size: 50,
    })
    await getAdminBatchSymbolRuns(1, { page: 1, size: 50, statusGroup: 'UNFINISHED' })
    await getAdminSymbolLifecycleEventSummary({ targetDay: '2026-08-16' })
    await getAdminSymbolLifecycleEvents({
      eventType: 'ALL',
      page: 1,
      size: 20,
      targetDay: '2026-08-16',
    })
    await getAdminSymbolLifecycleEventSummary({})
    await getAdminSymbolLifecycleEvents({ eventType: 'ALL', page: 1, size: 20 })

    assert.match(requestedUrls[0] ?? '', /\/executions\?executedOn=2026-08-17&page=2&size=20$/)
    assert.match(requestedUrls[1] ?? '', /\/executions\/current$/)
    assert.match(requestedUrls[2] ?? '', /\/symbol-lifecycle\/current\/summary\?assetClass=crypto&exchange=BINANCE$/)
    assert.match(requestedUrls[3] ?? '', /\/symbol-lifecycle\/current\?assetClass=crypto&category=NOT_TRADING&exchange=BINANCE&page=1&size=50$/)
    assert.match(requestedUrls[4] ?? '', /\/runs\/1\/symbols\?page=1&size=50&statusGroup=UNFINISHED$/)
    assert.match(requestedUrls[5] ?? '', /\/symbol-lifecycle\/events\/summary\?targetDay=2026-08-16$/)
    assert.match(requestedUrls[6] ?? '', /\/symbol-lifecycle\/events\?eventType=ALL&page=1&size=20&targetDay=2026-08-16$/)
    assert.match(requestedUrls[7] ?? '', /\/symbol-lifecycle\/events\/summary$/)
    assert.match(requestedUrls[8] ?? '', /\/symbol-lifecycle\/events\?eventType=ALL&page=1&size=20$/)
    assert.ok(requestedUrls.every((url) => !url.includes('observedOn=')))
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('manual request APIs send the explicit contract and preserve server pagination', async () => {
  const originalFetch = globalThis.fetch
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const calls: Array<{ url: string; init?: RequestInit }> = []
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { cookie: 'XSRF-TOKEN=admin-test-token' },
  })
  globalThis.fetch = async (input, init) => {
    calls.push({ url: String(input), init })
    if (init?.method === 'POST') {
      return Response.json(manualRequestFixture(), { status: 202 })
    }
    if (String(input).endsWith('/manual-requests/41')) {
      return Response.json(manualRequestFixture())
    }
    return Response.json({ items: [manualRequestFixture()], pagination: paginationFixture() })
  }

  try {
    const input = {
      targetDay: '2026-07-29',
      marketTypes: ['SPOT', 'USD_M_FUTURES'] as const,
      sourceIntervals: ['5m', '1h', '1d'] as const,
      symbolSelectionMode: 'EXPLICIT' as const,
      symbols: ['BTCUSDT', 'ETHUSDT'],
      reason: '운영 데이터 복구',
    }
    await createAdminBatchManualRequest({
      ...input,
      marketTypes: [...input.marketTypes],
      sourceIntervals: [...input.sourceIntervals],
    })
    await getAdminBatchManualRequests({ page: 2, size: 20 })
    await getAdminBatchManualRequest(41)

    assert.match(calls[0]?.url ?? '', /\/manual-requests$/)
    assert.equal(calls[0]?.init?.method, 'POST')
    assert.deepEqual(JSON.parse(String(calls[0]?.init?.body)), {
      ...input,
      marketTypes: [...input.marketTypes],
      sourceIntervals: [...input.sourceIntervals],
    })
    assert.match(calls[1]?.url ?? '', /\/manual-requests\?page=2&size=20$/)
    assert.match(calls[2]?.url ?? '', /\/manual-requests\/41$/)
  } finally {
    globalThis.fetch = originalFetch
    if (originalDocument) {
      Object.defineProperty(globalThis, 'document', originalDocument)
    } else {
      Reflect.deleteProperty(globalThis, 'document')
    }
  }
})

function executionFixture() {
  return {
    batchExecutionId: 9001,
    triggerType: 'AUTOMATIC',
    manualRequestId: null,
    scopeKey: 'BINANCE:ALL',
    status: 'COMPLETED',
    currentStage: 'PROCESSING_TARGET',
    currentTargetDay: '2026-08-15',
    plannedTargetCount: 1,
    completedTargetCount: 1,
    targets: [{
      targetDay: '2026-08-15',
      runId: 1,
      status: 'COMPLETED',
      selectionReason: 'REQUESTED',
      startedAt: '2026-08-16T00:02:00Z',
      completedAt: '2026-08-16T00:07:10Z',
      durationMs: 310_000,
    }],
    startedAt: '2026-08-16T00:00:00Z',
    completedAt: '2026-08-16T00:14:32Z',
    durationMs: 872_000,
  }
}

function manualRequestFixture() {
  return {
    requestId: 41,
    periodType: 'DAILY',
    targetDay: '2026-07-29',
    marketTypes: ['SPOT', 'USD_M_FUTURES'],
    symbols: ['BTCUSDT', 'ETHUSDT'],
    sourceIntervals: ['5m', '1h', '1d'],
    symbolSelectionMode: 'EXPLICIT',
    generatedIntervals: ['5m', '15m', '30m', '1h', '2h', '4h', '6h', '8h', '12h', '1d', '3d', '1w'],
    quoteAssets: ['USDT'],
    status: 'WAITING_FOR_LOCK',
    requestedByEmail: 'admin@example.com',
    reason: '운영 데이터 복구',
    errorMessage: null,
    launchMode: 'SYSTEMD',
    launchMessage: 'launch requested',
    createdAt: '2026-08-19T01:00:00Z',
    launchRequestedAt: '2026-08-19T01:00:01Z',
    startedAt: null,
    completedAt: null,
  }
}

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
    pipelineFailureLimit: 3,
    expectedFileCount: 3,
    readyFileCount: 3,
    missingFileCount: 0,
    checkErrorFileCount: 1,
    importedFileCount: 3,
    failedFileCount: 0,
    sourceCandleRowCount: 432_000,
    aggregatedRowCount: 21_000,
    generatedFeatureCount: 4_000,
    affectedFeatureCount: 5_000,
    skippedFeatureCount: 1_000,
    featureRowCount: 5_000,
    totalProcessedRowCount: 458_000,
    failureStage: null,
    errorMessage: null,
    firstSourceCheckedAt: null,
    lastSourceCheckedAt: null,
    nextSourceCheckAt: null,
    sourceReadyAt: null,
    completedAt: '2026-08-16T00:00:00Z',
    failedAt: null,
    targetDurationMs: 310_000,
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
    checkErrorFileCount: 1,
    pipelineAttemptCount: 1,
    consecutivePipelineFailureCount: 0,
    pipelineFailureLimit: 3,
    importedFileCount: 3,
    failedFileCount: 0,
    sourceCandleRowCount: 432_000,
    aggregatedRowCount: 1_000,
    generatedFeatureCount: 4_000,
    affectedFeatureCount: 5_000,
    skippedFeatureCount: 1_000,
    featureRowCount: 5_000,
    totalProcessedRowCount: 438_000,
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
    deduplicatedRowCount: 4,
    ingestionWarningMessage: '4 duplicate rows were collapsed.',
    errorMessage: null,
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

function lifecycleEventFixture() {
  return {
    eventId: 200,
    eventType: 'NEW',
    targetDay: '2026-08-16',
    runId: 1,
    symbolId: 100,
    exchange: 'BINANCE',
    marketType: 'SPOT',
    symbol: 'BTCUSDT',
    displayName: 'BTC/USDT',
    occurredAt: '2026-08-17T00:10:00Z',
    reasonCode: null,
  }
}
