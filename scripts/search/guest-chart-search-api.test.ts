// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { initializeGuestSearch, submitGuestSearch } from '../../src/modules/search/api/guestChartSearch'
import { RequestTimeoutError } from '../../src/shared/api/request'
import { dailyInputPattern, guestSession, guestResult } from './guest-search-fixture'

const fetchMock = vi.fn<typeof fetch>()
const image = new File(['original-image-bytes'], 'chart.png', { type: 'image/png' })
beforeEach(() => { vi.stubGlobal('fetch', fetchMock); document.cookie = 'XSRF-TOKEN=csrf%20token; path=/' })
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); fetchMock.mockReset(); document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/' })

test('initializes cookies, sends only the original image with CSRF and credentials, and preserves opaque IDs', async () => {
  fetchMock.mockResolvedValueOnce(Response.json(guestSession)).mockResolvedValueOnce(Response.json(guestResult))
  const session = await initializeGuestSearch()
  const response = await submitGuestSearch(image, session)
  expect(response).toMatchObject({ requestId: 'opaque-guest-id', status: 'SUCCEEDED', resultSet: { resultCount: 1 } })
  expect(response).not.toHaveProperty('threadId')
  expect(fetchMock.mock.calls).toHaveLength(2)
  expect(String(fetchMock.mock.calls[0][0])).toMatch(/public\/chart-search\/session$/)
  expect(fetchMock.mock.calls[0][1]).toMatchObject({ cache: 'no-store', credentials: 'include' })
  const [url, init] = fetchMock.mock.calls[1]
  expect(String(url)).toMatch(/public\/chart-search$/)
  expect(init?.credentials).toBe('include')
  const headers = new Headers(init?.headers)
  expect(headers.get('X-XSRF-TOKEN')).toBe('csrf token')
  expect(headers.has('content-type')).toBe(false)
  const form = init?.body as FormData
  expect(Array.from(form.keys())).toEqual(['image'])
  expect(form.get('image')).toBe(image)
})

test.each([null, 'BYBIT'])('keeps input exchange %s independent of the BINANCE result', async (exchange) => {
  const sourceChart = { ...dailyInputPattern.sourceChart, exchange }
  const inputPattern = { ...dailyInputPattern, exchange, sourceChart, extractionMethod: 'image_fallback' }
  fetchMock.mockResolvedValueOnce(Response.json({ ...guestResult, inputPattern }))

  const result = await submitGuestSearch(image, guestSession)
  expect(result.resultSet?.results[0].candidateListing.exchange).toBe('BINANCE')
  expect(result.inputPattern).toMatchObject({ symbol: 'MAGMAUSDT', timeframe: '1d', exchange, sourceChart })
})

test.each([120, 180])('POST timeout respects a %s-second server budget plus margin and never retries', async (timeoutSeconds) => {
  vi.useFakeTimers()
  fetchMock.mockImplementation((_url, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
  }))
  const request = submitGuestSearch(image, { ...guestSession, timeoutSeconds })
  const assertion = expect(request).rejects.toBeInstanceOf(RequestTimeoutError)
  await vi.advanceTimersByTimeAsync(15_000)
  expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(false)
  await vi.advanceTimersByTimeAsync(Math.max(150_000, (timeoutSeconds + 30) * 1000) - 15_000)
  await assertion
  expect(fetchMock).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(0)
})

test.each([
  ['60', { retryAfterSeconds: 90 }, 60],
  [null, { retryAfterSeconds: 90 }, 90],
  ['invalid', { retryAfterSeconds: 90 }, 90],
] as const)('429 reads Retry-After %s or its details fallback without retrying', async (header, details, expected) => {
  fetchMock.mockResolvedValue(Response.json({ code: 'GUEST_SEARCH_RATE_LIMIT_EXCEEDED', message: 'internal', details }, { status: 429, headers: header ? { 'Retry-After': header } : {} }))
  await expect(submitGuestSearch(image, guestSession)).rejects.toMatchObject({ code: 'GUEST_SEARCH_RATE_LIMIT_EXCEEDED', retryAfterSeconds: expected })
  expect(fetchMock).toHaveBeenCalledOnce()
})

test.each(['NOT_FOUND', 'NEEDS_INPUT'])('preserves final %s with nullable display contracts', async (status) => {
  fetchMock.mockResolvedValue(Response.json({ ...guestResult, status, inputPattern: null, resultSet: null, errorCode: 'SEARCH_NEEDS_INPUT', missingFields: ['timeframe'] }))
  await expect(submitGuestSearch(image, guestSession)).resolves.toMatchObject({ status, inputPattern: null, resultSet: null, missingFields: ['timeframe'] })
})

test.each([{}, { ...guestResult, requestId: 12 }, { ...guestResult, status: 'RUNNING' }, { ...guestResult, resultSet: null }])('rejects invalid guest contracts instead of converting them to member state', async (body) => {
  fetchMock.mockResolvedValue(Response.json(body))
  await expect(submitGuestSearch(image, guestSession)).rejects.toMatchObject({ code: 'GUEST_SEARCH_INVALID_RESPONSE' })
})

test('caller abort cancels the request without a retry', async () => {
  const controller = new AbortController()
  fetchMock.mockImplementation((_url, init) => new Promise((_resolve, reject) => { init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError'))) }))
  const operation = submitGuestSearch(image, guestSession, controller.signal)
  const assertion = expect(operation).rejects.toMatchObject({ name: 'AbortError' })
  await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce())
  controller.abort()
  await assertion
})
