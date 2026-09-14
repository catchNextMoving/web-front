// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useApplicationSession } from '../../src/app/useApplicationSession'
import { createTranslator } from '../../src/app/i18n'
import type { AuthUser } from '../../src/modules/auth/api'
import { notifySessionExpired } from '../../src/shared/api/session'

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(), logout: vi.fn(), verify: vi.fn(), enabled: true,
}))
vi.mock('../../src/modules/auth/api/auth', async (original) => ({
  ...await original<typeof import('../../src/modules/auth/api/auth')>(),
  getCurrentUser: mocks.getCurrentUser, logout: mocks.logout,
}))
vi.mock('../../src/shared/api/client', async (original) => ({
  ...await original<typeof import('../../src/shared/api/client')>(),
  refreshCsrfCookie: async () => undefined,
}))
vi.mock('../../src/shared/config/featureFlags', () => ({
  get isPhoneVerificationPromptEnabled() { return mocks.enabled },
}))
vi.mock('../../src/modules/identity/model/identityVerificationFlow', () => ({
  runKrIdentityVerification: mocks.verify,
  getIdentityVerificationErrorMessage: (_error: unknown, fallback: string) => fallback,
}))
vi.mock('../../src/shared/lib/analytics', () => ({
  pushAnalyticsEvent: vi.fn(), setAnalyticsUserId: vi.fn(),
}))

const user: AuthUser = {
  id: 'subject-1', accountId: '42', accountTier: 'FREE', name: 'Member',
  email: 'member@example.com', emailVerified: true, provider: 'google', identityVerified: false,
}
const t = createTranslator('ko')
beforeEach(() => {
  vi.resetAllMocks()
  window.localStorage.clear()
  mocks.enabled = true
  mocks.getCurrentUser.mockResolvedValue(user)
  mocks.logout.mockResolvedValue(undefined)
  mocks.verify.mockResolvedValue({ verified: true, trialGranted: true, duplicateIdentity: false })
})
afterEach(cleanup)

function renderSession(isAuthCallback = true) {
  const onAuthCallbackComplete = vi.fn()
  const showToast = vi.fn()
  return {
    ...renderHook(() => useApplicationSession({ isAuthCallback, onAuthCallbackComplete, showToast, t })),
    onAuthCallbackComplete, showToast,
  }
}

test('only a completed login opens identity guidance; restoring a session does not', async () => {
  const restored = renderSession(false)
  await waitFor(() => expect(restored.result.current.authUser).toEqual(user))
  expect(restored.result.current.showPhoneVerificationPrompt).toBe(false)
  restored.unmount()
  const login = renderSession()
  await waitFor(() => expect(login.onAuthCallbackComplete).toHaveBeenCalledTimes(1))
  expect(login.result.current.showPhoneVerificationPrompt).toBe(true)
  expect(mocks.getCurrentUser).toHaveBeenCalledTimes(2)
})

test.each(['disabled', 'verified', 'dismissed'] as const)('keeps the existing %s prompt policy', async (reason) => {
  if (reason === 'disabled') mocks.enabled = false
  if (reason === 'verified') mocks.getCurrentUser.mockResolvedValue({ ...user, identityVerified: true })
  if (reason === 'dismissed') window.localStorage.setItem(`catchnexttrading:phone-verification-prompt-seen:${user.id}`, 'true')
  const { result, onAuthCallbackComplete } = renderSession()
  await waitFor(() => expect(onAuthCallbackComplete).toHaveBeenCalled())
  expect(result.current.showPhoneVerificationPrompt).toBe(false)
})

test('dismissal is stored against the identity subject supplied by the app', async () => {
  const { result } = renderSession()
  await waitFor(() => expect(result.current.showPhoneVerificationPrompt).toBe(true))
  act(() => result.current.dismissPhoneVerificationPrompt())
  expect(window.localStorage.getItem(`catchnexttrading:phone-verification-prompt-seen:${user.id}`)).toBe('true')
  expect(result.current.showPhoneVerificationPrompt).toBe(false)
})

test('completed verification refreshes authentication through app composition', async () => {
  const { result, showToast } = renderSession()
  await waitFor(() => expect(result.current.showPhoneVerificationPrompt).toBe(true))
  mocks.getCurrentUser.mockResolvedValue({ ...user, identityVerified: true })
  await act(() => result.current.handleStartPhoneVerification())
  expect(result.current.authUser?.identityVerified).toBe(true)
  expect(mocks.getCurrentUser).toHaveBeenCalledTimes(2)
  expect(showToast).toHaveBeenCalledWith(t('identity.toast.completedWithTrial'), 'success')
})

test('failed logout preserves the prompt; successful logout clears it', async () => {
  const { result } = renderSession()
  await waitFor(() => expect(result.current.showPhoneVerificationPrompt).toBe(true))
  mocks.logout.mockRejectedValueOnce(new Error('offline'))
  await act(() => result.current.handleLogout())
  expect(result.current.showPhoneVerificationPrompt).toBe(true)
  expect(result.current.authUser).toEqual(user)
  await act(() => result.current.handleLogout())
  expect(result.current.showPhoneVerificationPrompt).toBe(false)
  expect(result.current.authUser).toBeNull()
})

test('verification success is not announced when refreshing authentication finds no session', async () => {
  const { result, showToast } = renderSession()
  await waitFor(() => expect(result.current.showPhoneVerificationPrompt).toBe(true))
  mocks.getCurrentUser.mockResolvedValue(null)
  await act(() => result.current.handleStartPhoneVerification())
  expect(result.current.authUser).toBeNull()
  expect(result.current.showPhoneVerificationPrompt).toBe(false)
  expect(showToast.mock.calls.some((call) => call[1] === 'success')).toBe(false)
})

test.each(['logout', 'expiry'] as const)('ignores a verification completion after %s', async (endSession) => {
  let finish!: (value: { verified: boolean }) => void
  mocks.verify.mockReturnValue(new Promise((resolve) => { finish = resolve }))
  const { result, showToast } = renderSession()
  await waitFor(() => expect(result.current.showPhoneVerificationPrompt).toBe(true))
  let verification!: Promise<void>
  act(() => { verification = result.current.handleStartPhoneVerification() })
  if (endSession === 'logout') await act(() => result.current.handleLogout())
  else act(() => notifySessionExpired())
  await act(async () => { finish({ verified: true }); await verification })
  expect(result.current.authUser).toBeNull()
  expect(result.current.showPhoneVerificationPrompt).toBe(false)
  expect(mocks.getCurrentUser).toHaveBeenCalledTimes(1)
  expect(showToast.mock.calls.some((call) => call[1] === 'success')).toBe(false)
})

test('an expired callback cannot reopen identity guidance from a late user response', async () => {
  let finish!: (value: AuthUser) => void
  mocks.getCurrentUser.mockReturnValue(new Promise((resolve) => { finish = resolve }))
  const { result } = renderSession()
  await waitFor(() => expect(mocks.getCurrentUser).toHaveBeenCalled())
  act(() => notifySessionExpired())
  await act(async () => finish(user))
  expect(result.current.authUser).toBeNull()
  expect(result.current.showPhoneVerificationPrompt).toBe(false)
})
