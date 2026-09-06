import { useCallback, useEffect, useRef, useState } from 'react'
import type { NavigateFunction } from 'react-router-dom'
import { isPhoneVerificationPromptEnabled } from '../../config/featureFlags'
import {
  getCurrentUser,
  getGoogleLoginUrl,
  logout,
  updateMyProfile,
  type AuthUser,
  type UpdateMyProfileInput,
} from '../../lib/api/auth'
import { listenSessionExpired } from '../../lib/api/session'
import { refreshCsrfCookie } from '../../lib/api/client.ts'
import {
  getIdentityVerificationErrorMessage,
  runKrIdentityVerification,
} from '../identity/identityVerificationFlow'
import type { KrIdentityVerificationCompleteResponse } from '../../lib/api/identity'
import { pushAnalyticsEvent, setAnalyticsUserId } from '../../lib/analytics'
import type { Page, Translator } from '../../types'

type ToastTone = 'error' | 'info' | 'success'

type UseAuthFlowOptions = {
  page: Page
  routerNavigate: NavigateFunction
  showToast: (message: string, tone?: ToastTone) => void
  t: Translator
}

export type LogoutLifecycle = {
  beforeRequest?: () => void
  onFailure?: () => void
}

export function useAuthFlow({
  page,
  routerNavigate,
  showToast,
  t,
}: UseAuthFlowOptions) {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null)
  const [showPhoneVerificationPrompt, setShowPhoneVerificationPrompt] = useState(false)
  const initialPageRef = useRef(page)
  const authUserRef = useRef<AuthUser | null>(null)
  const authRevisionRef = useRef(0)

  const applyAuthUser = useCallback((user: AuthUser | null) => {
    authRevisionRef.current += 1
    authUserRef.current = user
    // Update synchronously, before login events or navigation can use the previous identity.
    setAnalyticsUserId(user?.accountId)
    setAuthUser(user)
  }, [])

  useEffect(() => {
    let isMounted = true
    const revision = authRevisionRef.current

    if (initialPageRef.current !== 'authCallback') {
      refreshCsrfCookie()
        .then(getCurrentUser)
        .then((user) => {
          if (isMounted && revision === authRevisionRef.current) {
            applyAuthUser(user)
          }
        })
        .catch(() => {
          if (isMounted && revision === authRevisionRef.current) {
            applyAuthUser(null)
          }
        })
    }

    return () => {
      isMounted = false
    }
  }, [applyAuthUser])

  useEffect(() => {
    return listenSessionExpired(() => {
      if (authUserRef.current) {
        showToast(t('auth.sessionExpired'), 'info')
      }

      applyAuthUser(null)
      setShowPhoneVerificationPrompt(false)
    })
  }, [applyAuthUser, showToast, t])

  useEffect(() => {
    if (page !== 'authCallback') {
      return
    }

    let isMounted = true
    const revision = authRevisionRef.current

    refreshCsrfCookie()
      .then(getCurrentUser)
      .then((user) => {
        if (!isMounted || revision !== authRevisionRef.current) {
          return
        }

        applyAuthUser(user)
        if (user) {
          pushAnalyticsEvent('login_complete', {
            identity_verified: Boolean(user.identityVerified),
            method: user.provider,
            user_status: user.status ?? 'unknown',
          })
          if (isPhoneVerificationPromptEnabled && shouldShowPhoneVerificationPrompt(user)) {
            pushAnalyticsEvent('phone_verification_prompt_shown', {
              source: 'auth_callback',
            })
            setShowPhoneVerificationPrompt(true)
          }
        } else {
          pushAnalyticsEvent('login_failed', {
            reason: 'empty_user',
          })
          showToast(t('auth.loginFailed'), 'error')
        }

        routerNavigate('/', { replace: true })
      })
      .catch(() => {
        if (!isMounted || revision !== authRevisionRef.current) {
          return
        }

        applyAuthUser(null)
        showToast(t('auth.loginFailed'), 'error')
        pushAnalyticsEvent('login_failed', {
          reason: 'current_user_request_failed',
        })
        routerNavigate('/', { replace: true })
      })

    return () => {
      isMounted = false
    }
  }, [applyAuthUser, page, routerNavigate, showToast, t])

  function handleGoogleLogin() {
    try {
      pushAnalyticsEvent('login_start', {
        method: 'google',
      })
      window.location.assign(getGoogleLoginUrl())
    } catch {
      pushAnalyticsEvent('login_failed', {
        reason: 'redirect_failed',
      })
      showToast(t('auth.loginFailed'), 'error')
    }
  }

  async function handleLogout({
    beforeRequest,
    onFailure,
  }: LogoutLifecycle = {}) {
    try {
      beforeRequest?.()
      await logout()
      applyAuthUser(null)
      pushAnalyticsEvent('logout_complete')
      setShowPhoneVerificationPrompt(false)
    } catch {
      onFailure?.()
      showToast(t('auth.logoutFailed'), 'error')
    }
  }

  async function refreshCurrentUser() {
    const revision = authRevisionRef.current
    const user = await getCurrentUser()
    if (revision === authRevisionRef.current) {
      applyAuthUser(user)
    }
    return authUserRef.current
  }

  async function updateCurrentUserProfile(input: UpdateMyProfileInput) {
    const revision = authRevisionRef.current
    const user = await updateMyProfile(input)
    if (revision === authRevisionRef.current) {
      applyAuthUser(user)
    }
    return user
  }

  function dismissPhoneVerificationPrompt() {
    if (authUser) {
      markPhoneVerificationPromptSeen(authUser.id)
    }
    pushAnalyticsEvent('phone_verification_prompt_dismissed')
    setShowPhoneVerificationPrompt(false)
  }

  async function handleStartPhoneVerification() {
    if (authUser) {
      markPhoneVerificationPromptSeen(authUser.id)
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

      await refreshCurrentUser()
      showToast(identityVerificationToastMessage(result, t), result.verified ? 'success' : 'error')
    } catch (error) {
      pushAnalyticsEvent('phone_verification_start_failed', {
        reason: 'request_failed',
      })
      showToast(getIdentityVerificationErrorMessage(error, t('identity.toast.failed')), 'error')
    }
  }

  return {
    authUser,
    dismissPhoneVerificationPrompt,
    handleGoogleLogin,
    handleLogout,
    handleStartPhoneVerification,
    refreshCurrentUser,
    showPhoneVerificationPrompt,
    updateCurrentUserProfile,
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
