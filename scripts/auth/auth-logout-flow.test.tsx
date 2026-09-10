// @vitest-environment jsdom

import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { useAuthFlow } from '../../src/modules/auth/model/useAuthFlow.ts'
import type { AuthUser } from '../../src/modules/auth/api/auth.ts'
import { notifySessionExpired } from '../../src/shared/api/session.ts'
import type { Page, Translator } from '../../src/shared/types.ts'

const analyticsMocks = vi.hoisted(() => ({
  setAnalyticsUserId: vi.fn(),
  pushAnalyticsEvent: vi.fn(),
}))

vi.mock('../../src/shared/lib/analytics', () => analyticsMocks)

const authApiMocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getGoogleLoginUrl: vi.fn(),
  logout: vi.fn(),
  updateMyProfile: vi.fn(),
}))

const clientMocks = vi.hoisted(() => ({
  refreshCsrfCookie: vi.fn(),
}))

vi.mock('../../src/modules/auth/api/auth.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/modules/auth/api/auth.ts')>(),
  getCurrentUser: authApiMocks.getCurrentUser,
  getGoogleLoginUrl: authApiMocks.getGoogleLoginUrl,
  logout: authApiMocks.logout,
  updateMyProfile: authApiMocks.updateMyProfile,
}))

vi.mock('../../src/shared/api/client.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/shared/api/client.ts')>(),
  refreshCsrfCookie: clientMocks.refreshCsrfCookie,
}))

const t = ((key: string) => key) as Translator

beforeEach(() => {
  analyticsMocks.setAnalyticsUserId.mockReset()
  analyticsMocks.pushAnalyticsEvent.mockReset()
  authApiMocks.getCurrentUser.mockReset()
  authApiMocks.getGoogleLoginUrl.mockReset()
  authApiMocks.logout.mockReset()
  authApiMocks.updateMyProfile.mockReset()
  clientMocks.refreshCsrfCookie.mockReset()
  authApiMocks.getCurrentUser.mockResolvedValue(null)
  authApiMocks.getGoogleLoginUrl.mockReturnValue('/oauth2/authorization/google')
  authApiMocks.logout.mockResolvedValue(undefined)
  authApiMocks.updateMyProfile.mockResolvedValue(null)
  clientMocks.refreshCsrfCookie.mockResolvedValue(undefined)
})

afterEach(cleanup)

describe('logout realtime lifecycle', () => {
  test('closes realtime before sending the backend logout request', async () => {
    const order: string[] = []
    authApiMocks.logout.mockImplementation(async () => {
      order.push('logout-request')
    })
    const { result } = renderAuthFlow()

    await act(async () => result.current.handleLogout({
      beforeRequest: () => order.push('realtime-close'),
    }))

    expect(order).toEqual(['realtime-close', 'logout-request'])
  })

  test('requests realtime recovery when the backend logout request fails', async () => {
    const order: string[] = []
    authApiMocks.logout.mockImplementation(async () => {
      order.push('logout-request')
      throw new Error('logout failed')
    })
    const { result, showToast } = renderAuthFlow()

    await act(async () => result.current.handleLogout({
      beforeRequest: () => order.push('realtime-close'),
      onFailure: () => order.push('realtime-resume'),
    }))

    expect(order).toEqual(['realtime-close', 'logout-request', 'realtime-resume'])
    expect(showToast).toHaveBeenCalledWith('auth.logoutFailed', 'error')
  })
})

describe('profile update lifecycle', () => {
  test('replaces the global auth user with the profile PATCH response', async () => {
    const initialUser = createAuthUser({ nickname: '기존 닉네임' })
    const updatedUser = createAuthUser({
      accountTier: 'PAID',
      nickname: '새 닉네임',
      phoneNumber: '+821012345678',
    })
    authApiMocks.getCurrentUser.mockResolvedValue(initialUser)
    authApiMocks.updateMyProfile.mockResolvedValue(updatedUser)
    const { result } = renderAuthFlow()

    await waitFor(() => expect(result.current.authUser).toEqual(initialUser))
    await act(async () => {
      await result.current.updateCurrentUserProfile({
        nickname: '새 닉네임',
        phoneNumber: '010-1234-5678',
      })
    })

    expect(authApiMocks.updateMyProfile).toHaveBeenCalledWith({
      nickname: '새 닉네임',
      phoneNumber: '010-1234-5678',
    })
    expect(result.current.authUser).toEqual(updatedUser)
  })
})

