// @vitest-environment jsdom

import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import type {
  AdminBatchExecutionPage,
  AdminBatchSymbolRunPage,
} from '../src/lib/api/adminBatch.ts'
import { SymbolRunTable } from '../src/features/adminBatch/components/AdminBatchRunComponents.tsx'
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
})
