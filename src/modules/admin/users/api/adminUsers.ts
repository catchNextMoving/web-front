import { ApiResponseError, fetchSessionWithTimeout, readApiError } from '../../../../shared/api/request.ts'

export type AdminUserRole = 'USER' | 'ADMIN'
export type AdminSearchAccountTier = 'FREE' | 'PAID'
export type AdminJournalTier = 'FREE' | 'PAID'

export type AdminUserSummary = {
  userId: number
  email: string
  nickname: string | null
  name: string | null
  role: AdminUserRole
  searchAccountTier: AdminSearchAccountTier
  effectiveJournalTier: AdminJournalTier
}

export type AdminUserPage = {
  items: AdminUserSummary[]
  page: number
  size: number
  totalItems: number
  totalPages: number
  hasPrevious: boolean
  hasNext: boolean
}

export type AdminJournalLimits = {
  historyYears: number
  maxFills: number
  maxLedgerEvents: number
}

export type AdminJournalEntitlement = {
  userId: number
  configuredTier: AdminJournalTier | null
  validFrom: string | null
  validUntil: string | null
  source: string | null
  updatedByUserId: number | null
  updatedAt: string | null
  effectiveJournalTier: AdminJournalTier
  limits: AdminJournalLimits
}

export type UpdateAdminJournalEntitlementInput = {
  tier: AdminJournalTier
  validFrom?: string | null
  validUntil: string | null
  source?: string
}

export type AdminUsersClient = {
  getUsers(input: { query?: string; page: number; size: number }, signal?: AbortSignal): Promise<AdminUserPage>
  getEntitlement(userId: number, signal?: AbortSignal): Promise<AdminJournalEntitlement>
  updateEntitlement(userId: number, input: UpdateAdminJournalEntitlementInput): Promise<AdminJournalEntitlement>
}

const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? ''

export const adminUsersHttpClient: AdminUsersClient = {
  async getUsers(input, signal) {
    const query = new URLSearchParams({ page: String(input.page), size: String(input.size) })
    if (input.query?.trim()) query.set('query', input.query.trim())
    return requestJson(`/api/v1/admin/users?${query}`, { signal })
  },
  getEntitlement(userId, signal) {
    return requestJson(`/api/v1/admin/trading-journal/users/${userId}/entitlement`, { signal })
  },
  updateEntitlement(userId, input) {
    return requestJson(`/api/v1/admin/trading-journal/users/${userId}/entitlement`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    })
  },
}

const fixtureUsers: AdminUserSummary[] = [
  { userId: 108, email: 'trader@example.com', nickname: '차트복기', name: '김트레이더', role: 'USER', searchAccountTier: 'PAID', effectiveJournalTier: 'PAID' },
  { userId: 107, email: 'free@example.com', nickname: null, name: '이프리', role: 'USER', searchAccountTier: 'FREE', effectiveJournalTier: 'FREE' },
  { userId: 1, email: 'admin@example.com', nickname: '운영자', name: '관리자', role: 'ADMIN', searchAccountTier: 'FREE', effectiveJournalTier: 'PAID' },
]

const fixtureEntitlements = new Map<number, AdminJournalEntitlement>([
  [108, entitlement(108, 'PAID', '2026-09-01T00:00:00Z', null, 'support-upgrade', 'PAID')],
  [107, entitlement(107, null, null, null, null, 'FREE')],
  [1, entitlement(1, 'FREE', null, null, 'admin-test', 'PAID')],
])

export function createFixtureAdminUsersClient(): AdminUsersClient {
  return {
    async getUsers(input) {
      const query = input.query?.trim().toLocaleLowerCase() ?? ''
      const filtered = fixtureUsers.filter((user) => !query || [user.email, user.nickname, user.name]
        .some((value) => value?.toLocaleLowerCase().includes(query)))
      const start = (input.page - 1) * input.size
      return {
        items: filtered.slice(start, start + input.size), page: input.page, size: input.size,
        totalItems: filtered.length, totalPages: Math.ceil(filtered.length / input.size),
        hasPrevious: input.page > 1, hasNext: start + input.size < filtered.length,
      }
    },
    async getEntitlement(userId) {
      const value = fixtureEntitlements.get(userId)
      if (!value) throw new Error('Fixture user not found')
      return structuredClone(value)
    },
    async updateEntitlement(userId, input) {
      const user = fixtureUsers.find((item) => item.userId === userId)
      if (!user) throw new Error('Fixture user not found')
      const updated = entitlement(
        userId,
        input.tier,
        input.validFrom ?? null,
        input.validUntil,
        input.source?.trim() || null,
        user.role === 'ADMIN' ? 'PAID' : input.tier,
      )
      fixtureEntitlements.set(userId, updated)
      return structuredClone(updated)
    },
  }
}

export const isAdminUsersFixtureMode = import.meta.env.VITE_ADMIN_USERS_FIXTURES === 'true'
export const adminUsersClient = isAdminUsersFixtureMode
  ? createFixtureAdminUsersClient()
  : adminUsersHttpClient

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetchSessionWithTimeout(`${apiBaseUrl}${path}`, { cache: 'no-store', ...init })
  if (!response.ok) {
    throw new ApiResponseError(
      'AdminUsersApiError',
      await readApiError(response, 'Admin user request failed.'),
    )
  }
  return response.json() as Promise<T>
}

function entitlement(
  userId: number,
  configuredTier: AdminJournalTier | null,
  validFrom: string | null,
  validUntil: string | null,
  source: string | null,
  effectiveJournalTier: AdminJournalTier,
): AdminJournalEntitlement {
  const paid = effectiveJournalTier === 'PAID'
  return {
    userId, configuredTier, validFrom, validUntil, source, effectiveJournalTier,
    updatedByUserId: configuredTier ? 1 : null,
    updatedAt: configuredTier ? '2026-09-21T08:00:00Z' : null,
    limits: paid
      ? { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 }
      : { historyYears: 1, maxFills: 10_000, maxLedgerEvents: 15_000 },
  }
}
