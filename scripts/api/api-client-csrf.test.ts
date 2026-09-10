import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import {
  CSRF_BOOTSTRAP_PATH,
  CSRF_HEADER_NAME,
  refreshCsrfCookie,
  SessionApiError,
  sessionFetch,
} from '../../src/shared/api/client.ts'
import { logout } from '../../src/modules/auth/api/auth.ts'

const originalFetch = globalThis.fetch
const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')

afterEach(() => {
  globalThis.fetch = originalFetch

  if (originalDocument) {
    Object.defineProperty(globalThis, 'document', originalDocument)
  } else {
    Reflect.deleteProperty(globalThis, 'document')
  }
})

test('CSRF refresh calls the public ping endpoint with session cookies', async () => {
  const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = []
  globalThis.fetch = async (input, init) => {
    calls.push({ input, init })
    return new Response(null, { status: 204 })
  }

  await refreshCsrfCookie()

  assert.equal(String(calls[0]?.input), CSRF_BOOTSTRAP_PATH)
  assert.equal(calls[0]?.init?.method, 'GET')
  assert.equal(calls[0]?.init?.credentials, 'include')
  assert.equal(calls[0]?.init?.cache, 'no-store')
})

test('concurrent CSRF refreshes share one ping request', async () => {
  let callCount = 0
  let resolveFetch: ((response: Response) => void) | undefined
  globalThis.fetch = () => {
    callCount += 1
    return new Promise<Response>((resolve) => {
      resolveFetch = resolve
    })
  }

  const firstRefresh = refreshCsrfCookie()
  const secondRefresh = refreshCsrfCookie()

  assert.equal(callCount, 1)
  assert.equal(firstRefresh, secondRefresh)

  resolveFetch?.(new Response(null, { status: 204 }))
  await Promise.all([firstRefresh, secondRefresh])
})

test('a failed CSRF refresh clears the shared request so the next call retries', async () => {
  let callCount = 0
  globalThis.fetch = async () => {
    callCount += 1
    return new Response(null, { status: callCount === 1 ? 503 : 204 })
  }

  await assert.rejects(
    refreshCsrfCookie(),
    (error: unknown) => {
      assert.ok(error instanceof SessionApiError)
      assert.equal(error.code, 'CSRF_INITIALIZATION_FAILED')
      return true
    },
  )
  await refreshCsrfCookie()

  assert.equal(callCount, 2)
})

test('CSRF refresh fails with a typed timeout error', async () => {
  globalThis.fetch = () => new Promise<Response>(() => {})

  await assert.rejects(
    refreshCsrfCookie({ timeoutMs: 5 }),
    (error: unknown) => {
      assert.ok(error instanceof SessionApiError)
      assert.equal(error.code, 'CSRF_INITIALIZATION_TIMEOUT')
      return true
    },
  )
})

test('session requests always include cookies even when a caller tries to omit them', async () => {
  let capturedInit: RequestInit | undefined
  globalThis.fetch = async (_input, init) => {
    capturedInit = init
    return Response.json({ ok: true })
  }

  await sessionFetch('/api/v1/auth/me', { credentials: 'omit' })

  assert.equal(capturedInit?.credentials, 'include')
  assert.equal(new Headers(capturedInit?.headers).has(CSRF_HEADER_NAME), false)
})

test('all mutating methods send the URL-decoded CSRF cookie as a header', async () => {
  installDocumentCookie(() => 'theme=dark; XSRF-TOKEN=token%2Fwith%20space%2Bplus')
  const calls: RequestInit[] = []
  globalThis.fetch = async (_input, init) => {
    calls.push(init ?? {})
    return Response.json({ ok: true })
  }

  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    await sessionFetch('/api/v1/resource', { method })
  }

  assert.equal(calls.length, 4)
  for (const init of calls) {
    assert.equal(init.credentials, 'include')
    assert.equal(
      new Headers(init.headers).get(CSRF_HEADER_NAME),
      'token/with space+plus',
    )
  }
})

