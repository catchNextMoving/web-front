import { useEffect, useRef, useState } from 'react'
import { SessionApiError } from '../../lib/api/client'
import {
  confirmOneTimePayment,
  startSubscription,
  type SubscriptionPlanCode,
} from '../../lib/api/payment'
import type { Translator } from '../../types'
import {
  clearPendingOneTimePayment,
  clearPendingSubscription,
  readPendingOneTimePayment,
  readPendingSubscription,
} from './portone'

export type PaymentRedirectStatus = 'pending' | 'success' | 'error'

type UsePaymentRedirectResultOptions = {
  onAuthUserRefresh: () => Promise<void>
  searchParams: URLSearchParams
  t: Translator
}

export function usePaymentRedirectResult({
  onAuthUserRefresh,
  searchParams,
  t,
}: UsePaymentRedirectResultOptions) {
  const [status, setStatus] = useState<PaymentRedirectStatus>('pending')
  const [message, setMessage] = useState(t('payment.redirect.checkingMessage'))
  const handledRef = useRef(false)

  useEffect(() => {
    if (handledRef.current) {
      return
    }

    handledRef.current = true

    async function handleRedirect() {
      const errorCode = searchParams.get('code')
      const errorMessage = searchParams.get('message')

      if (errorCode) {
        setStatus('error')
        setMessage(errorMessage || t('payment.redirect.notCompleted'))
        return
      }

      const billingKey = searchParams.get('billingKey')

      if (billingKey) {
        await handleSubscriptionRedirect(billingKey)
        return
      }

      await handleOneTimePaymentRedirect()
    }

    async function handleOneTimePaymentRedirect() {
      const pendingPayment = readPendingOneTimePayment()
      const paymentId = searchParams.get('paymentId') || pendingPayment?.paymentId

      if (!paymentId) {
        setStatus('error')
        setMessage(t('payment.redirect.notFound'))
        return
      }

      try {
        const result = await confirmOneTimePayment(paymentId)
        clearPendingOneTimePayment()
        await onAuthUserRefresh()

        if (result.paymentStatus === 'PAID' || result.paid) {
          setStatus('success')
          setMessage(t('payment.redirect.completed'))
          return
        }

        setStatus('error')
        setMessage(t('payment.redirect.confirmPending'))
      } catch (error) {
        setStatus('error')
        setMessage(
          error instanceof SessionApiError
            ? t('payment.redirect.confirmFailed')
            : error instanceof Error
              ? error.message
              : t('payment.redirect.confirmFailed'),
        )
      }
    }

    async function handleSubscriptionRedirect(billingKey: string) {
      const pendingSubscription = readPendingSubscription()
      const planCode = searchParams.get('planCode') || pendingSubscription?.planCode

      if (!isSubscriptionPlanCode(planCode)) {
        setStatus('error')
        setMessage(t('payment.redirect.noSubscriptionPlan'))
        return
      }

      try {
        const result = await startSubscription({
          billingKey,
          planCode,
        })
        clearPendingSubscription()
        await onAuthUserRefresh()

        if (result.subscriptionActivated) {
          setStatus('success')
          setMessage(t('payment.redirect.subscriptionActive'))
          return
        }

        setStatus('error')
        setMessage(t('payment.redirect.subscriptionPending'))
      } catch (error) {
        setStatus('error')
        setMessage(
          error instanceof SessionApiError
            ? t('payment.redirect.subscriptionFailed')
            : error instanceof Error
              ? error.message
              : t('payment.redirect.subscriptionFailed'),
        )
      }
    }

    void handleRedirect()
  }, [onAuthUserRefresh, searchParams, t])

  return {
    message,
    status,
  }
}

function isSubscriptionPlanCode(value: string | null | undefined): value is SubscriptionPlanCode {
  return value === 'plus' || value === 'plus_x2'
}
