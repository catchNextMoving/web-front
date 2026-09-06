import { useCallback, useEffect, useRef, useState } from 'react'
import type { NavigateFunction } from 'react-router-dom'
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
import { pushAnalyticsEvent, setAnalyticsUserId } from '../../lib/analytics'
import type { Page, Translator } from '../../types'
import { useIdentityVerificationPrompt } from '../identity/useIdentityVerificationPrompt'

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
  const initialPageRef = useRef(page)
  const authUserRef = useRef<AuthUser | null>(null)
  const authRevisionRef = useRef(0)
  const {
    dismissPhoneVerificationPrompt,
    handleStartPhoneVerification,
    resetIdentityVerificationPrompt,
    showPhoneVerificationPrompt,
    showPromptForUser,
  } = useIdentityVerificationPrompt({
    onVerificationComplete: refreshCurrentUser,
    showToast,
    t,
    user: authUser,
  })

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
      resetIdentityVerificationPrompt()
    })
  }, [applyAuthUser, resetIdentityVerificationPrompt, showToast, t])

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
          showPromptForUser(user)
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
  }, [applyAuthUser, page, routerNavigate, showPromptForUser, showToast, t])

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
      resetIdentityVerificationPrompt()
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
