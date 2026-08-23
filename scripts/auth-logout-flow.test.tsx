// @vitest-environment jsdom

import { act, cleanup, renderHook } from '@testing-library/react'
import type { NavigateFunction } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { useAuthFlow } from '../src/features/auth/useAuthFlow.ts'
import type { Translator } from '../src/types.ts'

const authApiMocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getGoogleLoginUrl: vi.fn(),
  logout: vi.fn(),
}))

const clientMocks = vi.hoisted(() => ({
  refreshCsrfCookie: vi.fn(),
}))

vi.mock('../src/lib/api/auth.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../src/lib/api/auth.ts')>(),
  getCurrentUser: authApiMocks.getCurrentUser,
  getGoogleLoginUrl: authApiMocks.getGoogleLoginUrl,
  logout: authApiMocks.logout,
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
  clientMocks.refreshCsrfCookie.mockReset()
  authApiMocks.getCurrentUser.mockResolvedValue(null)
  authApiMocks.getGoogleLoginUrl.mockReturnValue('/oauth2/authorization/google')
  authApiMocks.logout.mockResolvedValue(undefined)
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
