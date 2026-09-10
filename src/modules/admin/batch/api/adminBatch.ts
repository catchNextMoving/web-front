import { notifySessionExpired } from '../../../../shared/api/session.ts'
import { sessionFetch } from '../../../../shared/api/client.ts'
import {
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
} from './adminBatchParsers.ts'
import {
  parseAdminCurrentJobExecutions,
  parseAdminHistoricalRecoveryTask,
  parseAdminHistoricalRecoveryTaskPage,
  parseAdminJobExecutionDetail,
  parseAdminJobExecutionPage,
} from './adminBatchJobParsers.ts'
import type {
  AdminBatchManualMarketType,
  AdminBatchManualRequestInput,
  AdminBatchMonthlyRequestInput,
  AdminBatchRunStatus,
  AdminBatchSymbolRunStatusGroup,
  AdminSymbolAssetClass,
  AdminSymbolExchange,
  AdminSymbolLifecycleEventQueryType,
  AdminSymbolLifecycleQueryCategory,
} from './adminBatchTypes.ts'
import type {
  AdminHistoricalRecoveryTaskStatus,
  AdminJobExecutionStatus,
} from './adminBatchJobTypes.ts'

export * from './adminBatchParsers.ts'
export * from './adminBatchJobParsers.ts'
export * from './adminBatchJobTypes.ts'
export * from './adminBatchTypes.ts'

type AdminBatchErrorBody = {
  code?: string
  message?: string
  details?: Record<string, unknown>
}

export class AdminBatchApiError extends Error {
  code?: string
  details?: Record<string, unknown>
  status: number
  userMessage: boolean

  constructor(
    message: string,
    status: number,
    code?: string,
    details?: Record<string, unknown>,
    userMessage = false,
  ) {
    super(message)
    this.name = 'AdminBatchApiError'
    this.status = status
    this.code = code
    this.details = details
    this.userMessage = userMessage
  }
}

type RunListParams = {
  page: number
  size?: number
  targetDay?: string
}

type ExecutionListParams = {
  executedOn?: string
  page: number
  size?: number
}

type JobExecutionListParams = {
  executedOn?: string
  jobName?: string
  page: number
  size?: number
  status?: AdminJobExecutionStatus | ''
}

type HistoricalRecoveryTaskListParams = {
  marketType?: AdminBatchManualMarketType | ''
  page: number
  query?: string
  size?: number
  status?: AdminHistoricalRecoveryTaskStatus | ''
  targetMonth: string
}

type SymbolRunListParams = {
  marketType?: string
  page: number
  query?: string
  size?: number
  status?: AdminBatchRunStatus | ''
  statusGroup?: AdminBatchSymbolRunStatusGroup
}

type LifecycleParams = {
  assetClass: AdminSymbolAssetClass
  category: AdminSymbolLifecycleQueryCategory
  exchange: AdminSymbolExchange
  page: number
  size?: number
}

type LifecycleSummaryParams = Pick<LifecycleParams, 'assetClass' | 'exchange'>

type LifecycleEventParams = {
  eventType: AdminSymbolLifecycleEventQueryType
  page: number
  size?: number
  targetDay?: string
}

type LifecycleEventSummaryParams = Pick<LifecycleEventParams, 'targetDay'>

type ManualRequestListParams = {
  page: number
  size?: number
}

const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? ''
const adminBatchBasePath = '/api/v1/admin/batch/binance'
export const ADMIN_BATCH_REQUEST_TIMEOUT_MS = 15_000

export function getAdminBatchRuns(params: RunListParams, signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/runs${toQueryString(params)}`,
    parseAdminBatchRunPage,
    signal,
  )
}

export function getAdminBatchRun(runId: number, signal?: AbortSignal) {
  return getJson(`${adminBatchBasePath}/runs/${runId}`, parseAdminBatchRunDetail, signal)
}

export function getAdminBatchExecutions(params: ExecutionListParams, signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/executions${toQueryString(params)}`,
    parseAdminBatchExecutionPage,
    signal,
  )
}

export function getAdminBatchCurrentExecution(signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/executions/current`,
    parseAdminBatchCurrentExecution,
    signal,
  )
}

export function getAdminJobExecutions(params: JobExecutionListParams, signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/job-executions${toQueryString(params)}`,
    parseAdminJobExecutionPage,
    signal,
  )
}

export function getAdminCurrentJobExecutions(signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/job-executions/current`,
    parseAdminCurrentJobExecutions,
    signal,
  )
}

export function getAdminJobExecution(executionId: number, signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/job-executions/${executionId}`,
    parseAdminJobExecutionDetail,
    signal,
  )
}

export function getAdminHistoricalRecoveryTasks(
  params: HistoricalRecoveryTaskListParams,
  signal?: AbortSignal,
) {
  return getJson(
    `${adminBatchBasePath}/historical-recovery/tasks${toQueryString(params)}`,
    parseAdminHistoricalRecoveryTaskPage,
    signal,
  )
}

