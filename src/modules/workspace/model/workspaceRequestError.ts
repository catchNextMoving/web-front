import { ChatApiError } from '../api/chat'
import { SessionApiError } from '../../../shared/api/client'

export const authRequiredErrorCode = 'AUTH_REQUIRED'
export const csrfUnavailableErrorCode = 'CSRF_UNAVAILABLE'
export const searchRateLimitErrorCode = 'ACCOUNT_SEARCH_RATE_LIMIT_EXCEEDED'
export const searchEngineVersionForbiddenErrorCode = 'CHAT_SEARCH_ENGINE_VERSION_FORBIDDEN'
export const searchEngineVersionUnavailableErrorCode = 'CHAT_SEARCH_ENGINE_VERSION_UNAVAILABLE'

const maximumRetryAfterSeconds = 24 * 60 * 60

export function getSearchRateLimitRetryAfterSeconds(error: unknown) {
  if (!(error instanceof ChatApiError) || error.code !== searchRateLimitErrorCode) {
    return null
  }

  const value = error.details?.retryAfterSeconds
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null
  }

  return Math.min(Math.ceil(value), maximumRetryAfterSeconds)
}

export function formatWorkspaceRequestError(error: unknown) {
  if (error instanceof ChatApiError && error.status === 401) {
    return authRequiredErrorCode
  }

  if (error instanceof SessionApiError) {
    return csrfUnavailableErrorCode
  }

  if (
    error instanceof ChatApiError
    && (
      error.code === searchEngineVersionForbiddenErrorCode
      || error.code === searchEngineVersionUnavailableErrorCode
    )
  ) {
    return error.code
  }

  if (error instanceof ChatApiError) {
    const code = error.code ? ` / ${error.code}` : ''
    return `${error.status}${code}: ${error.message}`
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return null
}
