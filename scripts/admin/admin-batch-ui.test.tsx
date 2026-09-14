// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type {
  AdminBatchExecutionPage,
  AdminBatchManualRequestPage,
  AdminBatchManualRequestSummary,
  AdminBatchSymbolRunDetail,
  AdminJobExecutionDetail,
  AdminJobExecutionPage,
  AdminBatchSymbolRunPage,
  AdminSymbolLifecyclePage,
} from '../../src/modules/admin/batch/api/adminBatch.ts'
import {
  LifecycleSummary,
  LifecycleTable,
} from '../../src/modules/admin/batch/components/AdminBatchLifecycle.tsx'
import {
  SymbolRunDetail,
  SymbolRunTable,
} from '../../src/modules/admin/batch/components/AdminBatchRunComponents.tsx'
import { ManualExecutionForm } from '../../src/modules/admin/batch/components/AdminBatchManualExecutionForm.tsx'
import { AdminBatchManualExecution } from '../../src/modules/admin/batch/components/AdminBatchManualExecution.tsx'
import { AdminBatchHistoricalRecovery } from '../../src/modules/admin/batch/components/AdminBatchHistoricalRecovery.tsx'
import { BatchExecutionList } from '../../src/modules/admin/batch/components/AdminBatchExecutions.tsx'
import {
  OperationalMetricGrid,
  OperationalMetricSummary,
} from '../../src/modules/admin/batch/components/AdminBatchJobMetrics.tsx'
import { AdminBatchJobExecutionDetail } from '../../src/modules/admin/batch/components/AdminBatchJobExecutionDetail.tsx'
import { AdminBatchJobExecutionView } from '../../src/modules/admin/batch/components/AdminBatchJobExecutionView.tsx'
import { useAdminBatchExecutions } from '../../src/modules/admin/batch/model/useAdminBatchExecutions.ts'
import { useAdminBatchJobExecutions } from '../../src/modules/admin/batch/model/useAdminBatchJobExecutions.ts'
import { useAdminBatchManualRequests } from '../../src/modules/admin/batch/model/useAdminBatchManualRequests.ts'
import { useAdminHistoricalRecoveryTasks } from '../../src/modules/admin/batch/model/useAdminHistoricalRecoveryTasks.ts'
import { useAdminBatchRuns } from '../../src/modules/admin/batch/model/useAdminBatchRuns.ts'

const apiMocks = vi.hoisted(() => ({
  getAdminBatchCurrentExecution: vi.fn(),
  getAdminBatchExecutions: vi.fn(),
  getAdminBatchRuns: vi.fn(),
  getAdminCurrentJobExecutions: vi.fn(),
  getAdminHistoricalRecoveryTask: vi.fn(),
  getAdminHistoricalRecoveryTasks: vi.fn(),
  getAdminJobExecution: vi.fn(),
  getAdminJobExecutions: vi.fn(),
  getAdminBatchManualRequest: vi.fn(),
  getAdminBatchManualRequests: vi.fn(),
}))

vi.mock('../../src/modules/admin/batch/api/adminBatch.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/modules/admin/batch/api/adminBatch.ts')>(),
  getAdminBatchCurrentExecution: apiMocks.getAdminBatchCurrentExecution,
  getAdminBatchExecutions: apiMocks.getAdminBatchExecutions,
  getAdminBatchRuns: apiMocks.getAdminBatchRuns,
  getAdminCurrentJobExecutions: apiMocks.getAdminCurrentJobExecutions,
  getAdminHistoricalRecoveryTask: apiMocks.getAdminHistoricalRecoveryTask,
  getAdminHistoricalRecoveryTasks: apiMocks.getAdminHistoricalRecoveryTasks,
  getAdminJobExecution: apiMocks.getAdminJobExecution,
  getAdminJobExecutions: apiMocks.getAdminJobExecutions,
  getAdminBatchManualRequest: apiMocks.getAdminBatchManualRequest,
  getAdminBatchManualRequests: apiMocks.getAdminBatchManualRequests,
}))

const executionPage: AdminBatchExecutionPage = {
  items: [],
  pagination: { page: 1, size: 20, totalElements: 0, totalPages: 0 },
}

const jobExecutionPage: AdminJobExecutionPage = {
  items: [{
    executionId: 77,
    jobName: 'runHistoricalMonthRecoveryJob',
    jobType: 'HISTORICAL_MONTH_RECOVERY',
    category: 'RECOVERY',
    triggerType: 'MANUAL',
    status: 'STARTED',
    effectiveStatus: 'STARTED',
    createdAt: '2026-08-20T01:00:00Z',
    startedAt: '2026-08-20T01:00:00Z',
    completedAt: null,
    lastUpdatedAt: '2026-08-20T01:01:00Z',
    durationMs: null,
    stepCount: 1,
    completedStepCount: 0,
    currentStepName: 'recoverHistoricalMonthStep',
    readCount: 10,
    writeCount: 9,
    filterCount: 1,
    skipCount: 0,
    metrics: {
      completedTaskCount: 1,
      sourceCandleRowCount: 100,
      generatedFeatureCount: 10,
    },
    exitCode: null,
    exitMessage: null,
    metricsAvailable: true,
    metricsErrorCode: null,
    parameters: { targetMonth: '2018-02' },
  }],
  pagination: { page: 1, size: 20, totalElements: 1, totalPages: 1 },
}