export function getAdminHistoricalRecoveryTask(taskId: number, signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/historical-recovery/tasks/${taskId}`,
    parseAdminHistoricalRecoveryTask,
    signal,
  )
}

export function createAdminBatchManualRequest(
  input: AdminBatchManualRequestInput,
  signal?: AbortSignal,
) {
  return requestJson(
    `${adminBatchBasePath}/manual-requests`,
    parseAdminBatchManualRequest,
    {
      body: JSON.stringify(input),
      headers: { 'content-type': 'application/json' },
      method: 'POST',
    },
    signal,
  )
}

export function createAdminBatchMonthlyRequest(input: AdminBatchMonthlyRequestInput, signal?: AbortSignal) {
  return requestJson(
    `${adminBatchBasePath}/historical-recovery/manual-requests`,
    parseAdminBatchManualRequest,
    { body: JSON.stringify(input), headers: { 'content-type': 'application/json' }, method: 'POST' },
    signal,
  )
}

export function getAdminBatchManualRequests(
  params: ManualRequestListParams,
  signal?: AbortSignal,
) {
  return getJson(
    `${adminBatchBasePath}/manual-requests${toQueryString(params)}`,
    parseAdminBatchManualRequestPage,
    signal,
  )
}

export function getAdminBatchManualRequest(requestId: number, signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/manual-requests/${requestId}`,
    parseAdminBatchManualRequest,
    signal,
  )
}

export function getAdminBatchSymbolRuns(
  runId: number,
  params: SymbolRunListParams,
  signal?: AbortSignal,
) {
  return getJson(
    `${adminBatchBasePath}/runs/${runId}/symbols${toQueryString(params)}`,
    parseAdminBatchSymbolRunPage,
    signal,
  )
}

export function getAdminBatchSymbolRun(symbolRunId: number, signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/symbol-runs/${symbolRunId}`,
    parseAdminBatchSymbolRunDetail,
    signal,
  )
}

export function getAdminSymbolLifecycleSummary(
  params: LifecycleSummaryParams,
  signal?: AbortSignal,
) {
  return getJson(
    `${adminBatchBasePath}/symbol-lifecycle/current/summary${toQueryString(params)}`,
    parseAdminSymbolLifecycleSummary,
    signal,
  )
}

export function getAdminSymbolLifecycle(params: LifecycleParams, signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/symbol-lifecycle/current${toQueryString(params)}`,
    parseAdminSymbolLifecyclePage,
    signal,
  )
}

export function getAdminSymbolLifecycleEventSummary(
  params: LifecycleEventSummaryParams,
  signal?: AbortSignal,
) {
  return getJson(
    `${adminBatchBasePath}/symbol-lifecycle/events/summary${toQueryString(params)}`,
    parseAdminSymbolLifecycleEventSummary,
    signal,
  )
}

export function getAdminSymbolLifecycleEvents(
  params: LifecycleEventParams,
  signal?: AbortSignal,
) {
  return getJson(
    `${adminBatchBasePath}/symbol-lifecycle/events${toQueryString(params)}`,
    parseAdminSymbolLifecycleEventPage,
    signal,
  )
}

function toQueryString(params: object) {
  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value))
    }
  })

  const query = searchParams.toString()
  return query ? `?${query}` : ''
}

function getJson<T>(
  path: string,
  parse: (value: unknown) => T,
  signal?: AbortSignal,
): Promise<T> {
  return requestJson(path, parse, { method: 'GET' }, signal)
}

async function requestJson<T>(
  path: string,
  parse: (value: unknown) => T,
  init: RequestInit,
  signal?: AbortSignal,
): Promise<T> {
  const requestController = new AbortController()
  let timedOut = false
  const abortFromCaller = () => requestController.abort(signal?.reason)

  if (signal?.aborted) {
    abortFromCaller()
  } else {
    signal?.addEventListener('abort', abortFromCaller, { once: true })
  }

  const timeoutId = globalThis.setTimeout(() => {
    timedOut = true
    requestController.abort()
  }, ADMIN_BATCH_REQUEST_TIMEOUT_MS)

  try {
    const response = await sessionFetch(`${apiBaseUrl}${path}`, {
      cache: 'no-store',
      ...init,
      signal: requestController.signal,
    })

    if (response.status === 401) {
      notifySessionExpired()
    }

    if (response.ok) {
      try {
        return parse(await response.json())
      } catch (error) {
        throw new AdminBatchApiError(
          error instanceof Error ? error.message : 'Invalid admin batch response',
          0,
          'INVALID_RESPONSE',
        )
      }
    }

    let body: AdminBatchErrorBody | null = null

    try {
      body = (await response.json()) as AdminBatchErrorBody
    } catch {
      // Preserve the HTTP status when the server has no JSON error body.
    }

    throw new AdminBatchApiError(
      body?.message || 'Admin batch request failed',
      response.status,
      body?.code,
      body?.details,
      Boolean(body?.message),
    )
  } catch (error) {
    if (timedOut) {
      throw new AdminBatchApiError('Admin batch request timed out', 0, 'REQUEST_TIMEOUT')
    }
    throw error
  } finally {
    globalThis.clearTimeout(timeoutId)
    signal?.removeEventListener('abort', abortFromCaller)
  }
}
