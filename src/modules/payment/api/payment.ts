import { notifySessionExpired } from '../../../shared/api/session'
import { sessionFetch } from '../../../shared/api/client.ts'

export type OneTimeProductCode = 'token_500' | 'token_plus' | 'token_max'
export type SubscriptionPlanCode = 'plus' | 'plus_x2'
export type PaymentCurrency = 'KRW' | 'CURRENCY_KRW'
export type PaymentPayMethod = 'CARD' | 'EASY_PAY' | 'MOBILE'
export type PaymentStatus = 'PAID' | 'FAILED' | 'CANCELLED' | 'PENDING' | string
export type RefundStatus = 'REQUESTED' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED' | string
export type SubscriptionStatusCode =
  | 'NONE'
  | 'ACTIVE'
  | 'CANCELED'
  | 'PAST_DUE'
  | 'EXPIRED'
  | string

export type PaymentCustomer = {
  customerId?: string
  fullName?: string
  phoneNumber?: string
  email?: string
}

export type OneTimePaymentPrepareRequest = {
  immediateSupplyAgreed: boolean
  productCode: OneTimeProductCode
  payMethod?: PaymentPayMethod
  refundPolicyAgreed: boolean
  tokenExpirationAgreed: boolean
}

export type OneTimePaymentPrepareResponse = {
  storeId: string
  channelKey: string
  paymentId: string
  orderName: string
  amount: number
  currency: PaymentCurrency
  payMethod?: PaymentPayMethod
  redirectUrl?: string
  customer?: PaymentCustomer
}

export type OneTimePaymentConfirmResponse = {
  paid?: boolean
  paymentId: string
  paymentStatus: PaymentStatus
  tokenGranted?: number
  tokenBalance?: number
}

export type OneTimePaymentRefundRequest = {
  paymentId: string
  reason?: string
}

export type OneTimePaymentRefundResponse = {
  refundRequested: boolean
  refundSucceeded: boolean
  refundStatus: RefundStatus
  paymentId: string
  cancellationId?: string | null
  refundedAmount: number
  currency: PaymentCurrency
  tokenBalance?: number
  failureReason?: string | null
}

export type SubscriptionPrepareRequest = {
  planCode: SubscriptionPlanCode
}

export type SubscriptionPrepareResponse = {
  storeId: string
  channelKey: string
  billingKeyMethod: PaymentPayMethod
  issueId?: string
  issueName?: string
  displayAmount?: number
  amount?: number
  currency?: PaymentCurrency
  redirectUrl?: string
  customer?: PaymentCustomer
}

export type SubscriptionStartRequest = {
  planCode: SubscriptionPlanCode
  billingKey: string
}

export type SubscriptionStartResponse = {
  paid: boolean
  subscriptionActivated: boolean
  paymentId?: string
  paymentStatus?: PaymentStatus
  tokenBalance?: number
  periodTokenAmount?: number
  periodTokenRemaining?: number
  currentPeriodEnd?: string | null
  nextPaymentId?: string | null
  nextPaymentScheduledAt?: string | null
}

export type SubscriptionStatus = {
  subscribed: boolean
  accessActive: boolean
  status: SubscriptionStatusCode
  planCode: SubscriptionPlanCode | null
  planName: string | null
  scheduledPlanCode: SubscriptionPlanCode | null
  scheduledPlanName: string | null
  amount: number
  currency: PaymentCurrency | null
  billingPeriodDays: number | null
  billingAnchorDay: number | null
  periodTokenAmount: number
  periodTokenRemaining: number
  weeklyQuestionLimit: number | null
  currentPeriodStart: string | null
  currentPeriodEnd: string | null
  canceledAt: string | null
  nextPaymentId: string | null
  nextPaymentScheduledAt: string | null
}

export type SubscriptionCancelResponse = SubscriptionStatus

export type SubscriptionChangePlanResponse = {
  changeType: 'UPGRADE' | 'DOWNGRADE' | 'SAME_PLAN' | string
  changedImmediately: boolean
  scheduledForNextPeriod: boolean
  currentPlanCode: SubscriptionPlanCode
  scheduledPlanCode: SubscriptionPlanCode | null
  paymentId?: string | null
  chargedAmount: number
  currency: PaymentCurrency
  additionalTokenAmount: number
  periodTokenAmount: number
  periodTokenRemaining: number
  currentPeriodEnd: string | null
  nextPaymentId: string | null
  nextPaymentScheduledAt: string | null
}

export type PaymentHistoryItem = {
  paymentId: string
  orderName?: string
  productCode?: OneTimeProductCode | SubscriptionPlanCode | string
  amount?: number
  currency?: PaymentCurrency
  paymentStatus?: PaymentStatus
  status?: PaymentStatus
  paidAt?: string | null
  createdAt?: string | null
  refundStatus?: RefundStatus | null
  refundable?: boolean
}

export type PaymentDomainErrorBody = {
  code?: string
  message?: string
  details?: Record<string, unknown>
  timestamp?: string
}

export class PaymentApiError extends Error {
  code?: string
  status: number

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'PaymentApiError'
    this.status = status
    this.code = code
  }
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''

export async function prepareOneTimePayment(
  request: OneTimePaymentPrepareRequest,
): Promise<OneTimePaymentPrepareResponse> {
  return postJson('/api/v1/payments/one-time/prepare', request)
}

export async function confirmOneTimePayment(paymentId: string): Promise<OneTimePaymentConfirmResponse> {
  return postJson('/api/v1/payments/one-time/confirm', { paymentId })
}

export async function refundOneTimePayment(
  request: OneTimePaymentRefundRequest,
): Promise<OneTimePaymentRefundResponse> {
  return postJson('/api/v1/payments/one-time/refund', request)
}

export async function getPaymentHistory(): Promise<PaymentHistoryItem[]> {
  const paymentHistory = await getJson<PaymentHistoryItem[] | null>('/api/v1/payments')
  return paymentHistory ?? []
}

export async function getMySubscription(): Promise<SubscriptionStatus | null> {
  try {
    return await getJson<SubscriptionStatus | null>('/api/v1/subscriptions/me')
  } catch (error) {
    if (error instanceof PaymentApiError && error.status === 404) {
      return null
    }

    throw error
  }
}

export async function prepareSubscription(
  request: SubscriptionPrepareRequest,
): Promise<SubscriptionPrepareResponse> {
  return postJson('/api/v1/subscriptions/prepare', request)
}

export async function startSubscription(
  request: SubscriptionStartRequest,
): Promise<SubscriptionStartResponse> {
  return postJson('/api/v1/subscriptions/start', request)
}

export async function cancelSubscription(): Promise<SubscriptionCancelResponse> {
  return postJson('/api/v1/subscriptions/cancel', {})
}

export async function changeSubscriptionPlan(
  planCode: SubscriptionPlanCode,
): Promise<SubscriptionChangePlanResponse> {
  return postJson('/api/v1/subscriptions/change-plan', { planCode })
}

async function getJson<T>(path: string): Promise<T> {
  const response = await sessionFetch(`${apiBaseUrl}${path}`)

  return handleJsonResponse<T>(response)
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

    const text = await response.text()

    if (!text) {
      return undefined as T
    }

    return JSON.parse(text) as T
  }

  let body: PaymentDomainErrorBody | null = null

  try {
    body = (await response.json()) as PaymentDomainErrorBody
  } catch {
    // Keep the generic payment error when the backend returns no JSON body.
  }

  throw new PaymentApiError(
    body?.message || 'Payment request failed',
    response.status,
    body?.code,
  )
}
