// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { ManualExecutionForm } from '../../src/modules/admin/batch/components/AdminBatchManualExecutionForm'
import { useAdminBatchManualRequests } from '../../src/modules/admin/batch/model/useAdminBatchManualRequests'
import { useAdminMonthlyRequestExecution } from '../../src/modules/admin/batch/model/useAdminMonthlyRequestExecution'
import { getPreviousUtcMonth, validateMonthlyDraft, type AdminBatchManualDraft } from '../../src/modules/admin/batch/model/adminBatchManual'
import { manualRequestStatusDescription } from '../../src/modules/admin/batch/model/adminBatchPresentation'
import { createTranslator } from '../../src/app/i18n'
import { AdminBatchApiError, createAdminBatchMonthlyRequest, parseAdminBatchManualRequest, parseAdminBatchManualRequestPage } from '../../src/modules/admin/batch/api/adminBatch'
import type { AdminBatchManualRequestSummary } from '../../src/modules/admin/batch/api/adminBatch'

const mocks = vi.hoisted(() => ({
  sessionFetch: vi.fn(), getAdminBatchManualRequests: vi.fn(), getAdminBatchManualRequest: vi.fn(),
  getAdminJobExecutions: vi.fn(), getAdminJobExecution: vi.fn(),
}))
vi.mock('../../src/shared/api/client.ts', () => ({ sessionFetch: mocks.sessionFetch }))
vi.mock('../../src/modules/admin/batch/api/adminBatch.ts', async (original) => ({
  ...await original<typeof import('../../src/modules/admin/batch/api/adminBatch.ts')>(),
  getAdminBatchManualRequests: mocks.getAdminBatchManualRequests,
  getAdminBatchManualRequest: mocks.getAdminBatchManualRequest,
  getAdminJobExecutions: mocks.getAdminJobExecutions,
  getAdminJobExecution: mocks.getAdminJobExecution,
}))
const t = createTranslator('ko')
const request: AdminBatchManualRequestSummary = {
  requestId: 123, periodType: 'MONTHLY', targetMonth: '2023-07', targetDay: null,
  marketTypes: ['SPOT', 'USD_M_FUTURES'], symbolSelectionMode: 'EXPLICIT', symbols: ['BTCUSDT'],
  sourceIntervals: ['5m', '1h', '1d'], generatedIntervals: ['5m', '15m', '30m', '1h', '2h', '4h', '6h', '8h', '12h', '1d', '3d', '1w'],
  quoteAssets: ['USDT'], status: 'LAUNCH_REQUESTED', requestedByEmail: 'admin@example.com', reason: null,
  errorMessage: null, launchMode: 'SYSTEMD_SOCKET', launchMessage: 'START_REQUESTED',
  createdAt: '2026-09-05T01:00:00Z', launchRequestedAt: null, startedAt: null, completedAt: null,
}
const input = { targetMonth: '2023-07', marketTypes: request.marketTypes, symbolSelectionMode: request.symbolSelectionMode, symbols: request.symbols, reason: null }
const pagination = { page: 1, size: 10, totalPages: 1, totalElements: 1 }
const draft: AdminBatchManualDraft = { targetDay: '', marketTypes: ['SPOT'], sourceIntervals: ['5m', '1h', '1d'], symbolSelectionMode: 'EXPLICIT', symbolsInput: 'BTCUSDT', reason: '' }

afterEach(() => { cleanup(); vi.resetAllMocks(); vi.useRealTimers() })

test('UTC month validation handles year boundaries, malformed months, scope and literal ALL', () => {
  const now = new Date('2026-01-01T00:00:00Z')
  expect(getPreviousUtcMonth(now)).toBe('2025-12')
  expect(validateMonthlyDraft(draft, '2025-12', now)).toBeNull()
  for (const month of ['2026-01', '2026-02', '2025-13', '2025-00', '2025-1', '0000-01']) {
    expect(validateMonthlyDraft(draft, month, now)).toBe('TARGET_MONTH_INVALID')
  }
  expect(validateMonthlyDraft(draft, '', now)).toBe('TARGET_MONTH_REQUIRED')
  expect(validateMonthlyDraft({ ...draft, marketTypes: [] }, '2025-12', now)).toBe('MARKET_REQUIRED')
  expect(validateMonthlyDraft({ ...draft, symbolsInput: 'ALL' }, '2025-12', now)).toBe('SYMBOL_INVALID')
  expect(validateMonthlyDraft({ ...draft, reason: 'a'.repeat(501) }, '2025-12', now)).toBe('REASON_TOO_LONG')
})

test('mixed daily/monthly responses retain nullable periods and reject invalid discriminants', () => {
  const daily = { ...request, periodType: 'DAILY', targetDay: '2026-08-12', targetMonth: null }
  expect(parseAdminBatchManualRequestPage({ items: [daily, request], pagination }).items.map((r) => r.periodType)).toEqual(['DAILY', 'MONTHLY'])
  for (const invalid of [{ ...request, targetDay: '2023-07-01' }, { ...request, targetMonth: null }, { ...request, periodType: 'YEARLY' }, { ...daily, targetMonth: '2023-07' }]) {
    expect(() => parseAdminBatchManualRequest(invalid)).toThrow()
  }
})

test('monthly endpoint sends only the documented scope and preserves 202 launch failure', async () => {
  mocks.sessionFetch.mockResolvedValue(new Response(JSON.stringify({ ...request, status: 'LAUNCH_FAILED', errorMessage: 'launcher unavailable' }), { status: 202 }))
  const result = await createAdminBatchMonthlyRequest(input)
  expect(result.status).toBe('LAUNCH_FAILED')
  expect(result.errorMessage).toBe('launcher unavailable')
  const [url, init] = mocks.sessionFetch.mock.calls[0]!
  expect(new URL(String(url), 'https://example.test').pathname).toBe('/api/v1/admin/batch/binance/historical-recovery/manual-requests')
  expect(init.method).toBe('POST')
  expect(JSON.parse(init.body)).toEqual(input)
})