test('a missing CSRF cookie is bootstrapped before the mutating request', async () => {
  let cookie = ''
  installDocumentCookie(() => cookie)
  const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = []
  globalThis.fetch = async (input, init) => {
    calls.push({ input, init })

    if (String(input) === CSRF_BOOTSTRAP_PATH) {
      cookie = 'XSRF-TOKEN=refreshed%3Atoken'
      return new Response(null, { status: 204 })
    }

    return Response.json({ ok: true })
  }

  await sessionFetch('/api/v1/resource', { method: 'POST' })

  assert.equal(calls.length, 2)
  assert.equal(String(calls[0]?.input), CSRF_BOOTSTRAP_PATH)
  assert.equal(calls[0]?.init?.credentials, 'include')
  assert.equal(String(calls[1]?.input), '/api/v1/resource')
  assert.equal(
    new Headers(calls[1]?.init?.headers).get(CSRF_HEADER_NAME),
    'refreshed:token',
  )
})

test('an aborted mutation stops waiting without cancelling the shared CSRF refresh', async () => {
  let cookie = ''
  let resolveRefresh: ((response: Response) => void) | undefined
  let callCount = 0
  installDocumentCookie(() => cookie)
  globalThis.fetch = () => {
    callCount += 1
    return new Promise<Response>((resolve) => {
      resolveRefresh = resolve
    })
  }
  const controller = new AbortController()

  const mutation = sessionFetch('/api/v1/resource', {
    method: 'POST',
    signal: controller.signal,
  })
  controller.abort()

  await assert.rejects(
    mutation,
    (error: unknown) => {
      assert.ok(error instanceof DOMException)
      assert.equal(error.name, 'AbortError')
      return true
    },
  )
  assert.equal(callCount, 1)

  cookie = 'XSRF-TOKEN=shared-token'
  resolveRefresh?.(new Response(null, { status: 204 }))
  await refreshCsrfCookie()
  assert.equal(callCount, 1)
})

test('a successful refresh without a CSRF cookie throws a typed unavailable error', async () => {
  installDocumentCookie(() => '')
  globalThis.fetch = async () => new Response(null, { status: 204 })

  await assert.rejects(
    sessionFetch('/api/v1/resource', { method: 'POST' }),
    (error: unknown) => {
      assert.ok(error instanceof SessionApiError)
      assert.equal(error.code, 'CSRF_TOKEN_UNAVAILABLE')
      return true
    },
  )
})

test('multipart requests receive CSRF without overriding the browser content type', async () => {
  installDocumentCookie(() => 'XSRF-TOKEN=multipart-token')
  let capturedInit: RequestInit | undefined
  globalThis.fetch = async (_input, init) => {
    capturedInit = init
    return Response.json({ ok: true })
  }
  const formData = new FormData()
  formData.append('file', new Blob(['chart']), 'chart.png')

  await sessionFetch('/api/v1/attachments', {
    body: formData,
    method: 'POST',
  })

  const headers = new Headers(capturedInit?.headers)
  assert.equal(headers.get(CSRF_HEADER_NAME), 'multipart-token')
  assert.equal(headers.has('Content-Type'), false)
  assert.equal(capturedInit?.body, formData)
})

test('logout uses the shared session client with CSRF protection', async () => {
  installDocumentCookie(() => 'XSRF-TOKEN=logout%20token')
  let capturedInput: RequestInfo | URL | undefined
  let capturedInit: RequestInit | undefined
  globalThis.fetch = async (input, init) => {
    capturedInput = input
    capturedInit = init
    return new Response(null, { status: 204 })
  }

  await logout()

  assert.equal(String(capturedInput), '/api/v1/auth/logout')
  assert.equal(capturedInit?.method, 'POST')
  assert.equal(capturedInit?.credentials, 'include')
  assert.equal(
    new Headers(capturedInit?.headers).get(CSRF_HEADER_NAME),
    'logout token',
  )
})

function installDocumentCookie(readCookie: () => string) {
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      get cookie() {
        return readCookie()
      },
    },
  })
}
