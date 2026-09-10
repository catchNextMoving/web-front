const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? ''

export const CSRF_BOOTSTRAP_PATH = '/api/v1/public/ping'
export const CSRF_BOOTSTRAP_TIMEOUT_MS = 5_000
export const CSRF_COOKIE_NAME = 'XSRF-TOKEN'
export const CSRF_HEADER_NAME = 'X-XSRF-TOKEN'

export type SessionApiErrorCode =
  | 'CSRF_INITIALIZATION_FAILED'
  | 'CSRF_INITIALIZATION_TIMEOUT'
  | 'CSRF_TOKEN_UNAVAILABLE'

export class SessionApiError extends Error {
  readonly code: SessionApiErrorCode

  constructor(code: SessionApiErrorCode, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'SessionApiError'
    this.code = code
  }
}

type RefreshCsrfCookieOptions = {
  timeoutMs?: number
}

const csrfProtectedMethods = new Set(['DELETE', 'PATCH', 'POST', 'PUT'])
let csrfRefreshPromise: Promise<void> | null = null

export function refreshCsrfCookie(
  options: RefreshCsrfCookieOptions = {},
): Promise<void> {
  if (!csrfRefreshPromise) {
    csrfRefreshPromise = requestCsrfCookie(
      options.timeoutMs ?? CSRF_BOOTSTRAP_TIMEOUT_MS,
    ).finally(() => {
      csrfRefreshPromise = null
    })
  }

  return csrfRefreshPromise
}

export async function requireCsrfToken(signal?: AbortSignal): Promise<string> {
  throwIfAborted(signal)

  const existingToken = readCookie(CSRF_COOKIE_NAME)
  if (existingToken) {
    return existingToken
  }

  await waitForPromiseOrAbort(refreshCsrfCookie(), signal)
  throwIfAborted(signal)

  const refreshedToken = readCookie(CSRF_COOKIE_NAME)
  if (!refreshedToken) {
    throw new SessionApiError(
      'CSRF_TOKEN_UNAVAILABLE',
      'The CSRF cookie was not available after initialization.',
    )
  }

  return refreshedToken
}

export async function sessionFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const method = resolveRequestMethod(input, init)
  const headers = mergeRequestHeaders(input, init.headers)

  if (csrfProtectedMethods.has(method)) {
    const csrfToken = await requireCsrfToken(resolveRequestSignal(input, init))
    headers.set(CSRF_HEADER_NAME, csrfToken)
  }

  return fetch(input, {
    ...init,
    credentials: 'include',
    headers,
  })
}

async function requestCsrfCookie(timeoutMs: number): Promise<void> {
  const controller = new AbortController()
  let timeoutId: ReturnType<typeof setTimeout> | undefined
  const timeoutError = new SessionApiError(
    'CSRF_INITIALIZATION_TIMEOUT',
    `CSRF initialization exceeded ${timeoutMs}ms.`,
  )
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort(timeoutError)
      reject(timeoutError)
    }, timeoutMs)
  })

  try {
    const response = await Promise.race([
      fetch(`${apiBaseUrl}${CSRF_BOOTSTRAP_PATH}`, {
        cache: 'no-store',
        credentials: 'include',
        method: 'GET',
        signal: controller.signal,
      }),
      timeoutPromise,
    ])

    if (!response.ok) {
      throw new SessionApiError(
        'CSRF_INITIALIZATION_FAILED',
        `CSRF initialization failed with status ${response.status}.`,
      )
    }
  } catch (error) {
    if (error instanceof SessionApiError) {
      throw error
    }

    if (controller.signal.aborted) {
      throw timeoutError
    }

    throw new SessionApiError(
      'CSRF_INITIALIZATION_FAILED',
      'CSRF initialization request failed.',
      { cause: error },
    )
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId)
    }
  }
}

function resolveRequestMethod(input: RequestInfo | URL, init: RequestInit) {
  const requestMethod = typeof Request !== 'undefined' && input instanceof Request
    ? input.method
    : 'GET'

  return (init.method ?? requestMethod).toUpperCase()
}

function resolveRequestSignal(input: RequestInfo | URL, init: RequestInit) {
  if (init.signal) {
    return init.signal
  }

  return typeof Request !== 'undefined' && input instanceof Request
    ? input.signal
    : undefined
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

function waitForPromiseOrAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) {
    return promise
  }

  throwIfAborted(signal)

  return new Promise<T>((resolve, reject) => {
    const handleAbort = () => {
      reject(abortReason(signal))
    }
    const cleanup = () => {
      signal.removeEventListener('abort', handleAbort)
    }

    signal.addEventListener('abort', handleAbort, { once: true })
    promise.then(
      (value) => {
        cleanup()
        resolve(value)
      },
      (error: unknown) => {
        cleanup()
        reject(error)
      },
    )
  })
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw abortReason(signal)
  }
}

function abortReason(signal: AbortSignal) {
  return signal.reason ?? new DOMException('The operation was aborted.', 'AbortError')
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
