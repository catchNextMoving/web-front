import { ApiResponseError, fetchSessionWithTimeout, readApiError } from '../../../../shared/api/request.ts'

export type AdminUserRole = 'USER' | 'ADMIN'
export type AdminSearchAccountTier = 'FREE' | 'PAID'
export type AdminJournalTier = 'FREE' | 'PAID'
export type AdminUserStatus = 'ACTIVE' | 'DORMANT' | 'SUSPENDED' | 'DELETED'

export type AdminUserStatistics = {
  asOf: string
  loginUserCountLast7Days: number
  loginUserCountLast30Days: number
  newUserCountLast7Days: number
  totalUserCount: number
}

export type AdminUserSummary = {
  userId: number
  email: string
  nickname: string | null
  name: string | null
  role: AdminUserRole
  searchAccountTier: AdminSearchAccountTier
  effectiveJournalTier: AdminJournalTier
  status: AdminUserStatus
  createdAt: string | null
  lastLoginAt: string | null
  searchRequestCount: number
  communityPostCount: number
  communityCommentCount: number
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

export type AdminUserQuery = {
  query?: string
  page: number
  size: number
  lastLoginFrom?: string
  lastLoginTo?: string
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
  getStatistics(signal?: AbortSignal): Promise<AdminUserStatistics>
  getUsers(input: AdminUserQuery, signal?: AbortSignal): Promise<AdminUserPage>
  getEntitlement(userId: number, signal?: AbortSignal): Promise<AdminJournalEntitlement>
  updateEntitlement(userId: number, input: UpdateAdminJournalEntitlementInput): Promise<AdminJournalEntitlement>
}

const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? ''

export const adminUsersHttpClient: AdminUsersClient = {
  getStatistics(signal) {
    return requestJson('/api/v1/admin/users/statistics', { signal })
  },
  async getUsers(input, signal) {
    const query = new URLSearchParams({ page: String(input.page), size: String(input.size) })
    if (input.query?.trim()) query.set('query', input.query.trim())
    if (input.lastLoginFrom) query.set('lastLoginFrom', input.lastLoginFrom)
    if (input.lastLoginTo) query.set('lastLoginTo', input.lastLoginTo)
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
  { userId: 108, email: 'trader@example.com', nickname: '차트복기', name: '김트레이더', role: 'USER', searchAccountTier: 'PAID', effectiveJournalTier: 'PAID', status: 'ACTIVE', createdAt: '2026-09-21T03:00:00Z', lastLoginAt: '2026-09-28T03:00:00Z', searchRequestCount: 1234, communityPostCount: 12, communityCommentCount: 34 },
  { userId: 107, email: 'free@example.com', nickname: null, name: '이프리', role: 'USER', searchAccountTier: 'FREE', effectiveJournalTier: 'FREE', status: 'DORMANT', createdAt: '2026-08-01T00:00:00Z', lastLoginAt: null, searchRequestCount: 0, communityPostCount: 0, communityCommentCount: 0 },
  { userId: 1, email: 'admin@example.com', nickname: '운영자', name: '관리자', role: 'ADMIN', searchAccountTier: 'FREE', effectiveJournalTier: 'PAID', status: 'ACTIVE', createdAt: '2026-01-01T00:00:00Z', lastLoginAt: '2026-09-15T03:00:00Z', searchRequestCount: 8, communityPostCount: 1, communityCommentCount: 2 },
]

const fixtureEntitlements = new Map<number, AdminJournalEntitlement>([
  [108, entitlement(108, 'PAID', '2026-09-01T00:00:00Z', null, 'support-upgrade', 'PAID')],
  [107, entitlement(107, null, null, null, null, 'FREE')],
  [1, entitlement(1, 'FREE', null, null, 'admin-test', 'PAID')],
])

export function createFixtureAdminUsersClient(): AdminUsersClient {
  return {
    async getStatistics() {
      return { asOf: '2026-09-28T03:00:00Z', loginUserCountLast7Days: 1, loginUserCountLast30Days: 2, newUserCountLast7Days: 1, totalUserCount: fixtureUsers.length }
    },
    async getUsers(input) {
      const query = input.query?.trim().toLocaleLowerCase() ?? ''
      const from = input.lastLoginFrom ? Date.parse(input.lastLoginFrom) : null
      const to = input.lastLoginTo ? Date.parse(input.lastLoginTo) : from !== null ? Date.now() : null
      const filtered = fixtureUsers.filter((user) => {
        const matchesQuery = !query || [user.email, user.nickname, user.name]
          .some((value) => value?.toLocaleLowerCase().includes(query))
        const login = user.lastLoginAt ? Date.parse(user.lastLoginAt) : null
        const matchesPeriod = from === null && to === null || login !== null
          && (from === null || login >= from) && (to === null || login <= to)
        return matchesQuery && matchesPeriod
      })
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
      user.effectiveJournalTier = updated.effectiveJournalTier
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
