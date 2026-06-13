import { useEffect, useRef, useState } from 'react'
import type { NavigateFunction } from 'react-router-dom'
import {
  getCurrentUser,
  getGoogleLoginUrl,
  logout,
  startPhoneVerification,
  type AuthUser,
} from '../../lib/api/auth'
import { pushAnalyticsEvent } from '../../lib/analytics'
import type { Page, Translator } from '../../types'

type ToastTone = 'error' | 'info' | 'success'

type UseAuthFlowOptions = {
  page: Page
  routerNavigate: NavigateFunction
  showToast: (message: string, tone?: ToastTone) => void
  t: Translator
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

  useEffect(() => {
    let isMounted = true

    if (initialPageRef.current !== 'authCallback') {
      getCurrentUser()
        .then((user) => {
          if (isMounted) {
            setAuthUser(user)
          }
        })
        .catch(() => {
          if (isMounted) {
            setAuthUser(null)
          }
        })
    }

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    if (page !== 'authCallback') {
      return
    }

    let isMounted = true

    getCurrentUser()
      .then((user) => {
        if (!isMounted) {
          return
        }

        if (user) {
          setAuthUser(user)
          pushAnalyticsEvent('login_complete', {
            identity_verified: Boolean(user.identityVerified),
            method: user.provider,
            user_status: user.status ?? 'unknown',
          })
          if (shouldShowPhoneVerificationPrompt(user)) {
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
        if (!isMounted) {
          return
        }

        showToast(t('auth.loginFailed'), 'error')
        pushAnalyticsEvent('login_failed', {
          reason: 'current_user_request_failed',
        })
        routerNavigate('/', { replace: true })
      })

    return () => {
      isMounted = false
    }
  }, [page, routerNavigate, showToast, t])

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

  async function handleLogout() {
    try {
      await logout()
      pushAnalyticsEvent('logout_complete')
      setAuthUser(null)
      setShowPhoneVerificationPrompt(false)
    } catch {
      showToast(t('auth.logoutFailed'), 'error')
    }
  }

  async function refreshCurrentUser() {
    const user = await getCurrentUser()
    setAuthUser(user)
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
      const result = await startPhoneVerification()

      if (result.redirectUrl) {
        window.location.assign(result.redirectUrl)
        return
      }

      showToast(t('auth.phoneVerificationStartPending'), 'info')
    } catch {
      pushAnalyticsEvent('phone_verification_start_failed', {
        reason: 'request_failed',
      })
      showToast(t('auth.phoneVerificationStartFailed'), 'error')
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
