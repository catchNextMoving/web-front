import { useState } from 'react'
import type { AuthUser } from '../../lib/api/auth'
import { SessionApiError } from '../../lib/api/client'
import {
  confirmOneTimePayment,
  PaymentApiError,
  type PaymentCustomer,
  prepareOneTimePayment,
  prepareSubscription,
  startSubscription,
} from '../../lib/api/payment'
import type { Translator } from '../../types'
import {
  clearPendingOneTimePayment,
  clearPendingSubscription,
  PortOneClientError,
  requestOneTimePayment,
  requestSubscriptionBillingKey,
} from './portone'
import type { PricingPlan } from './pricingPlans'

type ToastTone = 'error' | 'info' | 'success'

const emptyOneTimeAgreements: OneTimeAgreements = {
  expiration: false,
  immediateGrant: false,
  refund: false,
}

type OneTimeAgreements = {
  expiration: boolean
  immediateGrant: boolean
  refund: boolean
}

type UsePricingPaymentOptions = {
  onAuthUserRefresh: () => Promise<void>
  showToast: (message: string, tone?: ToastTone) => void
  t: Translator
  user: AuthUser | null
}

export function usePricingPayment({
  onAuthUserRefresh,
  showToast,
  t,
  user,
}: UsePricingPaymentOptions) {
  const [oneTimeAgreements, setOneTimeAgreements] = useState<OneTimeAgreements>(emptyOneTimeAgreements)
  const [pendingOneTimePlan, setPendingOneTimePlan] = useState<PricingPlan | null>(null)
  const [processingCode, setProcessingCode] = useState<string | null>(null)

  function setOneTimeAgreement(key: keyof OneTimeAgreements, value: boolean) {
    setOneTimeAgreements((current) => ({
      ...current,
      [key]: value,
    }))
  }

  function closeOneTimeAgreementDialog() {
    if (processingCode) {
      return
    }

    setPendingOneTimePlan(null)
    setOneTimeAgreements(emptyOneTimeAgreements)
  }

  async function handlePlanSelect(plan: PricingPlan) {
    if (!user) {
      showToast(t('auth.loginRequired'), 'info')
      return
    }

    if (plan.kind === 'oneTime' && plan.productCode) {
      setOneTimeAgreements(emptyOneTimeAgreements)
      setPendingOneTimePlan(plan)
      return
    }

    const code = plan.productCode ?? plan.planCode

    if (!code) {
      return
    }

    setProcessingCode(code)

    try {
      if (plan.kind === 'subscription' && plan.planCode) {
        await runSubscriptionPayment(plan)
      }
    } catch (error) {
      showToast(getPaymentErrorMessage(error, t), 'error')
    } finally {
      setProcessingCode(null)
    }
  }

  async function confirmOneTimePaymentAgreement() {
    if (!pendingOneTimePlan?.productCode) {
      return
    }

    if (!hasRequiredOneTimeAgreements(oneTimeAgreements)) {
      showToast(t('payment.pricing.agreementRequired'), 'info')
      return
    }

    setProcessingCode(pendingOneTimePlan.productCode)

    try {
      await runOneTimePayment(pendingOneTimePlan)
      setPendingOneTimePlan(null)
      setOneTimeAgreements(emptyOneTimeAgreements)
    } catch (error) {
      showToast(getPaymentErrorMessage(error, t), 'error')
    } finally {
      setProcessingCode(null)
    }
  }

  async function runOneTimePayment(plan: PricingPlan) {
    if (!plan.productCode) {
      return
    }

    const preparedPayment = await prepareOneTimePayment({
      immediateSupplyAgreed: Boolean(oneTimeAgreements.immediateGrant),
      payMethod: 'CARD',
      productCode: plan.productCode,
      refundPolicyAgreed: Boolean(oneTimeAgreements.refund),
      tokenExpirationAgreed: Boolean(oneTimeAgreements.expiration),
    })
    const portOneResult = await requestOneTimePayment(preparedPayment, authUserToPaymentCustomer(user))

    if (!portOneResult) {
      showToast(t('payment.pricing.paymentWindowPending'), 'info')
      return
    }

    const confirmResult = await confirmOneTimePayment(portOneResult.paymentId || preparedPayment.paymentId)
    clearPendingOneTimePayment()
    await onAuthUserRefresh()

    if (confirmResult.paymentStatus === 'PAID' || confirmResult.paid) {
      showToast(t('payment.pricing.paymentCompleted'), 'success')
      return
    }

    showToast(t('payment.pricing.paymentConfirmPending'), 'info')
  }

  async function runSubscriptionPayment(plan: PricingPlan) {
    if (!plan.planCode) {
      return
    }

    const preparedSubscription = await prepareSubscription({
      planCode: plan.planCode,
    })
    const billingKeyResult = await requestSubscriptionBillingKey(
      preparedSubscription,
      plan.planCode,
      authUserToPaymentCustomer(user),
    )

    if (!billingKeyResult) {
      showToast(t('payment.pricing.billingWindowPending'), 'info')
      return
    }

    const startResult = await startSubscription({
      billingKey: billingKeyResult.billingKey,
      planCode: plan.planCode,
    })
    clearPendingSubscription()
    await onAuthUserRefresh()

    if (startResult.subscriptionActivated) {
      showToast(t('payment.pricing.subscriptionActive'), 'success')
      return
    }

    showToast(t('payment.pricing.subscriptionPending'), 'info')
  }

  return {
    closeOneTimeAgreementDialog,
    confirmOneTimePaymentAgreement,
    handlePlanSelect,
    oneTimeAgreements,
    pendingOneTimePlan,
    processingCode,
    setOneTimeAgreement,
  }
}

function getPaymentErrorMessage(error: unknown, t: Translator) {
  if (error instanceof SessionApiError) {
    return t('payment.pricing.errorFallback')
  }

  if (error instanceof PaymentApiError) {
    return error.message
  }

  if (error instanceof PortOneClientError) {
    return error.message || t('payment.pricing.errorFallback')
  }

  if (error instanceof Error) {
    return error.message
  }

  return t('payment.pricing.errorFallback')
}

function hasRequiredOneTimeAgreements(agreements: OneTimeAgreements) {
  return agreements.expiration && agreements.immediateGrant && agreements.refund
}

function authUserToPaymentCustomer(user: AuthUser | null): PaymentCustomer | undefined {
  if (!user) {
    return undefined
  }

  return {
    customerId: user.id,
    email: user.email,
    fullName: user.name,
  }
}
