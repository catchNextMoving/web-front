import { sessionFetch } from './client.ts'
import { notifySessionExpired } from './session.ts'

export type ApiErrorDetails = {
  code?: string | null
  details?: Record<string, unknown> | null
  message: string
  status: number
}

export class ApiResponseError extends Error {
  readonly code: string | null
  readonly details: Record<string, unknown> | null
  readonly status: number

  constructor(name: string, { code, details, message, status }: ApiErrorDetails) {
    super(message)
    this.name = name
    this.code = code ?? null
    this.details = details ?? null
    this.status = status
  }
}

export class RequestTimeoutError extends Error {
  constructor() {
    super('Request timed out.')
    this.name = 'RequestTimeoutError'
  }
}

/** Transport policy shared by request adapters; domain errors stay in their module. */
export async function fetchSessionWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = 15_000,
) {
  const controller = new AbortController()
  const abortFromCaller = () => controller.abort(init.signal?.reason)
  if (init.signal?.aborted) abortFromCaller()
  else init.signal?.addEventListener('abort', abortFromCaller, { once: true })
  let timedOut = false
  const timeoutId = globalThis.setTimeout(() => {
    if (controller.signal.aborted) return
    timedOut = true
    controller.abort()
  }, timeoutMs)

  try {
    const response = await sessionFetch(input, { ...init, signal: controller.signal })
    if (response.status === 401) notifySessionExpired()
    return response
  } catch (error) {
    if (timedOut) throw new RequestTimeoutError()
    throw error
  } finally {
    globalThis.clearTimeout(timeoutId)
    init.signal?.removeEventListener('abort', abortFromCaller)
  }
}

export async function readApiError(response: Response, fallbackMessage: string): Promise<ApiErrorDetails> {
  if (response.headers.get('content-type')?.includes('application/json')) {
    try {
      const body: unknown = await response.json()
      if (isRecord(body)) {
        return {
          code: readString(body.code),
          details: isRecord(body.details) ? body.details : null,
          message: readString(body.message) ?? fallbackMessage,
          status: response.status,
        }
      }
    } catch {
      // Non-JSON and malformed error bodies use the caller's domain-specific fallback.
    }
  }
  return { message: fallbackMessage, status: response.status }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value : null
}
