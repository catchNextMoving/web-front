import type { Translator } from '../../../shared/types'
import { authRequiredErrorCode, csrfUnavailableErrorCode } from './workspaceRequestError'

export function formatTimestamp(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
  }).format(new Date(timestamp * 1000))
}

export function formatWorkspaceErrorMessage(message: string, t: Translator) {
  if (message === authRequiredErrorCode) {
    return t('workspace.authRequired')
  }

  if (message === csrfUnavailableErrorCode) {
    return t('workspace.csrfUnavailable')
  }

  return message
}
