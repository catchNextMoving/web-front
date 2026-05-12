export type AuthProvider = 'google'

type AuthMeResponse = {
  provider: string
  sub: string
  email: string
  emailVerified?: boolean
  nickname?: string | null
  name?: string | null
  picture?: string | null
  phoneVerified?: boolean
  role?: string
  status?: string
  tokenBalance?: number
}

export type AuthUser = {
  id: string
  email: string
  emailVerified: boolean
  name: string
  nickname?: string
  avatarUrl?: string
  provider: AuthProvider
  phoneVerified?: boolean
  role?: string
  status?: string
  tokenBalance?: number
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

export function getGoogleLoginUrl() {
  return `${apiBaseUrl}/oauth2/authorization/google`
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const response = await fetch(`${apiBaseUrl}/api/v1/auth/me`, {
    credentials: 'include',
  })

  if (response.status === 401) {
    return null
  }

  if (!response.ok) {
    throw new Error('Failed to load current user')
  }

  const user = (await response.json()) as AuthMeResponse
  return toAuthUser(user)
}

export async function logout(): Promise<void> {
  const response = await fetch(`${apiBaseUrl}/api/v1/auth/logout`, {
    credentials: 'include',
    method: 'POST',
  })

  if (!response.ok && !response.redirected) {
    throw new Error('Failed to log out')
  }
}

function toAuthUser(user: AuthMeResponse): AuthUser {
  const displayName = user.nickname || user.name || user.email

  return {
    id: user.sub,
    email: user.email,
    emailVerified: Boolean(user.emailVerified),
    name: displayName,
    nickname: user.nickname ?? undefined,
    avatarUrl: user.picture ?? undefined,
    provider: 'google',
    phoneVerified: user.phoneVerified,
    role: user.role,
    status: user.status,
    tokenBalance: user.tokenBalance,
  }
}
