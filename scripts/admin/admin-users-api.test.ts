import { beforeEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ fetchSessionWithTimeout: vi.fn(), readApiError: vi.fn() }))
vi.mock('../../src/shared/api/request.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/shared/api/request.ts')>(),
  fetchSessionWithTimeout: mocks.fetchSessionWithTimeout,
  readApiError: mocks.readApiError,
}))

import { adminUsersHttpClient, createFixtureAdminUsersClient } from '../../src/modules/admin/users/api/adminUsers.ts'

beforeEach(() => vi.clearAllMocks())

test('admin user search trims query and uses one-based server pagination', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    items: [{ userId: 9, email: 'user@example.com', nickname: null, name: 'User', role: 'USER', searchAccountTier: 'FREE', effectiveJournalTier: 'PAID', status: 'SUSPENDED', createdAt: '2026-09-21T03:00:00Z', lastLoginAt: null, searchRequestCount: 11, communityPostCount: 2, communityCommentCount: 0 }],
    page: 2, size: 20, totalItems: 21, totalPages: 2, hasPrevious: true, hasNext: false,
  }))
  const result = await adminUsersHttpClient.getUsers({ query: '  User  ', page: 2, size: 20 })
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.pathname).toBe('/api/v1/admin/users')
  expect(Object.fromEntries(url.searchParams)).toEqual({ page: '2', query: 'User', size: '20' })
  expect(result.items[0]).toMatchObject({ userId: 9, searchAccountTier: 'FREE', effectiveJournalTier: 'PAID', status: 'SUSPENDED', createdAt: '2026-09-21T03:00:00Z', lastLoginAt: null, searchRequestCount: 11, communityPostCount: 2, communityCommentCount: 0 })
})

test('login range and search are encoded together without changing the server page metadata', async () => {
  const page = { items: [], page: 3, size: 20, totalItems: 41, totalPages: 3, hasPrevious: true, hasNext: false }
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json(page))
  const input = { query: ' kim ', page: 3, size: 20, lastLoginFrom: '2026-09-21T12:00:00+09:00', lastLoginTo: '2026-09-28T03:00:00.123456Z' }
  const controller = new AbortController()
  expect(await adminUsersHttpClient.getUsers(input, controller.signal)).toEqual(page)
  const [rawUrl, init] = mocks.fetchSessionWithTimeout.mock.calls[0]
  const url = new URL(String(rawUrl), 'https://example.test')
  expect(Object.fromEntries(url.searchParams)).toEqual({ ...input, query: 'kim', page: '3', size: '20' })
  expect(String(rawUrl)).toContain('%2B09%3A00')
  expect(init).toEqual({ cache: 'no-store', signal: controller.signal })
})

test('fixture login filtering includes both boundaries, combines search, and paginates only matching accounts', async () => {
  const client = createFixtureAdminUsersClient()
  const range = { lastLoginFrom: '2026-09-15T03:00:00Z', lastLoginTo: '2026-09-28T03:00:00Z' }
  const first = await client.getUsers({ ...range, page: 1, size: 1 })
  const second = await client.getUsers({ ...range, page: 2, size: 1 })
  expect(first).toMatchObject({ totalItems: 2, totalPages: 2, hasNext: true })
  expect(first.items.map((user) => user.userId)).toEqual([108])
  expect(second).toMatchObject({ totalItems: 2, hasPrevious: true, hasNext: false })
  expect(second.items.map((user) => user.userId)).toEqual([1])
  expect((await client.getUsers({ ...range, query: 'trader', page: 1, size: 20 })).totalItems).toBe(1)
  expect((await client.getUsers({ ...range, query: 'free', page: 1, size: 20 })).items).toEqual([])
})

test('statistics use the session transport without search or page parameters and preserve zero counts', async () => {
  const statistics = { asOf: '2026-09-28T03:00:00Z', loginUserCountLast7Days: 0, loginUserCountLast30Days: 25, newUserCountLast7Days: 4, totalUserCount: 100 }
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json(statistics))
  const controller = new AbortController()
  expect(await adminUsersHttpClient.getStatistics(controller.signal)).toEqual(statistics)
  expect(mocks.fetchSessionWithTimeout).toHaveBeenCalledWith(expect.stringMatching(/\/api\/v1\/admin\/users\/statistics$/), { cache: 'no-store', signal: controller.signal })
})

test.each([401, 403, 500])('statistics preserve API errors with status %s', async (status) => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(new Response(null, { status }))
  mocks.readApiError.mockResolvedValue({ status, code: status === 403 ? 'ADMIN_PERMISSION_REQUIRED' : 'ADMIN_AUTHENTICATION_REQUIRED', message: '조회 실패', details: null })
  await expect(adminUsersHttpClient.getStatistics()).rejects.toMatchObject({ name: 'AdminUsersApiError', status })
})

test('fixture statistics remain global when users are filtered', async () => {
  const client = createFixtureAdminUsersClient()
  const before = await client.getStatistics()
  const page = await client.getUsers({ query: 'no-such-user', page: 1, size: 20 })
  expect(page.items).toEqual([])
  expect(await client.getStatistics()).toEqual(before)
})

test('entitlement GET and PUT keep configured and effective journal tiers separate', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValueOnce(Response.json(entitlement))
    .mockResolvedValueOnce(Response.json({ ...entitlement, configuredTier: 'FREE' }))
  const loaded = await adminUsersHttpClient.getEntitlement(9)
  expect(loaded.configuredTier).toBeNull()
  expect(loaded.effectiveJournalTier).toBe('PAID')

  const updated = await adminUsersHttpClient.updateEntitlement(9, {
    tier: 'FREE', validFrom: null, validUntil: '2026-10-01T00:00:00.000Z', source: 'support-review',
  })
  const [url, init] = mocks.fetchSessionWithTimeout.mock.calls[1]
  expect(String(url)).toMatch(/\/api\/v1\/admin\/trading-journal\/users\/9\/entitlement$/)
  expect(init).toMatchObject({
    method: 'PUT',
    body: JSON.stringify({ tier: 'FREE', validFrom: null, validUntil: '2026-10-01T00:00:00.000Z', source: 'support-review' }),
  })
  expect(updated.configuredTier).toBe('FREE')
})

test('entitlement PUT preserves the backend source limit boundary of exactly 40 characters', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({ ...entitlement, configuredTier: 'PAID' }))
  const source = 'x'.repeat(40)
  await adminUsersHttpClient.updateEntitlement(9, { tier: 'PAID', validUntil: null, source })
  const [, init] = mocks.fetchSessionWithTimeout.mock.calls[0]
  expect(JSON.parse(String(init.body))).toEqual({ tier: 'PAID', validUntil: null, source })
})

const entitlement = {
  userId: 9, configuredTier: null, validFrom: null, validUntil: null, source: null,
  updatedByUserId: null, updatedAt: null, effectiveJournalTier: 'PAID',
  limits: { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 },
}
