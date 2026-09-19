// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'
import {
  ChartSearchApiError,
  fetchChartSearchRequest,
  fetchSearchEngineVersions,
} from '../../src/modules/search/api/chartSearch'
import { ChatApiError, fetchChatThreads } from '../../src/modules/workspace/api/chat'
import { fetchSessionWithTimeout } from '../../src/shared/api/request'
import { listenSessionExpired } from '../../src/shared/api/session'

const mocks = vi.hoisted(() => ({ sessionFetch: vi.fn() }))
vi.mock('../../src/shared/api/client.ts', () => ({ sessionFetch: mocks.sessionFetch }))
afterEach(() => { vi.resetAllMocks(); vi.useRealTimers() })

test('search owns the request endpoint and preserves normalized search state', async () => {
  const state = { requestId: 42, threadId: 7, assistantMessageId: 9, status: 'RUNNING', stage: 'SEARCHING', assistantContentJson: {} }
  mocks.sessionFetch.mockResolvedValue(Response.json(state))
  expect(await fetchChartSearchRequest(42)).toMatchObject(state)
  expect(String(mocks.sessionFetch.mock.calls[0][0])).toMatch(/\/api\/v1\/chart-search\/requests\/42$/)
})

test('search owns and validates the admin engine-version endpoint', async () => {
  mocks.sessionFetch.mockResolvedValue(Response.json({
    defaultVersion: 'v1',
    versions: [
      { version: 'v1', displayName: 'Search V1', selectable: true },
      { version: 'v2', displayName: 'Search V2', selectable: false },
      { version: 'future', displayName: 'Future engine', selectable: true },
    ],
  }))

  await expect(fetchSearchEngineVersions()).resolves.toEqual({
    defaultVersion: 'v1',
    versions: [
      { version: 'v1', displayName: 'Search V1', selectable: true },
      { version: 'v2', displayName: 'Search V2', selectable: false },
      { version: 'future', displayName: 'Future engine', selectable: true },
    ],
  })
  expect(String(mocks.sessionFetch.mock.calls[0][0])).toMatch(/\/api\/v1\/chart-search\/engine-versions$/)
})

test('engine-version endpoint rejects a response without its declared default', async () => {
  mocks.sessionFetch.mockResolvedValue(Response.json({
    defaultVersion: 'v1',
    versions: [{ version: 'v2', displayName: 'Search V2', selectable: true }],
  }))

  await expect(fetchSearchEngineVersions()).rejects.toMatchObject({
    name: 'ChartSearchApiError',
    status: 200,
    message: 'Invalid search engine version response',
  })
})

test('unauthorized search responses notify session expiry and preserve server error details', async () => {
  const expired = vi.fn()
  const unsubscribe = listenSessionExpired(expired)
  try {
    mocks.sessionFetch.mockResolvedValue(Response.json({ code: 'AUTH_REQUIRED', message: 'Login required', details: { retry: true } }, { status: 401 }))
    await expect(fetchChartSearchRequest(42)).rejects.toMatchObject({
      name: 'ChartSearchApiError', status: 401, code: 'AUTH_REQUIRED', details: { retry: true }, message: 'Login required',
    })
    expect(expired).toHaveBeenCalledTimes(1)
  } finally { unsubscribe() }
})

test.each(['plain', 'malformed'] as const)('%s errors use the search-specific fallback', async (body) => {
  mocks.sessionFetch.mockResolvedValue(new Response(body, { status: 503, headers: { 'content-type': body === 'malformed' ? 'application/json' : 'text/plain' } }))
  await expect(fetchChartSearchRequest(42)).rejects.toMatchObject({ status: 503, message: 'Failed to load chart search request' })
})

test.each(['search', 'chat'] as const)('timeout remains typed by the %s domain', async (domain) => {
  vi.useFakeTimers()
  mocks.sessionFetch.mockImplementation((_url, init: RequestInit) => new Promise((_resolve, reject) => {
    init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
  }))
  const operation = domain === 'search' ? fetchChartSearchRequest(42) : fetchChatThreads()
  const assertion = expect(operation).rejects.toBeInstanceOf(domain === 'search' ? ChartSearchApiError : ChatApiError)
  await vi.advanceTimersByTimeAsync(15_000)
  await assertion
  expect(vi.getTimerCount()).toBe(0)
})

test('caller cancellation is forwarded and never misreported as a request timeout', async () => {
  vi.useFakeTimers()
  const controller = new AbortController()
  const cancelled = new DOMException('cancelled', 'AbortError')
  mocks.sessionFetch.mockImplementation((_url, init: RequestInit) => new Promise((_resolve, reject) => {
    init.signal?.addEventListener('abort', () => reject(cancelled))
  }))
  const request = fetchSessionWithTimeout('/request', { signal: controller.signal })
  const assertion = expect(request).rejects.toBe(cancelled)
  controller.abort()
  await assertion
  expect(vi.getTimerCount()).toBe(0)
})

test('chat API errors keep their existing class and fields after transport extraction', async () => {
  mocks.sessionFetch.mockResolvedValue(Response.json({ code: 'THREAD_LIMIT', message: 'Limit', details: { max: 40 } }, { status: 409 }))
  await expect(fetchChatThreads()).rejects.toMatchObject({
    name: 'ChatApiError', status: 409, code: 'THREAD_LIMIT', details: { max: 40 }, message: 'Limit',
  })
})