const jobExecutionDetail: AdminJobExecutionDetail = {
  execution: jobExecutionPage.items[0]!,
  steps: [],
  dailyExecution: null,
  historicalRecovery: {
    scope: 'CURRENT_TARGET_MONTH_STATE',
    targetMonth: '2018-02',
    taskCount: 1,
    statusCounts: { PENDING: 1 },
    expectedFileCount: 3,
    availableFileCount: 2,
    importedFileCount: 2,
    failedFileCount: 0,
    sourceCandleRowCount: 100,
    aggregatedRowCount: 50,
    generatedFeatureCount: 10,
    affectedFeatureCount: 10,
    skippedFeatureCount: 0,
    lastUpdatedAt: '2026-08-20T01:01:00Z',
  },
}

const manualRequest: AdminBatchManualRequestSummary = {
  requestId: 15,
  periodType: 'DAILY',
  targetDay: '2026-08-12',
  marketTypes: ['SPOT', 'USD_M_FUTURES'],
  symbolSelectionMode: 'ALL',
  symbols: [],
  sourceIntervals: ['5m', '1h', '1d'],
  generatedIntervals: ['5m', '15m', '30m', '1h', '2h', '4h', '6h', '8h', '12h', '1d', '3d', '1w'],
  quoteAssets: ['USDT'],
  status: 'COMPLETED_WITH_WARNINGS',
  requestedByEmail: 'admin@example.com',
  reason: null,
  errorMessage: null,
  launchMode: 'SYSTEMD_RUN',
  launchMessage: null,
  createdAt: '2026-08-29T08:08:00Z',
  launchRequestedAt: '2026-08-29T08:08:01Z',
  startedAt: '2026-08-29T08:08:02Z',
  completedAt: '2026-08-29T08:12:00Z',
}

const manualRequestPage: AdminBatchManualRequestPage = {
  items: [manualRequest],
  pagination: { page: 1, size: 10, totalElements: 15, totalPages: 2 },
}

const identityTranslator = ((key: string) => key) as import('../../src/shared/types.ts').Translator
const adminFormatters = {
  formatDateTime: (value: string | null | undefined) => value ?? '-',
  formatDetailDateTime: (value: string | null | undefined) => value
    ? ['2026. 8. 20.', '오후 12:00'] as const
    : ['-', null] as const,
  formatDuration: (value: number | null | undefined) => value == null ? '-' : `${value}ms`,
  formatLifecycleDateTime: (value: string | null | undefined) => value ?? '-',
  formatNumber: (value: number | null | undefined) => String(value ?? '-'),
}

beforeEach(() => {
  apiMocks.getAdminBatchCurrentExecution.mockReset()
  apiMocks.getAdminBatchExecutions.mockReset()
  apiMocks.getAdminBatchRuns.mockReset()
  apiMocks.getAdminCurrentJobExecutions.mockReset()
  apiMocks.getAdminHistoricalRecoveryTask.mockReset()
  apiMocks.getAdminHistoricalRecoveryTasks.mockReset()
  apiMocks.getAdminJobExecution.mockReset()
  apiMocks.getAdminJobExecutions.mockReset()
  apiMocks.getAdminBatchManualRequest.mockReset()
  apiMocks.getAdminBatchManualRequests.mockReset()
  apiMocks.getAdminBatchCurrentExecution.mockResolvedValue({ execution: null })
  apiMocks.getAdminBatchExecutions.mockResolvedValue(executionPage)
  apiMocks.getAdminBatchRuns.mockResolvedValue({
    items: [],
    pagination: { page: 1, size: 20, totalElements: 0, totalPages: 0 },
  })
  apiMocks.getAdminCurrentJobExecutions.mockResolvedValue({ items: jobExecutionPage.items })
  apiMocks.getAdminJobExecution.mockResolvedValue(jobExecutionDetail)
  apiMocks.getAdminJobExecutions.mockResolvedValue(jobExecutionPage)
  apiMocks.getAdminBatchManualRequest.mockResolvedValue(manualRequest)
  apiMocks.getAdminBatchManualRequests.mockResolvedValue(manualRequestPage)
  apiMocks.getAdminHistoricalRecoveryTasks.mockResolvedValue({
    items: [],
    pagination: { page: 1, size: 50, totalElements: 0, totalPages: 0 },
    targetMonth: '2018-02',
  })
  apiMocks.getAdminHistoricalRecoveryTask.mockResolvedValue(null)
})

afterEach(cleanup)

