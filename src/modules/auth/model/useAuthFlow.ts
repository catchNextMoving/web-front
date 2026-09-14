import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getCurrentUser,
  getGoogleLoginUrl,
  logout,
  updateMyProfile,
  type AuthUser,
  type UpdateMyProfileInput,
} from '../api/auth'
import { listenSessionExpired } from '../../../shared/api/session'
import { refreshCsrfCookie } from '../../../shared/api/client.ts'
import { pushAnalyticsEvent, setAnalyticsUserId } from '../../../shared/lib/analytics'
import type { Translator } from '../../../shared/types'

type ToastTone = 'error' | 'info' | 'success'

export type UseAuthFlowOptions = {
  isAuthCallback: boolean
  onAuthCallbackComplete: () => void
  onLoginCompleted?: (user: AuthUser) => void
  onSessionCleared?: () => void
  showToast: (message: string, tone?: ToastTone) => void
  t: Translator
}

export type LogoutLifecycle = {
  beforeRequest?: () => void
  onFailure?: () => void
}

export function useAuthFlow({
  isAuthCallback,
  onAuthCallbackComplete,
  onLoginCompleted,
  onSessionCleared,
  showToast,
  t,
}: UseAuthFlowOptions) {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null)
  const initialAuthCallbackRef = useRef(isAuthCallback)
  const authUserRef = useRef<AuthUser | null>(null)
  const authRevisionRef = useRef(0)

  const applyAuthUser = useCallback((user: AuthUser | null) => {
    authRevisionRef.current += 1
    authUserRef.current = user
    // Update synchronously, before login events or navigation can use the previous identity.
    setAnalyticsUserId(user?.accountId)
    setAuthUser(user)
    if (!user) onSessionCleared?.()
  }, [onSessionCleared])

  useEffect(() => {
    let isMounted = true
    const revision = authRevisionRef.current

    if (!initialAuthCallbackRef.current) {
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
    })
  }, [applyAuthUser, showToast, t])

  useEffect(() => {
    if (!isAuthCallback) {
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
          onLoginCompleted?.(user)
        } else {
          pushAnalyticsEvent('login_failed', {
            reason: 'empty_user',
          })
          showToast(t('auth.loginFailed'), 'error')
        }

        onAuthCallbackComplete()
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
        onAuthCallbackComplete()
      })

    return () => {
      isMounted = false
    }
  }, [applyAuthUser, isAuthCallback, onAuthCallbackComplete, onLoginCompleted, showToast, t])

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
    handleGoogleLogin,
    handleLogout,
    refreshCurrentUser,
    updateCurrentUserProfile,
  }
}
