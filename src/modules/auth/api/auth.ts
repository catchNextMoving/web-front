import { notifySessionExpired } from '../../../shared/api/session.ts'
import { sessionFetch } from '../../../shared/api/client.ts'

export type AuthProvider = 'google'
export type AccountTier = 'FREE' | 'PAID'

export const NICKNAME_MAX_LENGTH = 15

type AuthMeResponse = {
  accountTier?: AccountTier
  provider: string
  sub: string
  userId?: string | number | null
  email: string
  emailVerified?: boolean
  phoneNumber?: string | null
  nickname?: string | null
  nicknameChangedAt?: string | null
  nicknameChangeAvailableAt?: string | null
  name?: string | null
  picture?: string | null
  identityVerified?: boolean
  role?: string
  status?: string
  tokenBalance?: number
}

export type AuthUser = {
  accountTier: AccountTier
  id: string
  accountId?: string
  email: string
  emailVerified: boolean
  phoneNumber?: string
  name: string
  nickname?: string
  nicknameChangedAt?: string
  nicknameChangeAvailableAt?: string
  avatarUrl?: string
  provider: AuthProvider
  identityVerified?: boolean
  role?: string
  status?: string
  tokenBalance?: number
}

export type UpdateMyProfileInput = {
  nickname?: string
  phoneNumber?: string
}

type AuthErrorResponse = {
  code?: string
  details?: Record<string, unknown>
  message?: string
}

export class AuthApiError extends Error {
  code: string | null
  details: Record<string, unknown> | null
  status: number

  constructor({
    code,
    details,
    message,
    status,
  }: {
    code?: string | null
    details?: Record<string, unknown> | null
    message: string
    status: number
  }) {
    super(message)
    this.name = 'AuthApiError'
    this.code = code ?? null
    this.details = details ?? null
    this.status = status
  }
}

const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? ''

export function getGoogleLoginUrl() {
  return `${apiBaseUrl}/oauth2/authorization/google`
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const response = await sessionFetch(`${apiBaseUrl}/api/v1/auth/me`)

  if (response.status === 401) {
    return null
  }

  if (!response.ok) {
    throw new Error('Failed to load current user')
  }

  const user = (await response.json()) as AuthMeResponse
  return toAuthUser(user)
}

export async function updateMyProfile(input: UpdateMyProfileInput): Promise<AuthUser> {
  const response = await sessionFetch(`${apiBaseUrl}/api/v1/auth/me`, {
    body: JSON.stringify({ nickname: input.nickname, phoneNumber: input.phoneNumber }),
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'PATCH',
  })

  if (response.status === 401) {
    notifySessionExpired()
  }
  if (!response.ok) {
    throw await toAuthApiError(response, 'Failed to update profile')
  }

  return toAuthUser((await response.json()) as AuthMeResponse)
}

export async function logout(): Promise<void> {
  const response = await sessionFetch(`${apiBaseUrl}/api/v1/auth/logout`, {
    method: 'POST',
  })

  if (!response.ok && !response.redirected) {
    throw new Error('Failed to log out')
  }
}

function toAuthUser(user: AuthMeResponse): AuthUser {
  return {
    accountTier: user.accountTier === 'PAID' ? 'PAID' : 'FREE',
    id: user.sub,
    accountId: toAccountId(user.userId),
    email: user.email,
    emailVerified: Boolean(user.emailVerified),
    phoneNumber: user.phoneNumber ?? undefined,
    name: user.name || user.email,
    nickname: user.nickname ?? undefined,
    nicknameChangedAt: user.nicknameChangedAt ?? undefined,
    nicknameChangeAvailableAt: user.nicknameChangeAvailableAt ?? undefined,
    avatarUrl: user.picture ?? undefined,
    provider: 'google',
    identityVerified: user.identityVerified,
    role: user.role,
    status: user.status,
    tokenBalance: user.tokenBalance,
  }
}

function toAccountId(value: unknown): string | undefined {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) ? String(value) : undefined
  }
  if (typeof value !== 'string') {
    return undefined
  }
  const id = value.trim()
  return id && !['null', 'undefined'].includes(id.toLowerCase()) ? id : undefined
}

async function toAuthApiError(response: Response, fallbackMessage: string) {
  try {
    const body = (await response.json()) as AuthErrorResponse
    return new AuthApiError({
      code: body.code,
      details: body.details,
      message: body.message || fallbackMessage,
      status: response.status,
    })
  } catch {
    return new AuthApiError({
      message: fallbackMessage,
      status: response.status,
    })
  }
}
