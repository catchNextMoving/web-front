import { beforeEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ fetchSessionWithTimeout: vi.fn(), readApiError: vi.fn() }))
vi.mock('../../src/shared/api/request.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/shared/api/request.ts')>(),
  fetchSessionWithTimeout: mocks.fetchSessionWithTimeout,
  readApiError: mocks.readApiError,
}))

import { adminUsersHttpClient } from '../../src/modules/admin/users/api/adminUsers.ts'

beforeEach(() => vi.clearAllMocks())

test('admin user search trims query and uses one-based server pagination', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    items: [{ userId: 9, email: 'user@example.com', nickname: null, name: 'User', role: 'USER', searchAccountTier: 'FREE', effectiveJournalTier: 'PAID' }],
    page: 2, size: 20, totalItems: 21, totalPages: 2, hasPrevious: true, hasNext: false,
  }))
  const result = await adminUsersHttpClient.getUsers({ query: '  User  ', page: 2, size: 20 })
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.pathname).toBe('/api/v1/admin/users')
  expect(Object.fromEntries(url.searchParams)).toEqual({ page: '2', query: 'User', size: '20' })
  expect(result.items[0]).toMatchObject({ userId: 9, searchAccountTier: 'FREE', effectiveJournalTier: 'PAID' })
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
