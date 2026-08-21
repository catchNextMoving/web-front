const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? ''

export const CSRF_BOOTSTRAP_PATH = '/api/v1/public/ping'
export const CSRF_COOKIE_NAME = 'XSRF-TOKEN'
export const CSRF_HEADER_NAME = 'X-XSRF-TOKEN'

const csrfProtectedMethods = new Set(['DELETE', 'PATCH', 'POST', 'PUT'])
let csrfInitializationPromise: Promise<void> | null = null

export async function initializeCsrfToken(): Promise<void> {
  if (!csrfInitializationPromise) {
    csrfInitializationPromise = requestCsrfToken().finally(() => {
      csrfInitializationPromise = null
    })
  }

  return csrfInitializationPromise
}

export async function sessionFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const method = resolveRequestMethod(input, init)
  const headers = mergeRequestHeaders(input, init.headers)

  if (csrfProtectedMethods.has(method)) {
    let csrfToken = readCookie(CSRF_COOKIE_NAME)

    if (!csrfToken) {
      await initializeCsrfToken()
      csrfToken = readCookie(CSRF_COOKIE_NAME)
    }

    if (!csrfToken) {
      throw new Error('CSRF token cookie is unavailable')
    }

    headers.set(CSRF_HEADER_NAME, csrfToken)
  }

  return fetch(input, {
    ...init,
    credentials: 'include',
    headers,
  })
}

async function requestCsrfToken() {
  const response = await sessionFetch(`${apiBaseUrl}${CSRF_BOOTSTRAP_PATH}`, {
    cache: 'no-store',
    method: 'GET',
  })

  if (!response.ok) {
    throw new Error('Failed to initialize CSRF token')
  }
}

function resolveRequestMethod(input: RequestInfo | URL, init: RequestInit) {
  const requestMethod = typeof Request !== 'undefined' && input instanceof Request
    ? input.method
    : 'GET'

  return (init.method ?? requestMethod).toUpperCase()
}

function mergeRequestHeaders(input: RequestInfo | URL, initHeaders?: HeadersInit) {
  const requestHeaders = typeof Request !== 'undefined' && input instanceof Request
    ? input.headers
    : undefined
  const headers = new Headers(requestHeaders)

  new Headers(initHeaders).forEach((value, name) => {
    headers.set(name, value)
  })

  return headers
}

function readCookie(name: string) {
  if (typeof document === 'undefined') {
    return null
  }

  const prefix = `${name}=`
  const cookie = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))

  if (!cookie) {
    return null
  }

  try {
    return decodeURIComponent(cookie.slice(prefix.length))
  } catch {
    return null
  }
}
