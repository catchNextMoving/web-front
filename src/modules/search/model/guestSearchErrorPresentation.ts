import { GuestSearchApiError } from '../api/guestChartSearch'
import { RequestTimeoutError } from '../../../shared/api/request'
import { SessionApiError } from '../../../shared/api/client'
import type { Translator } from '../../../shared/types'

export function guestSearchErrorMessage(error: unknown, t: Translator) {
  if (error instanceof RequestTimeoutError) return t('guestSearch.timeout')
  if (error instanceof SessionApiError) return t('guestSearch.sessionError')
  if (!(error instanceof GuestSearchApiError)) return t('guestSearch.networkError')
  switch (error.code) {
    case 'GUEST_SEARCH_RATE_LIMIT_EXCEEDED': return t('guestSearch.rateLimit')
    case 'GUEST_SEARCH_ALREADY_RUNNING': return t('guestSearch.alreadyRunning')
    case 'GUEST_SEARCH_INVALID_CLIENT_ADDRESS':
    case 'GUEST_SEARCH_INVALID_RESPONSE': return t('guestSearch.unavailable')
    case 'SEARCH_CAPACITY_EXCEEDED': return t('guestSearch.capacity')
    case 'GUEST_SEARCH_SESSION_REQUIRED': return t('guestSearch.sessionError')
    case 'SEARCH_ENGINE_TIMEOUT': return t('guestSearch.timeout')
    case 'CHAT_INVALID_REQUEST':
    case 'INVALID_REQUEST':
    case 'IMAGE_ANALYSIS_FAILED':
    case 'PATTERN_EXTRACTION_FAILED': return t('guestSearch.invalidImage')
  }
  if (error.status === 413 || error.status === 422) return t('guestSearch.invalidImage')
  if (error.status === 403) return t('guestSearch.sessionError')
  if (error.status === 429) return t('guestSearch.rateLimit')
  if (error.status === 503) return t('guestSearch.unavailable')
  if (error.status === 504) return t('guestSearch.timeout')
  return t('guestSearch.networkError')
}
