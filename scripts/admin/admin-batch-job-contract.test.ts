import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getAdminCurrentJobExecutions,
  getAdminHistoricalRecoveryTask,
  getAdminHistoricalRecoveryTasks,
  getAdminJobExecution,
  getAdminJobExecutions,
  parseAdminCurrentJobExecutions,
  parseAdminHistoricalRecoveryTaskPage,
  parseAdminJobExecutionDetail,
  parseAdminJobExecutionPage,
} from '../../src/modules/admin/batch/api/adminBatch.ts'

test('common Job parsers preserve warning status, nullable times, steps, and current executions', () => {
  const page = parseAdminJobExecutionPage({
    items: [{ ...jobExecutionFixture(), removedLegacyField: 'ignored' }],
    pagination: { ...paginationFixture(), removedLegacyPageField: true },
  })
  const current = parseAdminCurrentJobExecutions({ items: [jobExecutionFixture()] })
  const detail = parseAdminJobExecutionDetail({
    dailyExecution: null,
    execution: jobExecutionFixture(),
    historicalRecovery: historicalRecoveryFixture(),
    steps: [stepFixture()],
  })

  assert.equal(page.items[0]?.jobType, 'HISTORICAL_MONTH_RECOVERY')
  assert.equal(page.items[0]?.effectiveStatus, 'COMPLETED_WITH_WARNINGS')
  assert.equal(current.items[0]?.startedAt, null)
  assert.equal(detail.steps[0]?.metrics.failedTaskCount, 1)
  assert.equal(page.items[0]?.metrics.failedTaskCount, 1)
  assert.equal(detail.historicalRecovery?.statusCounts.SOURCE_INCOMPLETE, 2)
  assert.equal(page.items[0]?.metricsAvailable, true)
  assert.equal(Object.hasOwn(page.items[0] ?? {}, 'removedLegacyField'), false)
  assert.equal(Object.hasOwn(page.pagination, 'removedLegacyPageField'), false)
})

test('common Job parser keeps effective warning display-only and accepts future Job types', () => {
  const futureJob = parseAdminJobExecutionPage({
    items: [{ ...jobExecutionFixture(), jobType: 'FUTURE_JOB_TYPE' }],
    pagination: paginationFixture(),
  })
  assert.equal(futureJob.items[0]?.jobType, 'FUTURE_JOB_TYPE')

  assert.throws(
    () => parseAdminJobExecutionPage({
      items: [{ ...jobExecutionFixture(), status: 'COMPLETED_WITH_WARNINGS' }],
      pagination: paginationFixture(),
    }),
    /Invalid job execution status/,
  )
})

test('common Job parsers preserve metrics read failures without changing execution status', () => {
  const page = parseAdminJobExecutionPage({
    items: [{
      ...jobExecutionFixture(),
      metricsAvailable: false,
      metricsErrorCode: 'EXECUTION_CONTEXT_UNREADABLE',
    }],
    pagination: paginationFixture(),
  })
  const detail = parseAdminJobExecutionDetail({
    dailyExecution: null,
    execution: jobExecutionFixture(),
    historicalRecovery: null,
    steps: [{
      ...stepFixture(),
      metrics: {},
      metricsAvailable: false,
      metricsErrorCode: 'EXECUTION_CONTEXT_UNREADABLE',
    }],
  })

  assert.equal(page.items[0]?.status, 'COMPLETED')
  assert.equal(page.items[0]?.metricsAvailable, false)
  assert.equal(page.items[0]?.metricsErrorCode, 'EXECUTION_CONTEXT_UNREADABLE')
  assert.deepEqual(detail.steps[0]?.metrics, {})
  assert.equal(detail.steps[0]?.metricsAvailable, false)
  assert.equal(detail.steps[0]?.metricsErrorCode, 'EXECUTION_CONTEXT_UNREADABLE')

  assert.throws(
    () => parseAdminJobExecutionPage({
      items: [{ ...jobExecutionFixture(), metricsErrorCode: 'UNKNOWN_ERROR' }],
      pagination: paginationFixture(),
    }),
    /Invalid job execution metricsErrorCode/,
  )
})

test('historical recovery task parser validates server pagination and task fields', () => {
  const page = parseAdminHistoricalRecoveryTaskPage({
    items: [historicalTaskFixture()],
    pagination: paginationFixture(),
    targetMonth: '2018-02',
  })

  assert.equal(page.targetMonth, '2018-02')
  assert.equal(page.items[0]?.status, 'SOURCE_INCOMPLETE')
  assert.equal(page.items[0]?.pipelineAttemptCount, 2)
  assert.equal(page.items[0]?.errorMessage, 'source ZIP missing')
})

