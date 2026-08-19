// @vitest-environment jsdom

import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import type {
  AdminBatchExecutionPage,
  AdminBatchSymbolRunPage,
  AdminSymbolLifecyclePage,
} from '../src/lib/api/adminBatch.ts'
import {
  LifecycleSummary,
  LifecycleTable,
} from '../src/features/adminBatch/components/AdminBatchLifecycle.tsx'
import { SymbolRunTable } from '../src/features/adminBatch/components/AdminBatchRunComponents.tsx'
import { ManualExecutionForm } from '../src/features/adminBatch/components/AdminBatchManualExecutionForm.tsx'
import { useAdminBatchExecutions } from '../src/features/adminBatch/useAdminBatchExecutions.ts'
import { useAdminBatchRuns } from '../src/features/adminBatch/useAdminBatchRuns.ts'

const apiMocks = vi.hoisted(() => ({
  getAdminBatchCurrentExecution: vi.fn(),
  getAdminBatchExecutions: vi.fn(),
  getAdminBatchRuns: vi.fn(),
}))

vi.mock('../src/lib/api/adminBatch.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../src/lib/api/adminBatch.ts')>(),
  getAdminBatchCurrentExecution: apiMocks.getAdminBatchCurrentExecution,
  getAdminBatchExecutions: apiMocks.getAdminBatchExecutions,
  getAdminBatchRuns: apiMocks.getAdminBatchRuns,
}))

const executionPage: AdminBatchExecutionPage = {
  items: [],
  pagination: { page: 1, size: 20, totalElements: 0, totalPages: 0 },
}

beforeEach(() => {
  apiMocks.getAdminBatchCurrentExecution.mockReset()
  apiMocks.getAdminBatchExecutions.mockReset()
  apiMocks.getAdminBatchRuns.mockReset()
  apiMocks.getAdminBatchCurrentExecution.mockResolvedValue({ execution: null })
  apiMocks.getAdminBatchExecutions.mockResolvedValue(executionPage)
  apiMocks.getAdminBatchRuns.mockResolvedValue({
    items: [],
    pagination: { page: 1, size: 20, totalElements: 0, totalPages: 0 },
  })
})

describe('admin batch interactions', () => {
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

  test('current symbols separate tradable and not-trading categories', async () => {
    const user = userEvent.setup()
    const onCategoryChange = vi.fn()
    const t = (key: Parameters<import('../src/types.ts').Translator>[0]) => ({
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

  test('manual execution starts with all markets and interval groups and submits an explicit previewed request', async () => {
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
      name: 'adminBatch.manualExplicitSymbols',
    }) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByText(/5m, 15m, 30m, 1h, 2h, 4h, 6h, 8h, 12h, 1d, 3d, 1w/))
      .not.toBeNull()

    const submit = screen.getByRole('button', { name: 'adminBatch.manualSubmit' })
    expect((submit as HTMLButtonElement).disabled).toBe(true)
    await user.type(screen.getByPlaceholderText('adminBatch.manualSymbolsPlaceholder'), 'ethusdt, BTCUSDT')
    expect((submit as HTMLButtonElement).disabled).toBe(false)
    await user.click(submit)

    expect(createRequest).toHaveBeenCalledWith(expect.objectContaining({
      marketTypes: ['SPOT', 'USD_M_FUTURES'],
      reason: null,
      sourceIntervals: ['5m', '1h', '1d'],
      symbolSelectionMode: 'EXPLICIT',
      symbols: ['BTCUSDT', 'ETHUSDT'],
    }))

    createRequest.mockClear()
    await user.click(screen.getByRole('radio', { name: 'adminBatch.manualAllSymbols' }))
    expect((screen.getByPlaceholderText(
      'adminBatch.manualSymbolsPlaceholder',
    ) as HTMLTextAreaElement).disabled).toBe(true)
    expect(screen.getByText('adminBatch.manualAllSymbolsWarning')).not.toBeNull()
    await user.click(submit)
    expect(createRequest).toHaveBeenCalledWith(expect.objectContaining({
      symbolSelectionMode: 'ALL',
      symbols: [],
    }))
  })
})