test('monthly form starts explicit, normalizes symbols and omits daily fields and interval controls', async () => {
  const create = vi.fn().mockResolvedValue(request)
  render(<ManualExecutionForm periodType="MONTHLY" createRequest={create} createdRequestId={null} submitting={false} submitError={null} t={t} />)
  expect((screen.getByRole('radio', { name: t('adminBatch.manualExplicitSymbols') }) as HTMLInputElement).checked).toBe(true)
  expect(screen.queryByRole('checkbox', { name: /5m/ })).toBeNull()
  expect((screen.getByRole('button', { name: t('adminMonthly.submit') }) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.change(screen.getByLabelText(t('adminMonthly.targetMonth'), { exact: false }), { target: { value: '2023-07' } })
  fireEvent.change(screen.getByLabelText(t('adminBatch.manualSymbols'), { exact: false, selector: 'textarea' }), { target: { value: 'btcusdt, ETHUSDT\nbtcusdt' } })
  fireEvent.click(screen.getByRole('button', { name: t('adminMonthly.submit') }))
  expect(create).toHaveBeenCalledWith({ ...input, symbols: ['BTCUSDT', 'ETHUSDT'] })
  fireEvent.click(screen.getByRole('radio', { name: t('adminBatch.manualAllSymbols') }))
  expect((screen.getByLabelText(t('adminBatch.manualSymbols'), { exact: false, selector: 'textarea' }) as HTMLTextAreaElement).disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: t('adminMonthly.submit') }))
  expect(create).toHaveBeenLastCalledWith({ ...input, symbolSelectionMode: 'ALL', symbols: [] })
})

test('one in-flight POST is allowed; uncertain failure refreshes history without retrying POST', async () => {
  mocks.getAdminBatchManualRequests.mockResolvedValue({ items: [], pagination })
  let fail!: (error: unknown) => void
  mocks.sessionFetch.mockReturnValue(new Promise((_resolve, reject) => { fail = reject }))
  const { result } = renderHook(() => useAdminBatchManualRequests(true))
  await waitFor(() => expect(mocks.getAdminBatchManualRequests).toHaveBeenCalledOnce())
  let pending!: Promise<unknown>
  act(() => { pending = result.current.createManualRequest(input) })
  await act(async () => { await result.current.createManualRequest(input) })
  expect(mocks.sessionFetch).toHaveBeenCalledOnce()
  await act(async () => { fail(new TypeError('Network unavailable')); await pending })
  await waitFor(() => expect(mocks.getAdminBatchManualRequests).toHaveBeenCalledTimes(2))
  expect(result.current.createdRequestId).toBeNull()
  expect(result.current.submitError?.status).toBe(0)
  expect(mocks.sessionFetch).toHaveBeenCalledOnce()
})

test.each([401, 403, 400])('monthly API preserves HTTP %s errors', async (status) => {
  mocks.sessionFetch.mockResolvedValue(new Response(JSON.stringify({ code: 'DENIED', message: 'Request denied' }), { status }))
  await expect(createAdminBatchMonthlyRequest(input)).rejects.toMatchObject({ status, code: 'DENIED' })
})

test('execution lookup scans older pages and matches the exact request ID', async () => {
  mocks.getAdminJobExecutions.mockResolvedValueOnce({ items: [{ executionId: 9, parameters: { manualRequestId: '1234' } }], pagination: { ...pagination, totalPages: 2 } })
    .mockResolvedValueOnce({ items: [{ executionId: 8, parameters: { manualRequestId: '123' } }], pagination: { ...pagination, page: 2, totalPages: 2 } })
  mocks.getAdminJobExecution.mockResolvedValue({ execution: { executionId: 8 } })
  const { result } = renderHook(() => useAdminMonthlyRequestExecution(123, true))
  await waitFor(() => expect(result.current.state.data?.execution.executionId).toBe(8))
  expect(mocks.getAdminJobExecutions).toHaveBeenLastCalledWith({ jobName: 'runHistoricalMonthRecoveryJob', page: 2, size: 100 }, expect.any(AbortSignal))
  expect(mocks.getAdminJobExecution).toHaveBeenCalledWith(8, expect.any(AbortSignal))
})

test('execution lookup exposes empty and retry states', async () => {
  mocks.getAdminJobExecutions.mockRejectedValueOnce(new AdminBatchApiError('Unavailable', 503))
    .mockResolvedValueOnce({ items: [], pagination: { ...pagination, totalPages: 0 } })
  const { result } = renderHook(() => useAdminMonthlyRequestExecution(123, true))
  await waitFor(() => expect(result.current.state.error?.status).toBe(503))
  act(() => result.current.refresh())
  await waitFor(() => expect(result.current.state).toEqual({ data: null, error: null, loading: false }))
})


test('monthly status descriptions distinguish saved-only, lock waiting and accepted states in both languages', () => {
  for (const locale of ['ko', 'en'] as const) {
    const translate = createTranslator(locale)
    expect(manualRequestStatusDescription('WAITING_FOR_LOCK', translate, 'MONTHLY')).toBe(translate('adminMonthly.waitingForLock'))
    expect(manualRequestStatusDescription('QUEUED', translate, 'MONTHLY')).toBe(translate('adminBatch.manualStatus.QUEUED'))
    expect(manualRequestStatusDescription('LAUNCH_REQUESTED', translate, 'MONTHLY')).not.toBe(translate('adminBatch.manualStatus.COMPLETED'))
  }
})