test('common Job APIs send server-side filters and historical targetMonth', async () => {
  const originalFetch = globalThis.fetch
  const requestedUrls: string[] = []
  globalThis.fetch = async (input) => {
    const url = String(input)
    requestedUrls.push(url)
    if (url.endsWith('/job-executions/current')) {
      return Response.json({ items: [] })
    }
    if (url.endsWith('/job-executions/77')) {
      return Response.json({
        dailyExecution: null,
        execution: jobExecutionFixture(),
        historicalRecovery: historicalRecoveryFixture(),
        steps: [stepFixture()],
      })
    }
    if (url.endsWith('/historical-recovery/tasks/9')) {
      return Response.json(historicalTaskFixture())
    }
    if (url.includes('/historical-recovery/tasks?')) {
      return Response.json({
        items: [historicalTaskFixture()],
        pagination: paginationFixture(),
        targetMonth: '2018-02',
      })
    }
    return Response.json({ items: [jobExecutionFixture()], pagination: paginationFixture() })
  }

  try {
    await getAdminJobExecutions({
      executedOn: '2026-08-20',
      jobName: 'runHistoricalMonthRecoveryJob',
      page: 2,
      size: 20,
      status: 'COMPLETED',
    })
    await getAdminCurrentJobExecutions()
    await getAdminJobExecution(77)
    await getAdminHistoricalRecoveryTasks({
      marketType: 'SPOT',
      page: 1,
      query: 'BCC',
      size: 50,
      status: 'FAILED',
      targetMonth: '2018-02',
    })
    await getAdminHistoricalRecoveryTask(9)

    assert.match(requestedUrls[0] ?? '', /job-executions\?executedOn=2026-08-20&jobName=runHistoricalMonthRecoveryJob&page=2&size=20&status=COMPLETED$/)
    assert.match(requestedUrls[1] ?? '', /job-executions\/current$/)
    assert.match(requestedUrls[2] ?? '', /job-executions\/77$/)
    assert.match(requestedUrls[3] ?? '', /historical-recovery\/tasks\?marketType=SPOT&page=1&query=BCC&size=50&status=FAILED&targetMonth=2018-02$/)
    assert.match(requestedUrls[4] ?? '', /historical-recovery\/tasks\/9$/)
    assert.ok(requestedUrls.every((url) => !url.includes('COMPLETED_WITH_WARNINGS')))
  } finally {
    globalThis.fetch = originalFetch
  }
})

function jobExecutionFixture() {
  return {
    executionId: 77,
    jobName: 'runHistoricalMonthRecoveryJob',
    jobType: 'HISTORICAL_MONTH_RECOVERY',
    category: 'RECOVERY',
    triggerType: 'MANUAL',
    status: 'COMPLETED',
    effectiveStatus: 'COMPLETED_WITH_WARNINGS',
    createdAt: '2026-08-20T01:00:00Z',
    startedAt: null,
    completedAt: '2026-08-20T01:10:00Z',
    lastUpdatedAt: '2026-08-20T01:10:00Z',
    durationMs: null,
    stepCount: 1,
    completedStepCount: 1,
    currentStepName: null,
    readCount: 10,
    writeCount: 9,
    filterCount: 1,
    skipCount: 0,
    metrics: { completedTaskCount: 8, failedTaskCount: 1 },
    exitCode: 'COMPLETED',
    exitMessage: null,
    metricsAvailable: true,
    metricsErrorCode: null,
    parameters: { targetMonth: '2018-02' },
  }
}

function stepFixture() {
  return {
    stepExecutionId: 88,
    stepName: 'recoverHistoricalMonthStep',
    status: 'COMPLETED',
    startedAt: '2026-08-20T01:00:00Z',
    completedAt: '2026-08-20T01:10:00Z',
    lastUpdatedAt: '2026-08-20T01:10:00Z',
    durationMs: 600_000,
    commitCount: 1,
    rollbackCount: 0,
    readCount: 10,
    writeCount: 9,
    filterCount: 1,
    skipCount: 0,
    exitCode: 'COMPLETED',
    exitMessage: null,
    metrics: { failedTaskCount: 1 },
    metricsAvailable: true,
    metricsErrorCode: null,
  }
}

function historicalRecoveryFixture() {
  return {
    scope: 'CURRENT_TARGET_MONTH_STATE',
    targetMonth: '2018-02',
    taskCount: 10,
    statusCounts: { COMPLETED: 8, SOURCE_INCOMPLETE: 2 },
    expectedFileCount: 30,
    availableFileCount: 28,
    importedFileCount: 28,
    failedFileCount: 0,
    sourceCandleRowCount: 1000,
    aggregatedRowCount: 500,
    generatedFeatureCount: 100,
    affectedFeatureCount: 100,
    skippedFeatureCount: 0,
    lastUpdatedAt: '2026-08-20T01:10:00Z',
  }
}

function historicalTaskFixture() {
  return {
    taskId: 9,
    targetMonth: '2018-02',
    marketType: 'SPOT',
    symbol: 'BCCUSDT',
    status: 'SOURCE_INCOMPLETE',
    expectedFileCount: 3,
    availableFileCount: 2,
    importedFileCount: 2,
    failedFileCount: 0,
    sourceCandleRowCount: 100,
    aggregatedRowCount: 50,
    generatedFeatureCount: 10,
    affectedFeatureCount: 10,
    skippedFeatureCount: 0,
    pipelineAttemptCount: 2,
    pipelineLeaseUntil: null,
    ingestionCompletedAt: '2026-08-20T01:02:00Z',
    aggregationCompletedAt: '2026-08-20T01:04:00Z',
    featureCompletedAt: '2026-08-20T01:05:00Z',
    completedAt: null,
    failedAt: null,
    failureStage: 'SOURCE_CHECK',
    errorMessage: 'source ZIP missing',
    createdAt: '2026-08-20T01:00:00Z',
    updatedAt: '2026-08-20T01:05:00Z',
  }
}

function paginationFixture() {
  return { page: 1, size: 20, totalElements: 1, totalPages: 1 }
}
