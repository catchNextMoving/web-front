// @vitest-environment jsdom

import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { NavigateFunction } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { useAuthFlow } from '../src/features/auth/useAuthFlow.ts'
import type { AuthUser } from '../src/lib/api/auth.ts'
import type { Translator } from '../src/types.ts'

const authApiMocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getGoogleLoginUrl: vi.fn(),
  logout: vi.fn(),
  updateMyProfile: vi.fn(),
}))

const clientMocks = vi.hoisted(() => ({
  refreshCsrfCookie: vi.fn(),
}))

vi.mock('../src/lib/api/auth.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../src/lib/api/auth.ts')>(),
  getCurrentUser: authApiMocks.getCurrentUser,
  getGoogleLoginUrl: authApiMocks.getGoogleLoginUrl,
  logout: authApiMocks.logout,
  updateMyProfile: authApiMocks.updateMyProfile,
}))

vi.mock('../src/lib/api/client.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../src/lib/api/client.ts')>(),
  refreshCsrfCookie: clientMocks.refreshCsrfCookie,
}))

const t = ((key: string) => key) as Translator

beforeEach(() => {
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

function renderAuthFlow() {
  const showToast = vi.fn()
  const rendered = renderHook(() => useAuthFlow({
    page: 'workspace',
    routerNavigate: vi.fn() as NavigateFunction,
    showToast,
    t,
  }))

  return { ...rendered, showToast }
}

function createAuthUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    email: 'user@example.com',
    emailVerified: true,
    id: 'google-sub',
    name: 'Google Name',
    provider: 'google',
    ...overrides,
  }
}
