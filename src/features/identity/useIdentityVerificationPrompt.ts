import { useCallback, useState } from 'react'
import { isPhoneVerificationPromptEnabled } from '../../config/featureFlags'
import { pushAnalyticsEvent } from '../../lib/analytics'
import type { AuthUser } from '../../lib/api/auth'
import type { KrIdentityVerificationCompleteResponse } from '../../lib/api/identity'
import type { Translator } from '../../types'
import {
  getIdentityVerificationErrorMessage,
  runKrIdentityVerification,
} from './identityVerificationFlow'

type ToastTone = 'error' | 'info' | 'success'

type IdentityVerificationPromptOptions = {
  onVerificationComplete: () => Promise<unknown>
  showToast: (message: string, tone?: ToastTone) => void
  t: Translator
  user: AuthUser | null
}

export function useIdentityVerificationPrompt({
  onVerificationComplete,
  showToast,
  t,
  user,
}: IdentityVerificationPromptOptions) {
  const [showPhoneVerificationPrompt, setShowPhoneVerificationPrompt] = useState(false)

  const showPromptForUser = useCallback((nextUser: AuthUser) => {
    if (!isPhoneVerificationPromptEnabled || !shouldShowPhoneVerificationPrompt(nextUser)) {
      return
    }

    pushAnalyticsEvent('phone_verification_prompt_shown', {
      source: 'auth_callback',
    })
    setShowPhoneVerificationPrompt(true)
  }, [])

  const resetIdentityVerificationPrompt = useCallback(() => {
    setShowPhoneVerificationPrompt(false)
  }, [])

  function dismissPhoneVerificationPrompt() {
    if (user) {
      markPhoneVerificationPromptSeen(user.id)
    }
    pushAnalyticsEvent('phone_verification_prompt_dismissed')
    setShowPhoneVerificationPrompt(false)
  }

  async function handleStartPhoneVerification() {
    if (user) {
      markPhoneVerificationPromptSeen(user.id)
    }
    setShowPhoneVerificationPrompt(false)
    pushAnalyticsEvent('phone_verification_start', {
      source: 'prompt_or_account',
    })

    try {
      const result = await runKrIdentityVerification()

      if (!result) {
        showToast(t('identity.toast.windowPending'), 'info')
        return
      }

      await onVerificationComplete()
      showToast(identityVerificationToastMessage(result, t), result.verified ? 'success' : 'error')
    } catch (error) {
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

function shouldShowPhoneVerificationPrompt(user: AuthUser) {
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
