// @vitest-environment jsdom

import { beforeEach, describe, expect, test, vi } from 'vitest'

const clientMocks = vi.hoisted(() => ({
  sessionFetch: vi.fn(),
}))

const sessionMocks = vi.hoisted(() => ({
  notifySessionExpired: vi.fn(),
}))

vi.mock('../../src/shared/api/client.ts', () => ({
  sessionFetch: clientMocks.sessionFetch,
}))

vi.mock('../../src/shared/api/session.ts', () => ({
  notifySessionExpired: sessionMocks.notifySessionExpired,
}))

import { AuthApiError, getCurrentUser, updateMyProfile } from '../../src/modules/auth/api/auth.ts'

beforeEach(() => {
  clientMocks.sessionFetch.mockReset()
  sessionMocks.notifySessionExpired.mockReset()
})

describe('auth profile API', () => {
  test.each([
    ['PAID', 'user', 0, 'PAID'],
    ['FREE', 'admin', 10000, 'FREE'],
    [undefined, 'admin', 10000, 'FREE'],
    [null, 'user', 10000, 'FREE'],
  ])('maps tier %s independently of role %s and balance %s', async (accountTier, role, tokenBalance, expected) => {
    const response = { sub: 'google-sub', email: 'user@example.com', accountTier, role, tokenBalance }
    clientMocks.sessionFetch.mockImplementation(async () => jsonResponse(response))
    expect(await getCurrentUser()).toMatchObject({ accountTier: expected, role, tokenBalance })
    expect(await updateMyProfile({ nickname: 'updated' })).toMatchObject({ accountTier: expected })
  })

  test('only sends editable profile fields even when a user object carries accountTier', async () => {
    clientMocks.sessionFetch.mockResolvedValue(jsonResponse({ sub: 'google-sub', email: 'user@example.com' }))
    const input = { nickname: 'updated', accountTier: 'PAID', role: 'admin' }
    await updateMyProfile(input)
    expect(JSON.parse(clientMocks.sessionFetch.mock.calls[0]![1].body)).toEqual({ nickname: 'updated' })
  })
  test.each([
    [7, '7'], ['account-42', 'account-42'], [undefined, undefined],
    [null, undefined], ['', undefined], ['null', undefined], ['undefined', undefined],
    [Number.MAX_SAFE_INTEGER + 1, undefined], [1.5, undefined], [false, undefined],
  ])('maps service userId %j without falling back to OAuth subject or email', async (userId, expected) => {
    clientMocks.sessionFetch.mockResolvedValue(jsonResponse({
      userId, sub: 'google-sub', email: 'user@example.com', provider: 'google',
    }))
    expect((await getCurrentUser())?.accountId).toBe(expected)
  })

  test('patches changed profile fields and maps the updated auth response', async () => {
    clientMocks.sessionFetch.mockResolvedValue(jsonResponse({
      email: 'user@example.com',
      emailVerified: true,
      identityVerified: false,
      name: 'Google Name',
      nickname: 'chart master',
      nicknameChangeAvailableAt: '2026-09-02T00:00:00Z',
      nicknameChangedAt: '2026-08-26T00:00:00Z',
      phoneNumber: '+821012345678',
      provider: 'google',
      role: 'user',
      status: 'active',
      sub: 'google-sub',
      tokenBalance: 3,
      userId: 7,
    }))

    const user = await updateMyProfile({
      nickname: 'chart master',
      phoneNumber: '010-1234-5678',
    })

    expect(clientMocks.sessionFetch).toHaveBeenCalledWith(expect.stringMatching(/\/api\/v1\/auth\/me$/), {
      body: JSON.stringify({
        nickname: 'chart master',
        phoneNumber: '010-1234-5678',
      }),
      headers: { 'Content-Type': 'application/json' },
      method: 'PATCH',
    })
    expect(user).toMatchObject({
      accountId: '7',
      name: 'Google Name',
      nickname: 'chart master',
      nicknameChangeAvailableAt: '2026-09-02T00:00:00Z',
      phoneNumber: '+821012345678',
    })
  })

  test('preserves backend error codes and details for actionable form errors', async () => {
    clientMocks.sessionFetch.mockResolvedValue(jsonResponse({
      code: 'NICKNAME_CHANGE_COOLDOWN',
      details: { availableAt: '2026-09-02T00:00:00Z' },
      message: 'Nickname can only be changed once every seven days.',
    }, 409))

    const request = updateMyProfile({ nickname: 'new nickname' })

    await expect(request).rejects.toBeInstanceOf(AuthApiError)
    await expect(request).rejects.toMatchObject({
      code: 'NICKNAME_CHANGE_COOLDOWN',
      details: { availableAt: '2026-09-02T00:00:00Z' },
      status: 409,
    })
  })
})

function jsonResponse(body: unknown, status = 200) {
  return {
    json: vi.fn().mockResolvedValue(body),
    ok: status >= 200 && status < 300,
    status,
  } as unknown as Response
}
