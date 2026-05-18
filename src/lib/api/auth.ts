export type AuthProvider = 'google'

type AuthMeResponse = {
  provider: string
  sub: string
  email: string
  emailVerified?: boolean
  nickname?: string | null
  name?: string | null
  picture?: string | null
  identityVerified?: boolean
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
  identityVerified?: boolean
  role?: string
  status?: string
  tokenBalance?: number
}

export type PhoneVerificationStartResponse = {
  redirectUrl?: string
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

export async function startPhoneVerification(): Promise<PhoneVerificationStartResponse> {
  const response = await fetch(`${apiBaseUrl}/api/v1/auth/phone-verification/start`, {
    credentials: 'include',
    method: 'POST',
  })

  if (!response.ok) {
    throw new Error('Failed to start phone verification')
  }

  if (response.status === 204) {
    return {}
  }

  return (await response.json()) as PhoneVerificationStartResponse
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
    identityVerified: user.identityVerified,
    role: user.role,
    status: user.status,
    tokenBalance: user.tokenBalance,
  }
}
