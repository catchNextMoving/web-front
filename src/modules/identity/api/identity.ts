import { notifySessionExpired } from '../../../shared/api/session'
import { sessionFetch } from '../../../shared/api/client.ts'

export type IdentityVerificationCustomer = {
  customerId?: string
  email?: string
  fullName?: string
  phoneNumber?: string
}

export type KrIdentityVerificationPrepareResponse = {
  channelKey: string
  customer?: IdentityVerificationCustomer
  identityVerificationId: string
  redirectUrl?: string
  storeId: string
}

export type KrIdentityVerificationCompleteRequest = {
  identityVerificationId: string
}

export type KrIdentityVerificationCompleteResponse = {
  duplicateIdentity: boolean
  tokenBalance: number
  trialGranted: boolean
  verified: boolean
}

export type IdentityVerificationErrorBody = {
  code?: string
  details?: Record<string, unknown>
  message?: string
  timestamp?: string
}

export class IdentityVerificationApiError extends Error {
  code?: string
  status: number

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'IdentityVerificationApiError'
    this.status = status
    this.code = code
  }
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''

export async function prepareKrIdentityVerification(): Promise<KrIdentityVerificationPrepareResponse> {
  return postJson('/api/v1/identity-verifications/kr/portone/prepare', {})
}

export async function completeKrIdentityVerification(
  request: KrIdentityVerificationCompleteRequest,
): Promise<KrIdentityVerificationCompleteResponse> {
  return postJson('/api/v1/identity-verifications/kr/portone/complete', request)
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await sessionFetch(`${apiBaseUrl}${path}`, {
    body: JSON.stringify(body),
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'POST',
  })

  return handleJsonResponse<T>(response)
}

async function handleJsonResponse<T>(response: Response): Promise<T> {
  if (response.status === 401) {
    notifySessionExpired()
  }

  if (response.ok) {
    if (response.status === 204) {
      return undefined as T
    }

    return (await response.json()) as T
  }

  let body: IdentityVerificationErrorBody | null = null

  try {
    body = (await response.json()) as IdentityVerificationErrorBody
  } catch {
    // Keep the generic identity verification error when the backend returns no JSON body.
  }

  throw new IdentityVerificationApiError(
    body?.message || 'Identity verification request failed',
    response.status,
    body?.code,
  )
}
