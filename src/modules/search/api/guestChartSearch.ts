import { ApiResponseError, fetchSessionWithTimeout, readApiError, type ApiErrorDetails } from '../../../shared/api/request'
import { asRecord, readString, readStringList } from '../model/searchResponseParsing'
import { readInputPattern, type ChartInputPattern } from '../model/chartInputPattern'
import { readResultSet, type ChartSearchResultSet } from '../model/chartSearchResponse'

export type GuestSearchSession = {
  cookieMaxRequests: number
  ipMaxRequests: number
  windowSeconds: number
  timeoutSeconds: number
  maxImageBytes: number
  maxPixelCount: number
}
export type GuestSearchResult = {
  requestId: string
  status: 'SUCCEEDED' | 'NOT_FOUND' | 'NEEDS_INPUT'
  inputPattern: ChartInputPattern | null
  resultSet: ChartSearchResultSet | null
  errorCode: string | null
  missingFields: string[]
  warnings: { code: string }[]
}
export class GuestSearchApiError extends ApiResponseError {
  readonly retryAfterSeconds: number | null
  constructor(details: ApiErrorDetails, retryAfterSeconds: number | null = null) {
    super('GuestSearchApiError', details)
    this.retryAfterSeconds = retryAfterSeconds
  }
}
const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? ''
const path = `${apiBaseUrl}/api/v1/public/chart-search`

export async function initializeGuestSearch(signal?: AbortSignal): Promise<GuestSearchSession> {
  const response = await fetchSessionWithTimeout(`${path}/session`, { cache: 'no-store', signal })
  if (!response.ok) throw await guestError(response)
  const body = asRecord(await response.json())
  const fields = ['cookieMaxRequests', 'ipMaxRequests', 'windowSeconds', 'timeoutSeconds', 'maxImageBytes', 'maxPixelCount'] as const
  if (!body || fields.some((field) => typeof body[field] !== 'number' || !Number.isFinite(body[field]) || Number(body[field]) <= 0)) {
    throw invalidResponse()
  }
  return Object.fromEntries(fields.map((field) => [field, body[field]])) as GuestSearchSession
}

export async function submitGuestSearch(image: File, session: GuestSearchSession, signal?: AbortSignal): Promise<GuestSearchResult> {
  const body = new FormData()
  body.append('image', image)
  // One final response. Never retry this POST, including after CSRF or session errors.
  const response = await fetchSessionWithTimeout(path, { body, method: 'POST', signal }, Math.max(150_000, (session.timeoutSeconds + 30) * 1000))
  if (!response.ok) throw await guestError(response)
  const value = asRecord(await response.json())
  const requestId = readString(value?.requestId)
  const status = value?.status
  if (!value || !requestId || (status !== 'SUCCEEDED' && status !== 'NOT_FOUND' && status !== 'NEEDS_INPUT')) throw invalidResponse()
  const resultSet = readResultSet(value)
  if (status === 'SUCCEEDED' && (!resultSet || resultSet.resultCount === 0)) throw invalidResponse()
  return {
    requestId, status, resultSet,
    inputPattern: readInputPattern(value),
    errorCode: readString(value.errorCode),
    missingFields: readStringList(value.missingFields) ?? [],
    warnings: Array.isArray(value.warnings) ? value.warnings.flatMap((warning) => {
      const code = readString(asRecord(warning)?.code)
      return code ? [{ code }] : []
    }) : [],
  }
}

async function guestError(response: Response) {
  const details = await readApiError(response, 'Guest search failed')
  const retryHeader = response.headers.get('Retry-After')
  const seconds = retryHeader ? Number(retryHeader) : NaN
  const retryDate = retryHeader ? Date.parse(retryHeader) : NaN
  const rawFallback = details.details?.retryAfterSeconds
  const fallback = typeof rawFallback === 'number' ? rawFallback : NaN
  const retry = Number.isFinite(seconds) ? seconds
    : Number.isFinite(retryDate) ? (retryDate - Date.now()) / 1000
    : Number.isFinite(fallback) ? fallback : null
  return new GuestSearchApiError(details, retry === null ? null : Math.max(0, Math.ceil(retry)))
}
function invalidResponse() {
  return new GuestSearchApiError({ code: 'GUEST_SEARCH_INVALID_RESPONSE', message: 'Invalid guest search response', status: 200 })
}
