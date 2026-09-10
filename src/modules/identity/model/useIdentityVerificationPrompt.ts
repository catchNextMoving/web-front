import { useCallback, useRef, useState } from 'react'
import { isPhoneVerificationPromptEnabled } from '../../../shared/config/featureFlags'
import { pushAnalyticsEvent } from '../../../shared/lib/analytics'
import type { KrIdentityVerificationCompleteResponse } from '../api/identity'
import type { Translator } from '../../../shared/types'
import {
  getIdentityVerificationErrorMessage,
  runKrIdentityVerification,
} from './identityVerificationFlow'

export type IdentityVerificationSubject = {
  id: string
  identityVerified?: boolean
}

type ToastTone = 'error' | 'info' | 'success'

type IdentityVerificationPromptOptions = {
  showToast: (message: string, tone?: ToastTone) => void
  t: Translator
}

export function useIdentityVerificationPrompt({
  showToast,
  t,
}: IdentityVerificationPromptOptions) {
  const subjectRef = useRef<IdentityVerificationSubject | null>(null)
  const [showPhoneVerificationPrompt, setShowPhoneVerificationPrompt] = useState(false)

  const showPromptForUser = useCallback((nextUser: IdentityVerificationSubject) => {
    if (!isPhoneVerificationPromptEnabled || !shouldShowPhoneVerificationPrompt(nextUser)) {
      return
    }

    subjectRef.current = nextUser
    pushAnalyticsEvent('phone_verification_prompt_shown', {
      source: 'auth_callback',
    })
    setShowPhoneVerificationPrompt(true)
  }, [])

  const resetIdentityVerificationPrompt = useCallback(() => {
    subjectRef.current = null
    setShowPhoneVerificationPrompt(false)
  }, [])

  function dismissPhoneVerificationPrompt() {
    if (subjectRef.current) {
      markPhoneVerificationPromptSeen(subjectRef.current.id)
    }
    pushAnalyticsEvent('phone_verification_prompt_dismissed')
    setShowPhoneVerificationPrompt(false)
  }

  async function handleStartPhoneVerification(onVerificationComplete: () => Promise<unknown>) {
    const subject = subjectRef.current
    if (subjectRef.current) {
      markPhoneVerificationPromptSeen(subjectRef.current.id)
    }
    setShowPhoneVerificationPrompt(false)
    pushAnalyticsEvent('phone_verification_start', {
      source: 'prompt_or_account',
    })

    try {
      const result = await runKrIdentityVerification()

      // A result from an ended session must not refresh or notify the next session.
      if (subjectRef.current !== subject) return

      if (!result) {
        showToast(t('identity.toast.windowPending'), 'info')
        return
      }

      await onVerificationComplete()
      if (subjectRef.current !== subject) return
      showToast(identityVerificationToastMessage(result, t), result.verified ? 'success' : 'error')
    } catch (error) {
      if (subjectRef.current !== subject) return
      pushAnalyticsEvent('phone_verification_start_failed', {
        reason: 'request_failed',
      })
      showToast(getIdentityVerificationErrorMessage(error, t('identity.toast.failed')), 'error')
    }
  }

  return {
    dismissPhoneVerificationPrompt,
    handleStartPhoneVerification,
    resetIdentityVerificationPrompt,
    showPhoneVerificationPrompt,
    showPromptForUser,
  }
}

function phoneVerificationPromptKey(userId: string) {
  return `catchnexttrading:phone-verification-prompt-seen:${userId}`
}

function shouldShowPhoneVerificationPrompt(user: IdentityVerificationSubject) {
  return !user.identityVerified && !window.localStorage.getItem(phoneVerificationPromptKey(user.id))
}

function markPhoneVerificationPromptSeen(userId: string) {
  window.localStorage.setItem(phoneVerificationPromptKey(userId), 'true')
}

function identityVerificationToastMessage(
  result: KrIdentityVerificationCompleteResponse,
  t: Translator,
) {
  if (!result.verified) {
    return t('identity.toast.failed')
  }

  if (result.trialGranted) {
    return t('identity.toast.completedWithTrial')
  }

  if (result.duplicateIdentity) {
    return t('identity.toast.completedDuplicate')
  }

  return t('identity.toast.completed')
}
