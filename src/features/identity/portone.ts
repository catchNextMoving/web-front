import PortOne, {
  type IdentityVerificationRequest,
  type IdentityVerificationResponse,
} from '@portone/browser-sdk/v2'
import type { KrIdentityVerificationPrepareResponse } from '../../lib/api/identity'

export const pendingIdentityVerificationKey = 'catchnexttrading:pending-identity-verification'

export type PendingIdentityVerification = {
  identityVerificationId: string
}

export class PortOneIdentityVerificationError extends Error {
  code?: string

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'PortOneIdentityVerificationError'
    this.code = code
  }
}

export async function requestKrIdentityVerification(
  preparedVerification: KrIdentityVerificationPrepareResponse,
): Promise<IdentityVerificationResponse | null> {
  savePendingIdentityVerification({
    identityVerificationId: preparedVerification.identityVerificationId,
  })

  const response = await PortOne.requestIdentityVerification({
    channelKey: preparedVerification.channelKey,
    customer: preparedVerification.customer,
    identityVerificationId: preparedVerification.identityVerificationId,
    redirectUrl: preparedVerification.redirectUrl ?? identityVerificationRedirectUrl(),
    storeId: preparedVerification.storeId,
  } satisfies IdentityVerificationRequest)

  if (response?.code) {
    throw new PortOneIdentityVerificationError(response.message ?? '', response.code)
  }

  return response ?? null
}

export function savePendingIdentityVerification(verification: PendingIdentityVerification) {
  window.sessionStorage.setItem(pendingIdentityVerificationKey, JSON.stringify(verification))
}

export function readPendingIdentityVerification(): PendingIdentityVerification | null {
  return readSessionJson<PendingIdentityVerification>(pendingIdentityVerificationKey)
}

export function clearPendingIdentityVerification() {
  window.sessionStorage.removeItem(pendingIdentityVerificationKey)
}

function identityVerificationRedirectUrl() {
  return new URL('/identity-verification/redirect', window.location.origin).toString()
}

function readSessionJson<T>(key: string): T | null {
  const rawValue = window.sessionStorage.getItem(key)

  if (!rawValue) {
    return null
  }

  try {
    return JSON.parse(rawValue) as T
  } catch {
    window.sessionStorage.removeItem(key)
    return null
  }
}
