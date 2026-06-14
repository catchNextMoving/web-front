import PortOne, {
  type IssueBillingKeyRequest,
  type IssueBillingKeyResponse,
  type PaymentRequest,
  type PaymentResponse,
} from '@portone/browser-sdk/v2'
import type {
  OneTimePaymentPrepareResponse,
  PaymentCurrency,
  PaymentCustomer,
  SubscriptionPlanCode,
  SubscriptionPrepareResponse,
} from '../../lib/api/payment'

export const pendingOneTimePaymentKey = 'catchnexttrading:pending-one-time-payment'
export const pendingSubscriptionKey = 'catchnexttrading:pending-subscription'

export type PendingOneTimePayment = {
  paymentId: string
}

export type PendingSubscription = {
  planCode: SubscriptionPlanCode
}

export class PortOneClientError extends Error {
  code?: string

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'PortOneClientError'
    this.code = code
  }
}

export async function requestOneTimePayment(
  preparedPayment: OneTimePaymentPrepareResponse,
  fallbackCustomer?: PaymentCustomer,
): Promise<PaymentResponse | null> {
  savePendingOneTimePayment({
    paymentId: preparedPayment.paymentId,
  })

  const response = await PortOne.requestPayment({
    channelKey: preparedPayment.channelKey,
    currency: normalizeCurrency(preparedPayment.currency),
    customer: mergePaymentCustomer(preparedPayment.customer, fallbackCustomer),
    orderName: preparedPayment.orderName,
    payMethod: preparedPayment.payMethod ?? 'CARD',
    paymentId: preparedPayment.paymentId,
    redirectUrl: preparedPayment.redirectUrl,
    storeId: preparedPayment.storeId,
    totalAmount: preparedPayment.amount,
  } satisfies PaymentRequest)

  if (response?.code) {
    throw new PortOneClientError(response.message ?? '', response.code)
  }

  return response ?? null
}

export async function requestSubscriptionBillingKey(
  preparedSubscription: SubscriptionPrepareResponse,
  planCode: SubscriptionPlanCode,
  fallbackCustomer?: PaymentCustomer,
): Promise<IssueBillingKeyResponse | null> {
  savePendingSubscription({
    planCode,
  })

  const response = await PortOne.requestIssueBillingKey({
    billingKeyMethod: preparedSubscription.billingKeyMethod,
    channelKey: preparedSubscription.channelKey,
    currency: normalizeCurrency(preparedSubscription.currency ?? 'KRW'),
    customer: mergePaymentCustomer(preparedSubscription.customer, fallbackCustomer),
    displayAmount: preparedSubscription.displayAmount ?? preparedSubscription.amount,
    issueId: preparedSubscription.issueId,
    issueName: preparedSubscription.issueName,
    redirectUrl: preparedSubscription.redirectUrl,
    storeId: preparedSubscription.storeId,
  } satisfies IssueBillingKeyRequest)

  if (response?.code) {
    throw new PortOneClientError(response.message ?? '', response.code)
  }

  return response ?? null
}

export function savePendingOneTimePayment(payment: PendingOneTimePayment) {
  window.sessionStorage.setItem(pendingOneTimePaymentKey, JSON.stringify(payment))
}

export function readPendingOneTimePayment(): PendingOneTimePayment | null {
  return readSessionJson<PendingOneTimePayment>(pendingOneTimePaymentKey)
}

export function clearPendingOneTimePayment() {
  window.sessionStorage.removeItem(pendingOneTimePaymentKey)
}

export function savePendingSubscription(subscription: PendingSubscription) {
  window.sessionStorage.setItem(pendingSubscriptionKey, JSON.stringify(subscription))
}

export function readPendingSubscription(): PendingSubscription | null {
  return readSessionJson<PendingSubscription>(pendingSubscriptionKey)
}

export function clearPendingSubscription() {
  window.sessionStorage.removeItem(pendingSubscriptionKey)
}

function normalizeCurrency(currency: PaymentCurrency) {
  return currency === 'CURRENCY_KRW' ? 'KRW' : currency
}

function mergePaymentCustomer(
  preparedCustomer?: PaymentCustomer,
  fallbackCustomer?: PaymentCustomer,
): PaymentCustomer | undefined {
  const customer = {
    customerId: preparedCustomer?.customerId || fallbackCustomer?.customerId,
    email: preparedCustomer?.email || fallbackCustomer?.email,
    fullName: preparedCustomer?.fullName || fallbackCustomer?.fullName,
    phoneNumber: preparedCustomer?.phoneNumber || fallbackCustomer?.phoneNumber,
  }

  if (!customer.customerId && !customer.email && !customer.fullName && !customer.phoneNumber) {
    return undefined
  }

  return customer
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