describe('admin batch interactions', () => {
  test('all-Job hook loads current and history independently and applies server filters', async () => {
    const { result } = renderHook(() => useAdminBatchJobExecutions(true))

    await waitFor(() => expect(result.current.jobExecutions.data).toBe(jobExecutionPage))
    await waitFor(() => expect(result.current.currentJobExecutions.data?.items).toHaveLength(1))
    expect(apiMocks.getAdminJobExecutions).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, size: 20, status: '' }),
      expect.any(AbortSignal),
    )

    act(() => result.current.setJobExecutionStatus('FAILED'))
    await waitFor(() => expect(apiMocks.getAdminJobExecutions).toHaveBeenCalledTimes(2))
    expect(apiMocks.getAdminJobExecutions).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, status: 'FAILED' }),
      expect.any(AbortSignal),
    )

    act(() => result.current.selectJobExecution(77, 'history'))
    await waitFor(() => expect(result.current.selectedJobExecution.data).toBe(jobExecutionDetail))
    expect(result.current.selectedJobExecutionSource).toBe('history')
  })

  test('all-Job detail reloads when the same execution moves between current and history sections', async () => {
    const { result } = renderHook(() => useAdminBatchJobExecutions(true))

    await waitFor(() => expect(result.current.currentJobExecutions.data?.items).toHaveLength(1))
    act(() => result.current.selectJobExecution(77, 'current'))
    await waitFor(() => expect(result.current.selectedJobExecution.data).toBe(jobExecutionDetail))

    act(() => result.current.selectJobExecution(77, 'history'))
    await waitFor(() => expect(apiMocks.getAdminJobExecution).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(result.current.selectedJobExecution.loading).toBe(false))
    expect(result.current.selectedJobExecutionSource).toBe('history')
  })

  test('historical recovery hook starts from the execution month and resets server pagination on month change', async () => {
    const { result } = renderHook(() => useAdminHistoricalRecoveryTasks(true, '2018-02'))

    await waitFor(() => expect(apiMocks.getAdminHistoricalRecoveryTasks).toHaveBeenCalledTimes(1))
    expect(apiMocks.getAdminHistoricalRecoveryTasks).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, size: 50, targetMonth: '2018-02' }),
      expect.any(AbortSignal),
    )

    act(() => result.current.setHistoricalRecoveryTargetMonth('2018-03'))
    await waitFor(() => expect(apiMocks.getAdminHistoricalRecoveryTasks).toHaveBeenCalledTimes(2))
    expect(result.current.historicalRecoveryTargetMonth).toBe('2018-03')
    expect(apiMocks.getAdminHistoricalRecoveryTasks).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, targetMonth: '2018-03' }),
      expect.any(AbortSignal),
    )
  })

  test('all-Job view renders an empty current state as a neutral badge', async () => {
    apiMocks.getAdminCurrentJobExecutions.mockResolvedValueOnce({ items: [] })

    function Harness() {
      const jobs = useAdminBatchJobExecutions(true)
      const historical = useAdminHistoricalRecoveryTasks(false, '')
      return (
        <AdminBatchJobExecutionView
          formatters={adminFormatters}
          historical={historical}
          jobs={jobs}
          onOpenTargetDay={vi.fn()}
          t={identityTranslator}
        />
      )
    }

    render(<Harness />)
    expect(await screen.findByText('adminBatch.noCurrentJobs')).not.toBeNull()
  })

  test('all-Job list uses operational metrics without duplicating the Job aggregate in detail', async () => {
    apiMocks.getAdminJobExecution.mockResolvedValueOnce({
      ...jobExecutionDetail,
      steps: [{
        commitCount: 1,
        completedAt: '2026-08-20T01:10:00Z',
        durationMs: 600_000,
        exitCode: 'COMPLETED',
        exitMessage: null,
        filterCount: 0,
        lastUpdatedAt: '2026-08-20T01:10:00Z',
        metrics: jobExecutionPage.items[0]!.metrics,
        metricsAvailable: true,
        metricsErrorCode: null,
        readCount: 0,
        rollbackCount: 0,
        skipCount: 0,
        startedAt: '2026-08-20T01:00:00Z',
        status: 'COMPLETED',
        stepExecutionId: 88,
        stepName: 'recoverHistoricalMonthStep',
        writeCount: 0,
      }],
    })

    function Harness() {
      const jobs = useAdminBatchJobExecutions(true)
      const historical = useAdminHistoricalRecoveryTasks(false, '')
      return (
        <AdminBatchJobExecutionView
          formatters={adminFormatters}
          historical={historical}
          jobs={jobs}
          onOpenTargetDay={vi.fn()}
          t={identityTranslator}
        />
      )
    }

    const user = userEvent.setup()
    render(<Harness />)
    const cards = await screen.findAllByRole('button', { name: /runHistoricalMonthRecoveryJob/ })
    const historyCard = cards.at(-1)!

    expect(screen.getAllByText('adminBatch.metric.completedTaskCount').length).toBeGreaterThan(0)
    expect(screen.getAllByText('adminBatch.metric.sourceCandleRowCount').length).toBeGreaterThan(0)
    expect(screen.queryByText('adminBatch.readCount')).toBeNull()
    expect(screen.queryByText('adminBatch.writeCount')).toBeNull()
    expect(screen.queryByText('adminBatch.filterCount')).toBeNull()
    expect(screen.queryByText('adminBatch.skipCount')).toBeNull()
    expect(within(historyCard).getByText('2026-08-20T01:00:00Z')).not.toBeNull()
    expect(within(historyCard).getAllByText('2026. 8. 20.')).toHaveLength(2)
    expect(within(historyCard).getAllByText('오후 12:00')).toHaveLength(2)

    await user.click(historyCard)
    expect(await screen.findByText('adminBatch.stepMetrics')).not.toBeNull()
    expect(screen.queryByText('adminBatch.operationalMetrics')).toBeNull()
    expect(screen.getAllByText('adminBatch.metric.generatedFeatureCount').length).toBeGreaterThan(0)
    expect(screen.getAllByText('2026. 8. 20.').length).toBeGreaterThanOrEqual(3)
    expect(screen.getAllByText('오후 12:00').length).toBeGreaterThanOrEqual(3)
    expect(screen.queryByText('adminBatch.readCount')).toBeNull()

    const stepName = screen.getAllByText('recoverHistoricalMonthStep')
      .find((node) => node.tagName === 'STRONG')!
    const stepCard = stepName.closest('article')!
    expect(Array.from(stepCard.querySelector('dl')!.querySelectorAll('dt'), (node) => node.textContent))
      .toEqual([
        'adminBatch.duration',
        'adminBatch.commitCount',
        'adminBatch.rollbackCount',
        'adminBatch.lastUpdatedAt',
        'adminBatch.exitResult',
      ])
  })

  test('step metrics group run, symbol, file, and row/feature totals into horizontal rows', () => {
    const rendered = render(
      <OperationalMetricGrid
        emptyLabel="empty"
        formatNumber={(value) => String(value ?? '-')}
        metrics={{
          aggregatedRowCount: 300,
          affectedFeatureCount: 100,
          completedRunCount: 1,
          completedSymbolCount: 10,
          expectedFileCount: 30,
          failedRunCount: 0,
          generatedFeatureCount: 80,
          importedFileCount: 29,
          plannedRunCount: 1,
          sourceCandleRowCount: 1_000,
        }}
        t={identityTranslator}
      />,
    )

    const groups = Array.from(rendered.container.querySelectorAll('section'))
    expect(groups.map((group) => group.querySelector('h5')?.textContent)).toEqual([
      'adminBatch.metricGroup.runs',
      'adminBatch.metricGroup.symbols',
      'adminBatch.metricGroup.files',
      'adminBatch.metricGroup.rows',
    ])
    expect(Array.from(groups[0]!.querySelectorAll('dt'), (node) => node.textContent)).toEqual([
      'adminBatch.metric.plannedRunCount',
      'adminBatch.metric.completedRunCount',
      'adminBatch.metric.failedRunCount',
    ])
    expect(Array.from(groups[2]!.querySelectorAll('dt'), (node) => node.textContent)).toEqual([
      'adminBatch.metric.expectedFileCount',
      'adminBatch.metric.importedFileCount',
    ])
    expect(Array.from(groups[3]!.querySelectorAll('dt'), (node) => node.textContent)).toEqual([
      'adminBatch.metric.sourceCandleRowCount',
      'adminBatch.metric.aggregatedRowCount',
      'adminBatch.metric.generatedFeatureCount',
      'adminBatch.metric.affectedFeatureCount',
      'adminBatch.totalProcessedRows',
    ])
    expect(groups[3]!.querySelectorAll('dd')[4]!.textContent).toBe('1400')

    rendered.rerender(
      <OperationalMetricGrid
        emptyLabel="empty"
        formatNumber={(value) => String(value ?? '-')}
        metrics={{
          affectedFeatureCount: 100,
          aggregatedRowCount: 300,
          sourceCandleRowCount: 1_000,
          totalProcessedRowCount: 9_999,
        }}
        t={identityTranslator}
      />,
    )
    expect(screen.getByText('adminBatch.totalProcessedRows').nextElementSibling?.textContent)
      .toBe('9999')
  })

  test('Job overview keeps planned, completed, and failed throughput adjacent', () => {
    const rendered = render(
      <dl>
        <OperationalMetricSummary
          formatNumber={(value) => String(value ?? '-')}
          metrics={{
            completedRunCount: 8,
            completedSymbolCount: 80,
            failedRunCount: 1,
            generatedFeatureCount: 100,
            plannedRunCount: 10,
          }}
          t={identityTranslator}
        />
      </dl>,
    )

    expect(Array.from(rendered.container.querySelectorAll('dt'), (node) => node.textContent))
      .toEqual([
        'adminBatch.metric.plannedRunCount',
        'adminBatch.metric.completedRunCount',
        'adminBatch.metric.failedRunCount',
        'adminBatch.metric.completedSymbolCount',
        'adminBatch.metric.generatedFeatureCount',
      ])
  })

  test('all-Job detail renders warning status and keeps server error text inert', async () => {
    const warningExecution = {
      ...jobExecutionPage.items[0]!,
      effectiveStatus: 'COMPLETED_WITH_WARNINGS' as const,
      exitMessage: '<b>unsafe</b>',
      metricsAvailable: false,
      metricsErrorCode: 'EXECUTION_CONTEXT_UNREADABLE' as const,
    }
    apiMocks.getAdminCurrentJobExecutions.mockResolvedValueOnce({ items: [warningExecution] })
    apiMocks.getAdminJobExecutions.mockResolvedValueOnce({
      ...jobExecutionPage,
      items: [warningExecution],
    })
    apiMocks.getAdminJobExecution.mockResolvedValueOnce({
      ...jobExecutionDetail,
      execution: warningExecution,
      steps: [{
        commitCount: 1,
        completedAt: '2026-08-20T01:10:00Z',
        durationMs: 600_000,
        exitCode: 'COMPLETED',
        exitMessage: null,
        filterCount: 0,
        lastUpdatedAt: '2026-08-20T01:10:00Z',
        metrics: {},
        metricsAvailable: false,
        metricsErrorCode: 'EXECUTION_CONTEXT_UNREADABLE',
        readCount: 10,
        rollbackCount: 0,
        skipCount: 0,
        startedAt: '2026-08-20T01:00:00Z',
        status: 'COMPLETED',
        stepExecutionId: 88,
        stepName: 'recoverHistoricalMonthStep',
        writeCount: 10,
      }],
    })

    function Harness() {
      const jobs = useAdminBatchJobExecutions(true)
      const historical = useAdminHistoricalRecoveryTasks(
        jobs.selectedJobExecution.data?.historicalRecovery != null,
        jobs.selectedJobExecution.data?.historicalRecovery?.targetMonth ?? '',
      )
      return (
        <AdminBatchJobExecutionView
          formatters={adminFormatters}
          historical={historical}
          jobs={jobs}
          onOpenTargetDay={vi.fn()}
          t={identityTranslator}
        />
      )
    }

    const user = userEvent.setup()
    render(<Harness />)
    const cards = await screen.findAllByRole('button', { name: /runHistoricalMonthRecoveryJob/ })
    await user.click(cards.at(-1)!)

    expect(await screen.findByText('adminBatch.historicalRecovery')).not.toBeNull()
    expect(screen.getAllByText('COMPLETED_WITH_WARNINGS').length).toBeGreaterThan(0)
    expect(screen.getAllByText('adminBatch.metricsUnavailableDescription').length)
      .toBeGreaterThanOrEqual(3)
    expect(screen.getAllByText('EXECUTION_CONTEXT_UNREADABLE').length).toBeGreaterThan(0)
    const errorText = screen.getByText('<b>unsafe</b>')
    expect(errorText.tagName).toBe('DD')
    expect(errorText.querySelector('b')).toBeNull()
  })

  test('historical recovery month change clears the visible symbol query draft', async () => {
    function Harness() {
      const controller = useAdminHistoricalRecoveryTasks(true, '2018-02')
      return (
        <AdminBatchHistoricalRecovery
          controller={controller}
          formatters={adminFormatters}
          snapshot={jobExecutionDetail.historicalRecovery!}
          t={identityTranslator}
        />
      )
    }

    const user = userEvent.setup()
    render(<Harness />)
    const query = screen.getByLabelText('adminBatch.symbolQuery') as HTMLInputElement
    await user.type(query, 'BTC')
    expect(query.value).toBe('BTC')

    fireEvent.change(screen.getByLabelText('adminBatch.targetMonth'), {
      target: { value: '2018-03' },
    })
    await waitFor(() => expect(
      (screen.getByLabelText('adminBatch.symbolQuery') as HTMLInputElement).value,
    ).toBe(''))
  })

  test('Job detail branches daily executions and generic Jobs without mixing domain panels', async () => {
    const onOpenTargetDay = vi.fn()
    const dailyDetail: AdminJobExecutionDetail = {
      ...jobExecutionDetail,
      dailyExecution: {
        batchExecutionId: 12,
        completedAt: '2026-08-20T01:10:00Z',
        completedTargetCount: 2,
        currentStage: null,
        currentTargetDay: null,
        durationMs: 600_000,
        manualRequestId: null,
        plannedTargetCount: 2,
        scopeKey: 'BINANCE|SPOT|ALL|USDT|1d',
        startedAt: '2026-08-20T01:00:00Z',
        status: 'COMPLETED',
        targets: [
          {
            completedAt: '2026-08-20T01:10:00Z',
            durationMs: 600_000,
            runId: 9,
            selectionReason: 'REQUESTED',
            startedAt: '2026-08-20T01:00:00Z',
            status: 'COMPLETED',
            targetDay: '2026-08-19',
          },
          {
            completedAt: '2026-08-20T01:20:00Z',
            durationMs: 600_000,
            runId: 10,
            selectionReason: 'BACKLOG',
            startedAt: '2026-08-20T01:10:00Z',
            status: 'COMPLETED',
            targetDay: '2026-08-18',
          },
        ],
        triggerType: 'AUTOMATIC',
      },
      historicalRecovery: null,
    }

    function DetailHarness({ detail }: { detail: AdminJobExecutionDetail }) {
      const historical = useAdminHistoricalRecoveryTasks(false, '')
      return (
        <AdminBatchJobExecutionDetail
          detail={detail}
          formatters={adminFormatters}
          historical={historical}
          onOpenTargetDay={onOpenTargetDay}
          t={identityTranslator}
        />
      )
    }

    const user = userEvent.setup()
    const rendered = render(<DetailHarness detail={dailyDetail} />)
    expect(screen.getByText('adminBatch.dailyJobDetail')).not.toBeNull()
    expect(screen.queryByText('adminBatch.historicalRecovery')).toBeNull()
    const targetDayButtons = screen.getAllByRole('button', { name: 'adminBatch.openTargetDay' })
    expect(targetDayButtons).toHaveLength(2)
    await user.click(targetDayButtons[1])
    expect(onOpenTargetDay).toHaveBeenCalledWith('2026-08-18')

    rendered.rerender(<DetailHarness detail={{
      ...jobExecutionDetail,
      dailyExecution: null,
      historicalRecovery: null,
    }} />)
    expect(screen.getByText('adminBatch.stepResults')).not.toBeNull()
    expect(screen.queryByText('adminBatch.dailyJobDetail')).toBeNull()
    expect(screen.queryByText('adminBatch.historicalRecovery')).toBeNull()
  })

  test('expanded daily Job shows its UTC target-day range directly below the Job type', async () => {
    const dailyJob = {
      ...jobExecutionPage.items[0]!,
      category: 'PIPELINE' as const,
      effectiveStatus: 'COMPLETED' as const,
      jobName: 'runManualDailyMarketDataPipelineJob',
      jobType: 'MANUAL_DAILY_PIPELINE' as const,
      status: 'COMPLETED' as const,
    }
    const targets = ['2026-08-27', '2026-08-25', '2026-08-26'].map((targetDay, index) => ({
      completedAt: '2026-08-28T01:10:00Z',
      durationMs: 600_000,
      runId: 20 + index,
      selectionReason: 'REQUESTED' as const,
      startedAt: '2026-08-28T01:00:00Z',
      status: 'COMPLETED' as const,
      targetDay,
    }))
    apiMocks.getAdminCurrentJobExecutions.mockResolvedValueOnce({ items: [] })
    apiMocks.getAdminJobExecutions.mockResolvedValueOnce({
      items: [dailyJob],
      pagination: { page: 1, size: 20, totalElements: 1, totalPages: 1 },
    })
    apiMocks.getAdminJobExecution.mockResolvedValueOnce({
      dailyExecution: {
        batchExecutionId: 12,
        completedAt: '2026-08-28T01:10:00Z',
        completedTargetCount: 3,
        currentStage: null,
        currentTargetDay: null,
        durationMs: 600_000,
        manualRequestId: 4,
        plannedTargetCount: 3,
        scopeKey: 'BINANCE|SPOT|ALL|USDT|1d',
        startedAt: '2026-08-28T01:00:00Z',
        status: 'COMPLETED',
        targets,
        triggerType: 'MANUAL',
      },
      execution: dailyJob,
      historicalRecovery: null,
      steps: [],
    })
    const targetDayTranslator = ((key: string) => ({
      'adminBatch.targetDayCountUnit': '일',
      'adminBatch.utcTargetDaySummaryLabel': 'UTC 대상일',
    })[key] ?? key) as import('../../src/shared/types.ts').Translator

    function Harness() {
      const jobs = useAdminBatchJobExecutions(true)
      const historical = useAdminHistoricalRecoveryTasks(false, '')
      return (
        <AdminBatchJobExecutionView
          formatters={adminFormatters}
          historical={historical}
          jobs={jobs}
          onOpenTargetDay={vi.fn()}
          t={targetDayTranslator}
        />
      )
    }

    const user = userEvent.setup()
    render(<Harness />)
    await user.click(await screen.findByRole('button', { name: /runManualDailyMarketDataPipelineJob/ }))

    const jobType = screen.getByText('MANUAL_DAILY_PIPELINE')
    await waitFor(() => expect(jobType.nextElementSibling?.textContent)
      .toBe('UTC 대상일 2026-08-25 ~ 2026-08-27 · 3일'))
  })

  test('selecting all execution dates twice preserves the loaded result and avoids a duplicate request', async () => {
    const { result } = renderHook(() => useAdminBatchExecutions(true))

    await waitFor(() => expect(result.current.executions.data).toBe(executionPage))
    expect(apiMocks.getAdminBatchExecutions).toHaveBeenCalledTimes(1)

    act(() => result.current.setExecutionDate(''))
    await waitFor(() => expect(apiMocks.getAdminBatchExecutions).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(result.current.executions.data).toBe(executionPage))

    act(() => result.current.setExecutionDate(''))

    expect(result.current.executions.data).toBe(executionPage)
    expect(result.current.executions.loading).toBe(false)
    expect(apiMocks.getAdminBatchExecutions).toHaveBeenCalledTimes(2)
  })

  test('actual execution rows keep status badges inside the same fixed grid column', () => {
    const execution = {
      batchExecutionId: 4,
      completedAt: '2026-08-29T03:40:00Z',
      completedTargetCount: 1,
      currentStage: null,
      currentTargetDay: null,
      durationMs: 240_000,
      manualRequestId: 4,
      plannedTargetCount: 1,
      scopeKey: 'BINANCE|SPOT|ALL|USDT|1d',
      startedAt: '2026-08-29T03:36:00Z',
      status: 'COMPLETED' as const,
      targets: [],
      triggerType: 'MANUAL' as const,
    }
    render(
      <BatchExecutionList
        data={{
          items: [execution, {
            ...execution,
            batchExecutionId: 3,
            status: 'FAILED',
          }],
          pagination: { page: 1, size: 20, totalElements: 2, totalPages: 1 },
        }}
        formatDateTime={(value) => value ?? '-'}
        formatDuration={(value) => String(value ?? '-')}
        formatNumber={(value) => String(value ?? '-')}
        onOpenManualRequest={vi.fn()}
        onOpenTargetDay={vi.fn()}
        t={identityTranslator}
      />,
    )

    for (const status of ['COMPLETED', 'FAILED']) {
      const statusColumn = screen.getByText(status).parentElement
      expect(statusColumn?.tagName).toBe('SPAN')
      expect(statusColumn?.className).toMatch(/executionStatus/)
    }
  })

  test('selecting all UTC target days twice preserves the loaded result and avoids a duplicate request', async () => {
    const { result } = renderHook(() => useAdminBatchRuns(true))

    await waitFor(() => expect(result.current.runs.data).not.toBeNull())
    expect(apiMocks.getAdminBatchRuns).toHaveBeenCalledTimes(1)

    act(() => result.current.setTargetDay(''))
    await waitFor(() => expect(apiMocks.getAdminBatchRuns).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(result.current.runs.loading).toBe(false))
    const allRuns = result.current.runs.data

    act(() => result.current.setTargetDay(''))

    expect(result.current.runs.data).toBe(allRuns)
    expect(result.current.runs.loading).toBe(false)
    expect(apiMocks.getAdminBatchRuns).toHaveBeenCalledTimes(2)
  })

  test('symbol detail renders immediately below its selected row and collapses on a second click', async () => {
    const user = userEvent.setup()
    const data = {
      items: [{
        id: 10,
        exchange: 'BINANCE',
        marketType: 'SPOT',
        symbol: 'BTCUSDT',
        displayName: 'BTC/USDT',
        status: 'COMPLETED',
        readyFileCount: 3,
        expectedFileCount: 3,
        failureStage: null,
        errorMessage: null,
        sourceCheckAttemptCount: 1,
        pipelineAttemptCount: 1,
        consecutivePipelineFailureCount: 0,
        pipelineFailureLimit: 3,
        retryExhaustedAt: null,
      }],
      pagination: { page: 1, size: 50, totalElements: 1, totalPages: 1 },
      runId: 1,
    } as AdminBatchSymbolRunPage

    function Harness() {
      const [selectedId, setSelectedId] = useState<number | null>(null)
      return (
        <SymbolRunTable
          data={data}
          detailContent={<div>선택 심볼 상세</div>}
          formatDateTime={(value) => value ?? '-'}
          formatNumber={(value) => String(value ?? '-')}
          onSelect={(id) => setSelectedId((current) => current === id ? null : id)}
          selectedId={selectedId}
          t={(key) => key}
        />
      )
    }

    render(<Harness />)
    const symbolButton = screen.getByRole('button', { name: /BTCUSDT/ })
    await user.click(symbolButton)

    const detail = screen.getByText('선택 심볼 상세')
    const detailRow = detail.closest('tr')
    expect(detailRow).not.toBeNull()
    expect(detailRow?.previousElementSibling).toBe(symbolButton.closest('tr'))

    await user.click(symbolButton)
    expect(screen.queryByText('선택 심볼 상세')).toBeNull()
  })

  test('symbol detail localizes vector generation and preserves nullable feature timings including zero', () => {
    const detail = {
      symbolRun: {
        exchange: 'BINANCE',
        marketType: 'SPOT',
        symbol: 'BTCUSDT',
        status: 'GENERATING_FEATURES',
        failureStage: null,
        errorMessage: null,
        sourceCheckAttemptCount: 1,
        pipelineAttemptCount: 1,
        consecutivePipelineFailureCount: 0,
        pipelineFailureLimit: 3,
        retryExhaustedAt: null,
        sourceCandleRowCount: 100,
        aggregatedRowCount: 200,
        generatedFeatureCount: 300,
        skippedFeatureCount: 10,
        totalProcessedRowCount: 600,
      } as AdminBatchSymbolRunDetail['symbolRun'],
      timeline: {
        ingestionStartedAt: null,
        ingestionCompletedAt: null,
        aggregationStartedAt: null,
        aggregationCompletedAt: null,
        featureStartedAt: '2026-08-20T01:00:00.000Z',
        featureCompletedAt: '2026-08-20T01:00:06.000Z',
        featurePreparationDurationMs: 0,
        featureQueueDurationMs: null,
        featureWriteDurationMs: 2_500,
      },
      expectedFiles: [],
    } satisfies AdminBatchSymbolRunDetail
    const koLabels: Record<string, string> = {
      'adminBatch.duration': '소요시간',
      'adminBatch.featureGeneration': '벡터 생성·저장',
      'adminBatch.featurePreparationDuration': '준비(조회·계산)',
      'adminBatch.featureQueueDuration': '저장 대기',
      'adminBatch.featureWriteDuration': '저장·커밋',
      'adminBatch.featureWriteDurationNotice': '저장·커밋 시간은 묶음 트랜잭션의 공유 시간이므로 종목별로 합산할 수 없습니다.',
      'adminBatch.measurementUnavailable': '측정값 없음',
    }
    const enLabels: Record<string, string> = {
      'adminBatch.duration': 'Duration',
      'adminBatch.featureGeneration': 'Vector generation & storage',
      'adminBatch.featurePreparationDuration': 'Preparation (read & compute)',
      'adminBatch.featureQueueDuration': 'Write queue',
      'adminBatch.featureWriteDuration': 'Write & commit',
      'adminBatch.featureWriteDurationNotice': 'Write & commit time is shared across a grouped transaction and must not be summed across symbols.',
      'adminBatch.measurementUnavailable': 'No measurement',
    }
    const view = (labels: Record<string, string>) => (
      <SymbolRunDetail
        detail={detail}
        formatDateTime={(value) => value ?? '측정값 없음'}
        formatDuration={(value) => value == null ? '-' : `${value}ms`}
        formatNumber={(value) => String(value ?? '-')}
        t={((key: string) => labels[key] ?? key) as import('../../src/shared/types.ts').Translator}
      />
    )

    const { rerender } = render(view(koLabels))

    expect(screen.getAllByText('벡터 생성·저장')).toHaveLength(2)
    expect(screen.getByText('소요시간: 6000ms')).not.toBeNull()
    expect(screen.getByText('준비(조회·계산): 0ms')).not.toBeNull()
    expect(screen.getByText('저장 대기: 측정값 없음')).not.toBeNull()
    expect(screen.getByText('저장·커밋: 2500ms')).not.toBeNull()
    expect(screen.getByText(koLabels['adminBatch.featureWriteDurationNotice']!)).not.toBeNull()

    rerender(view(enLabels))
    expect(screen.getAllByText('Vector generation & storage')).toHaveLength(2)
    expect(screen.getByText('Preparation (read & compute): 0ms')).not.toBeNull()
    expect(screen.getByText('Write queue: No measurement')).not.toBeNull()
    expect(screen.getByText('Write & commit: 2500ms')).not.toBeNull()
    expect(screen.getByText(enLabels['adminBatch.featureWriteDurationNotice']!)).not.toBeNull()
  })

  test('current symbols separate tradable and not-trading categories', async () => {
    const user = userEvent.setup()
    const onCategoryChange = vi.fn()
    const t = (key: Parameters<import('../../src/shared/types.ts').Translator>[0]) => ({
      'adminBatch.activeSymbols': '거래 가능',
      'adminBatch.allLifecycleStatuses': '전체',
      'adminBatch.notTradingSymbols': '비거래',
      'adminBatch.providerStatus': '거래소 상태',
      'adminBatch.reasonCode': '사유 코드',
      'adminBatch.unsupportedCandidates': '미지원 후보',
      'adminBatch.unsupportedCompleted': '미지원 확정',
    }[key] ?? key)
    const notTradingItems = (['BREAK', 'HALT', 'UNKNOWN'] as const).map((providerStatus, index) => ({
      symbolId: 20 + index,
      lifecycleCategory: 'NOT_TRADING' as const,
      exchange: 'BINANCE',
      marketType: 'SPOT',
      symbol: `${providerStatus}USDT`,
      displayName: `${providerStatus}/USDT`,
      status: providerStatus,
      providerStatus,
      missingObservationCount: 0,
      lastMissingObservationDate: null,
      firstSeenAt: '2026-08-01T00:00:00Z',
      lastSeenAt: '2026-08-18T00:00:00Z',
      statusObservedAt: '2026-08-19T00:00:00Z',
      reasonCode: 'PROVIDER_NOT_TRADING' as const,
    }))
    const data = {
      asOf: '2026-08-19T00:00:00Z',
      category: 'NOT_TRADING',
      items: notTradingItems,
      observationZone: 'Asia/Seoul',
      pagination: { page: 1, size: 50, totalElements: 3, totalPages: 1 },
    } satisfies AdminSymbolLifecyclePage

    render(
      <>
        <LifecycleSummary
          category="ALL"
          formatDateTime={(value) => value ?? '-'}
          formatNumber={(value) => String(value ?? '-')}
          onCategoryChange={onCategoryChange}
          state={{
            data: {
              activeSymbolCount: 10,
              asOf: data.asOf,
              notTradingSymbolCount: 3,
              observationZone: data.observationZone,
              unsupportedCandidateCount: 2,
              unsupportedCompletedCount: 1,
            },
            error: null,
            loading: false,
          }}
          t={t}
        />
        <LifecycleTable
          data={data}
          formatDateTime={(value) => value ?? '-'}
          formatNumber={(value) => String(value ?? '-')}
          t={t}
        />
      </>,
    )

    expect(screen.getByRole('button', { name: /전체\s*16/ })).not.toBeNull()
    expect(screen.getByRole('button', { name: /거래 가능\s*10/ })).not.toBeNull()
    const notTradingFilter = screen.getByRole('button', { name: /비거래\s*3/ })
    await user.click(notTradingFilter)
    expect(onCategoryChange).toHaveBeenCalledWith('NOT_TRADING')
    for (const providerStatus of ['BREAK', 'HALT', 'UNKNOWN']) {
      expect(screen.getByText(providerStatus).closest('li')?.dataset.lifecycleCategory)
        .toBe('NOT_TRADING')
    }
    expect(screen.getAllByText('PROVIDER_NOT_TRADING')).toHaveLength(3)
  })

  test('manual execution starts with all markets, intervals, and symbols and supports an explicit request', async () => {
    const user = userEvent.setup()
    const createRequest = vi.fn().mockResolvedValue(null)
    render(
      <ManualExecutionForm
        createRequest={createRequest}
        createdRequestId={null}
        submitError={null}
        submitting={false}
        t={(key) => key}
      />,
    )

    const choices = screen.getAllByRole('checkbox')
    expect(choices).toHaveLength(5)
    choices.forEach((choice) => expect((choice as HTMLInputElement).checked).toBe(true))
    expect((screen.getByRole('radio', {
      name: 'adminBatch.manualAllSymbols',
    }) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByText(/5m, 15m, 30m, 1h, 2h, 4h, 6h, 8h, 12h, 1d, 3d, 1w/))
      .not.toBeNull()
    expect((screen.getByPlaceholderText(
      'adminBatch.manualSymbolsPlaceholder',
    ) as HTMLTextAreaElement).disabled).toBe(true)
    expect(screen.getByText('adminBatch.manualAllSymbolsWarning')).not.toBeNull()

    const submit = screen.getByRole('button', { name: 'adminBatch.manualSubmit' })
    expect((submit as HTMLButtonElement).disabled).toBe(false)
    await user.click(submit)

    expect(createRequest).toHaveBeenCalledWith(expect.objectContaining({
      marketTypes: ['SPOT', 'USD_M_FUTURES'],
      reason: null,
      sourceIntervals: ['5m', '1h', '1d'],
      symbolSelectionMode: 'ALL',
      symbols: [],
    }))

    createRequest.mockClear()
    await user.click(screen.getByRole('radio', { name: 'adminBatch.manualExplicitSymbols' }))
    expect((submit as HTMLButtonElement).disabled).toBe(true)
    await user.type(screen.getByPlaceholderText('adminBatch.manualSymbolsPlaceholder'), 'ethusdt, BTCUSDT')
    expect((submit as HTMLButtonElement).disabled).toBe(false)
    await user.click(submit)
    expect(createRequest).toHaveBeenCalledWith(expect.objectContaining({
      symbolSelectionMode: 'EXPLICIT',
      symbols: ['BTCUSDT', 'ETHUSDT'],
    }))
  })

  test('manual request history uses ten-item pages and opens detail below the selected request card', async () => {
    function Harness() {
      const controller = useAdminBatchManualRequests(true)
      return (
        <AdminBatchManualExecution
          controller={controller}
          formatters={adminFormatters}
          t={identityTranslator}
        />
      )
    }

    const user = userEvent.setup()
    render(<Harness />)

    const requestCard = await screen.findByRole('button', { name: /#15/ })
    expect(apiMocks.getAdminBatchManualRequests).toHaveBeenCalledWith(
      { page: 1, size: 10 },
      expect.any(AbortSignal),
    )
    expect(screen.getByRole('navigation', { name: 'adminBatch.page' })).not.toBeNull()

    await user.click(requestCard)
    const detailHeading = await screen.findByRole('heading', {
      name: 'adminBatch.manualRequestDetail #15',
    })
    const detail = detailHeading.closest('section')
    expect(detail).not.toBeNull()
    expect(detail?.previousElementSibling).toBe(requestCard)
  })
})
