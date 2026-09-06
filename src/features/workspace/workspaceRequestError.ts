import { ChatApiError } from '../../lib/api/chat'
import { SessionApiError } from '../../lib/api/client'

export const authRequiredErrorCode = 'AUTH_REQUIRED'
export const csrfUnavailableErrorCode = 'CSRF_UNAVAILABLE'

export function formatWorkspaceRequestError(error: unknown) {
  if (error instanceof ChatApiError && error.status === 401) {
    return authRequiredErrorCode
  }

  if (error instanceof SessionApiError) {
    return csrfUnavailableErrorCode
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
