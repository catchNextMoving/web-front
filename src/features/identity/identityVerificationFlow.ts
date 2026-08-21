import {
  completeKrIdentityVerification,
  IdentityVerificationApiError,
  prepareKrIdentityVerification,
  type KrIdentityVerificationCompleteResponse,
} from '../../lib/api/identity'
import {
  clearPendingIdentityVerification,
  PortOneIdentityVerificationError,
  requestKrIdentityVerification,
} from './portone'
import { SessionApiError } from '../../lib/api/client'

export async function runKrIdentityVerification(): Promise<KrIdentityVerificationCompleteResponse | null> {
  const preparedVerification = await prepareKrIdentityVerification()
  const portOneResult = await requestKrIdentityVerification(preparedVerification)

  if (!portOneResult) {
    return null
  }

  const result = await completeKrIdentityVerification({
    identityVerificationId: portOneResult.identityVerificationId || preparedVerification.identityVerificationId,
  })
  clearPendingIdentityVerification()
  return result
}

export function getIdentityVerificationErrorMessage(error: unknown, fallbackMessage: string) {
  if (error instanceof SessionApiError) {
    return fallbackMessage
  }

  if (error instanceof IdentityVerificationApiError) {
    return error.message
  }

  if (error instanceof PortOneIdentityVerificationError) {
    return error.message || fallbackMessage
  }

  if (error instanceof Error) {
    return error.message
  }

  return fallbackMessage
}
