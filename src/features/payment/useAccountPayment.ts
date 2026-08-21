import { useEffect, useState } from 'react'
import { SessionApiError } from '../../lib/api/client'
import {
  cancelSubscription,
  changeSubscriptionPlan,
  getMySubscription,
  getPaymentHistory,
  refundOneTimePayment,
  type PaymentHistoryItem,
  type SubscriptionPlanCode,
  type SubscriptionStatus,
} from '../../lib/api/payment'
import type { Translator } from '../../types'

type ToastTone = 'error' | 'info' | 'success'
type AsyncStatus = 'idle' | 'loading' | 'success' | 'error'

type UseAccountPaymentOptions = {
  onAuthUserRefresh: () => Promise<void>
  showToast: (message: string, tone?: ToastTone) => void
  t: Translator
}

export function useAccountPayment({
  onAuthUserRefresh,
  showToast,
  t,
}: UseAccountPaymentOptions) {
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null)
  const [payments, setPayments] = useState<PaymentHistoryItem[]>([])
  const [paymentStateStatus, setPaymentStateStatus] = useState<AsyncStatus>('idle')
  const [subscriptionStateStatus, setSubscriptionStateStatus] = useState<AsyncStatus>('idle')
  const [processingAction, setProcessingAction] = useState<string | null>(null)

  function applyPaymentState(result: Awaited<ReturnType<typeof fetchPaymentState>>) {
    if (result.subscription.status === 'fulfilled') {
      setSubscription(result.subscription.value)
      setSubscriptionStateStatus('success')
    } else {
      setSubscriptionStateStatus('error')
    }

    if (result.paymentHistory.status === 'fulfilled') {
      setPayments(result.paymentHistory.value)
      setPaymentStateStatus('success')
    } else {
      setPaymentStateStatus('error')
    }
  }

  useEffect(() => {
    let isMounted = true

    async function loadPaymentState() {
      setPaymentStateStatus('loading')
      setSubscriptionStateStatus('loading')

      const result = await fetchPaymentState()

      if (!isMounted) {
        return
      }

      applyPaymentState(result)
    }

    void loadPaymentState()

    return () => {
      isMounted = false
    }
  }, [])

  async function refreshPaymentState() {
    applyPaymentState(await fetchPaymentState())
  }

  async function handleCancelSubscription() {
    const confirmed = window.confirm(t('payment.account.cancelSubscriptionConfirm'))

    if (!confirmed) {
      return
    }

    setProcessingAction('cancel-subscription')

    try {
      const result = await cancelSubscription()
      setSubscription(result)
      await onAuthUserRefresh()
      showToast(t('payment.account.subscriptionCanceled'), 'success')
    } catch (error) {
      showToast(getAccountPaymentErrorMessage(error, t), 'error')
    } finally {
      setProcessingAction(null)
    }
  }

  async function handleChangePlan(planCode: SubscriptionPlanCode) {
    setProcessingAction(`change-plan-${planCode}`)

    try {
      await changeSubscriptionPlan(planCode)
      await refreshPaymentState()
      await onAuthUserRefresh()
      showToast(t('payment.account.subscriptionPlanUpdated'), 'success')
    } catch (error) {
      showToast(getAccountPaymentErrorMessage(error, t), 'error')
    } finally {
      setProcessingAction(null)
    }
  }

  async function handleRefund(payment: PaymentHistoryItem) {
    const confirmed = window.confirm(t('payment.account.refundConfirm'))

    if (!confirmed) {
      return
    }

    setProcessingAction(`refund-${payment.paymentId}`)

    try {
      const result = await refundOneTimePayment({
        paymentId: payment.paymentId,
        reason: 'USER_REQUESTED',
      })
      await refreshPaymentState()
      await onAuthUserRefresh()
      showToast(
        result.refundSucceeded
          ? t('payment.account.refundCompleted')
          : t('payment.account.refundRequested'),
        result.refundSucceeded ? 'success' : 'info',
      )
    } catch (error) {
      showToast(getAccountPaymentErrorMessage(error, t), 'error')
    } finally {
      setProcessingAction(null)
    }
  }

  return {
    handleCancelSubscription,
    handleChangePlan,
    handleRefund,
    paymentStateStatus,
    payments,
    processingAction,
    subscription,
    subscriptionStateStatus,
  }
}

async function fetchPaymentState() {
  const [subscription, paymentHistory] = await Promise.allSettled([
    getMySubscription(),
    getPaymentHistory(),
  ])

  return {
    paymentHistory,
    subscription,
  }
}

function getAccountPaymentErrorMessage(error: unknown, t: Translator) {
  if (error instanceof SessionApiError) {
    return t('payment.account.requestFailed')
  }

  if (error instanceof Error) {
    return error.message
  }

  return t('payment.account.requestFailed')
}