describe('analytics identity lifecycle', () => {
  test('refreshes server-owned tier and keeps PAID when access remains after cancellation', async () => {
    authApiMocks.getCurrentUser.mockResolvedValue(createAuthUser({ accountTier: 'FREE', role: 'admin' }))
    const { result } = renderAuthFlow()
    await waitFor(() => expect(result.current.authUser?.accountTier).toBe('FREE'))
    authApiMocks.getCurrentUser.mockResolvedValue(createAuthUser({ accountTier: 'PAID', role: 'admin' }))
    await act(async () => { await result.current.refreshCurrentUser() })
    expect(result.current.authUser?.accountTier).toBe('PAID')
    await act(async () => { await result.current.refreshCurrentUser() })
    expect(result.current.authUser?.accountTier).toBe('PAID')
    authApiMocks.getCurrentUser.mockResolvedValue(createAuthUser({ accountTier: 'FREE', role: 'admin' }))
    await act(async () => { await result.current.refreshCurrentUser() })
    expect(result.current.authUser?.accountTier).toBe('FREE')
    expect(result.current.authUser?.role).toBe('admin')
  })
  test('restores the service account ID, never the email or OAuth subject', async () => {
    const user = createAuthUser({ accountId: '42' })
    authApiMocks.getCurrentUser.mockResolvedValue(user)
    const { result } = renderAuthFlow()
    await waitFor(() => expect(result.current.authUser).toEqual(user))
    expect(analyticsMocks.setAnalyticsUserId).toHaveBeenLastCalledWith('42')
  })

  test('sets identity before the login event and navigation', async () => {
    authApiMocks.getCurrentUser.mockResolvedValue(createAuthUser({ accountId: '42' }))
    const { routerNavigate } = renderAuthFlow('authCallback')
    await waitFor(() => expect(routerNavigate).toHaveBeenCalled())
    expect(analyticsMocks.setAnalyticsUserId).toHaveBeenCalledWith('42')
    expect(analyticsMocks.pushAnalyticsEvent).toHaveBeenCalledWith('login_complete', expect.any(Object))
    expect(analyticsMocks.setAnalyticsUserId.mock.invocationCallOrder[0])
      .toBeLessThan(analyticsMocks.pushAnalyticsEvent.mock.invocationCallOrder[0])
    expect(analyticsMocks.setAnalyticsUserId.mock.invocationCallOrder[0])
      .toBeLessThan(routerNavigate.mock.invocationCallOrder[0])
  })

  test('does not substitute personal information when accountId is absent', async () => {
    authApiMocks.getCurrentUser.mockResolvedValue(createAuthUser())
    const { result } = renderAuthFlow()
    await waitFor(() => expect(result.current.authUser).not.toBeNull())
    expect(analyticsMocks.setAnalyticsUserId).toHaveBeenLastCalledWith(undefined)
  })

  test('clears identity before logout_complete, but preserves it on logout failure', async () => {
    authApiMocks.getCurrentUser.mockResolvedValue(createAuthUser({ accountId: '42' }))
    const { result } = renderAuthFlow()
    await waitFor(() => expect(result.current.authUser).not.toBeNull())
    authApiMocks.logout.mockRejectedValueOnce(new Error('offline'))
    await act(async () => result.current.handleLogout())
    expect(analyticsMocks.setAnalyticsUserId).toHaveBeenLastCalledWith('42')
    expect(result.current.authUser?.accountId).toBe('42')
    await act(async () => result.current.handleLogout())
    expect(result.current.authUser).toBeNull()
    expect(analyticsMocks.setAnalyticsUserId).toHaveBeenLastCalledWith(undefined)
    expect(analyticsMocks.setAnalyticsUserId.mock.invocationCallOrder.at(-1))
      .toBeLessThan(analyticsMocks.pushAnalyticsEvent.mock.invocationCallOrder.at(-1)!)
  })

  test.each(['refresh', 'profile'] as const)('does not restore a logged-out ID from a late %s response', async (operation) => {
    const user = createAuthUser({ accountId: '42' })
    authApiMocks.getCurrentUser.mockResolvedValue(user)
    const { result } = renderAuthFlow()
    await waitFor(() => expect(result.current.authUser).toEqual(user))
    const pending = deferred<AuthUser>()
    if (operation === 'refresh') authApiMocks.getCurrentUser.mockReturnValueOnce(pending.promise)
    else authApiMocks.updateMyProfile.mockReturnValueOnce(pending.promise)
    let request: Promise<unknown>
    act(() => {
      request = operation === 'refresh'
        ? result.current.refreshCurrentUser()
        : result.current.updateCurrentUserProfile({ nickname: 'updated' })
    })
    await act(async () => result.current.handleLogout())
    await act(async () => {
      pending.resolve(user)
      await request
    })
    expect(result.current.authUser).toBeNull()
    expect(analyticsMocks.setAnalyticsUserId).toHaveBeenLastCalledWith(undefined)
  })

  test('clears identity on expiry and ignores an outstanding refresh', async () => {
    const user = createAuthUser({ accountId: '42' })
    authApiMocks.getCurrentUser.mockResolvedValue(user)
    const { result } = renderAuthFlow()
    await waitFor(() => expect(result.current.authUser).toEqual(user))
    const pending = deferred<AuthUser>()
    authApiMocks.getCurrentUser.mockReturnValueOnce(pending.promise)
    let request: Promise<unknown>
    act(() => { request = result.current.refreshCurrentUser() })
    act(() => notifySessionExpired())
    expect(analyticsMocks.setAnalyticsUserId).toHaveBeenLastCalledWith(undefined)
    await act(async () => { pending.resolve(user); await request })
    expect(result.current.authUser).toBeNull()
    expect(analyticsMocks.setAnalyticsUserId).toHaveBeenCalledTimes(2)
  })

  test('ignores initial restoration after session expiry', async () => {
    const pending = deferred<AuthUser>()
    authApiMocks.getCurrentUser.mockReturnValue(pending.promise)
    const { result } = renderAuthFlow()
    await waitFor(() => expect(authApiMocks.getCurrentUser).toHaveBeenCalled())
    act(() => notifySessionExpired())
    await act(async () => pending.resolve(createAuthUser({ accountId: '42' })))
    expect(result.current.authUser).toBeNull()
    expect(analyticsMocks.setAnalyticsUserId).not.toHaveBeenCalledWith('42')
  })

  test('clears identity on a failed auth callback', async () => {
    authApiMocks.getCurrentUser.mockRejectedValue(new Error('offline'))
    const { routerNavigate } = renderAuthFlow('authCallback')
    await waitFor(() => expect(routerNavigate).toHaveBeenCalled())
    expect(analyticsMocks.setAnalyticsUserId).toHaveBeenLastCalledWith(undefined)
    expect(analyticsMocks.pushAnalyticsEvent).toHaveBeenCalledWith('login_failed', {
      reason: 'current_user_request_failed',
    })
  })
})

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => { resolve = resolvePromise })
  return { promise, resolve }
}

function renderAuthFlow(page: Page = 'workspace') {
  const showToast = vi.fn()
  const routerNavigate = vi.fn()
  const onAuthCallbackComplete = () => routerNavigate('/', { replace: true })
  const rendered = renderHook(() => useAuthFlow({
    isAuthCallback: page === 'authCallback',
    onAuthCallbackComplete,
    showToast,
    t,
  }))

  return { ...rendered, showToast, routerNavigate }
}

function createAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    accountTier: 'FREE',
    email: 'user@example.com',
    emailVerified: true,
    id: 'google-sub',
    name: 'Google Name',
    provider: 'google',
    ...overrides,
  }
}
