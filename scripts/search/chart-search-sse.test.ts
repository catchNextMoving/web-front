import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import {
  connectChartSearchSse,
  type ChartSearchSseChange,
  type ChartSearchState,
} from '../../src/modules/search/api/chartSearchStream.ts'
import {
  isInProgressChartSearchStatus,
  reconcileChartSearchStates,
  reconcileLoadedMessages,
  shouldReloadThreadsForTransitions,
} from '../../src/modules/workspace/model/chartSearchMessageState.ts'
import type { ChatMessage } from '../../src/modules/workspace/api/chat.ts'

const originalFetch = globalThis.fetch
const streams: ControlledSseStream[] = []

afterEach(() => {
  globalThis.fetch = originalFetch
  streams.splice(0).forEach((stream) => stream.close())
})

test('fetch SSE snapshot and live events merge idempotently by requestId', async () => {
  const stream = controlledSseStream()
  let request: { init?: RequestInit, url: string } | null = null
  globalThis.fetch = async (input, init) => {
    request = { init, url: String(input) }
    return stream.response
  }
  const changes: Array<{
    change: ChartSearchSseChange
    requests: ChartSearchState[]
  }> = []

  const disconnect = connectChartSearchSse(
    'https://api.example.com',
    10,
    (requests, change) => changes.push({ change, requests }),
  )
  await waitFor(() => request !== null)
  assert.equal(
    request?.url,
    'https://api.example.com/api/v1/chart-search/stream?threadId=10',
  )
  assert.equal(request?.init?.credentials, 'include')
  assert.equal(new Headers(request?.init?.headers).get('accept'), 'text/event-stream')

  stream.emit('snapshot', {
    threadId: 10,
    serverTime: 1770000012,
    requests: [{
      requestId: 100,
      threadId: 10,
      userMessageId: 101,
      assistantMessageId: 102,
      status: 'RUNNING',
      stage: 'SEARCHING',
      searchMode: 'IMAGE_ONLY',
      assistantContentJson: { requestId: 100, status: 'RUNNING' },
      errorCode: null,
      errorMessage: null,
      createdAt: 1770000000,
      completedAt: null,
    }],
  })
  stream.emit('chart-search', {
    requestId: 100,
    threadId: 10,
    userMessageId: 101,
    assistantMessageId: 102,
    status: 'SUCCEEDED',
    stage: 'COMPLETED',
    assistantContentJson: { requestId: 100, status: 'SUCCEEDED' },
    completedAt: 1770000012,
  })

  await waitFor(() => changes.length === 2)
  assert.deepEqual(changes[0]?.change, {
    changedRequestIds: [100],
    source: 'snapshot',
  })
  assert.equal(changes[1]?.requests.length, 1)
  assert.equal(changes[1]?.requests[0]?.status, 'SUCCEEDED')
  assert.equal(changes[1]?.requests[0]?.createdAt, 1770000000)
  assert.equal(changes[1]?.requests[0]?.searchMode, 'IMAGE_ONLY')
  assert.equal(changes[1]?.requests[0]?.completedAt, 1770000012)

  stream.emit('snapshot', {
    threadId: 10,
    serverTime: 1770000020,
    requests: [
      {
        requestId: 100,
        threadId: 10,
        assistantMessageId: 102,
        status: 'FAILED',
        stage: 'FAILED',
        assistantContentJson: { requestId: 100, status: 'FAILED' },
      },
      {
        requestId: 200,
        threadId: 10,
        assistantMessageId: 202,
        status: 'RUNNING',
        stage: 'ANALYZING_IMAGE',
        assistantContentJson: { requestId: 200, status: 'RUNNING' },
      },
    ],
  })

  await waitFor(() => changes.length === 3)
  assert.equal(changes[2]?.requests.length, 2)
  assert.equal(changes[2]?.requests[0]?.status, 'FAILED')
  assert.equal(changes[2]?.requests[0]?.createdAt, undefined)
  assert.equal(changes[2]?.requests[0]?.searchMode, undefined)
  assert.equal(changes[2]?.requests[0]?.completedAt, undefined)
  assert.deepEqual(changes[2]?.change.changedRequestIds, [100, 200])

  disconnect()
  assert.equal(request?.init?.signal?.aborted, true)
})

test('a reconnect reuses the server event id through Last-Event-ID', async () => {
  const reconnectedStream = controlledSseStream()
  const requestHeaders: Headers[] = []
  let requestCount = 0
  globalThis.fetch = async (_input, init) => {
    requestHeaders.push(new Headers(init?.headers))
    requestCount += 1
    if (requestCount === 1) {
      return sseResponse([
        'retry: 0',
        'event: connected',
        'id: sse:connection-one',
        'data: {"threadId":10}',
        '',
      ].join('\n'))
    }
    return reconnectedStream.response
  }

  const disconnect = connectChartSearchSse(
    '',
    10,
    () => {},
  )
  await waitFor(() => requestHeaders.length === 2)
  assert.equal(requestHeaders[0]?.get('last-event-id'), null)
  assert.equal(requestHeaders[1]?.get('last-event-id'), 'sse:connection-one')

  disconnect()
})

test('SSE preserves structured clarification codes, warnings, and legacy fields', async () => {
  const stream = controlledSseStream()
  globalThis.fetch = async () => stream.response
  const changes: ChartSearchState[][] = []
  const disconnect = connectChartSearchSse('', 10, (requests) => changes.push(requests))
  const assistantContentJson = {
    requestId: 100,
    status: 'NEEDS_INPUT',
    errorCode: 'SEARCH_NEEDS_INPUT',
    warnings: [{ code: 'missing_chart_metadata' }],
    missingFields: ['symbol', 'interval'],
    inputPattern: {},
    resultSet: null,
  }

  stream.emit('chart-search', {
    requestId: 100,
    threadId: 10,
    userMessageId: 101,
    assistantMessageId: 102,
    status: 'NEEDS_INPUT',
    stage: 'COMPLETED',
    assistantContentJson,
  })

  await waitFor(() => changes.length === 1)
  assert.deepEqual(changes[0]?.[0]?.assistantContentJson, assistantContentJson)
  disconnect()
})

test('429 connection caps and 503 registry failures are reported separately', async () => {
  const cases = [
    [429, 'ACCOUNT_SSE_CONNECTION_LIMIT_EXCEEDED', 'connection-limit-exceeded'],
    [503, 'SSE_CONNECTION_REGISTRY_UNAVAILABLE', 'service-unavailable'],
  ] as const

  for (const [status, code, reason] of cases) {
    const failures: Array<{ code: string | null, reason: string, retryAfterSeconds: number | null }> = []
    globalThis.fetch = async () => Response.json(
      { code, message: 'Unavailable', details: { retryAfterSeconds: 45 } },
      { status, headers: { 'Retry-After': '45' } },
    )
    const disconnect = connectChartSearchSse('', 10, () => {}, {
      onError: (failure) => failures.push(failure),
    })

    await waitFor(() => failures.length === 1)
    assert.deepEqual(failures[0], { code, reason, retryAfterSeconds: 45 })
    disconnect()
  }
})

test('invalid or cross-thread stream payloads trigger fallback without changing state', async () => {
  const stream = controlledSseStream()
  globalThis.fetch = async () => stream.response
  let errorCount = 0
  let changeCount = 0
  const disconnect = connectChartSearchSse(
    '',
    10,
    () => { changeCount += 1 },
    { onError: (failure) => {
      assert.equal(failure.reason, 'transport-error')
      errorCount += 1
    } },
  )

  stream.emitRaw('event: snapshot\ndata: {invalid json\n\n')
  stream.emit('chart-search', {
    requestId: 100,
    threadId: 11,
    assistantMessageId: 102,
    status: 'RUNNING',
    stage: 'SEARCHING',
    assistantContentJson: {},
  })

  await waitFor(() => errorCount === 2)
  assert.equal(errorCount, 2)
  assert.equal(changeCount, 0)

  disconnect()
})

test('a duplicate terminal event produces no transition or thread reload', () => {
  const completedState = chartSearchState({
    assistantContentJson: { requestId: 100, status: 'SUCCEEDED' },
    completedAt: 1770000012,
    stage: 'COMPLETED',
    status: 'SUCCEEDED',
  })
  const knownStates = new Map([[completedState.requestId, completedState]])
  const duplicateState = structuredClone(completedState)

  const { transitions } = reconcileChartSearchStates(
    knownStates,
    [duplicateState],
    [duplicateState.requestId],
    'chart-search',
  )

  assert.equal(transitions.length, 0)
  assert.equal(
    shouldReloadThreadsForTransitions(transitions, [assistantMessage('SUCCEEDED')], 'chart-search'),
    false,
  )
})

test('a running-to-terminal transition refreshes the thread list once', () => {
  const runningState = chartSearchState()
  const completedState = chartSearchState({
    assistantContentJson: { requestId: 100, status: 'SUCCEEDED' },
    completedAt: 1770000012,
    stage: 'COMPLETED',
    status: 'SUCCEEDED',
  })
  const knownStates = new Map([[runningState.requestId, runningState]])
  const { transitions } = reconcileChartSearchStates(
    knownStates,
    [completedState],
    [completedState.requestId],
    'chart-search',
  )

  assert.equal(transitions.length, 1)
  assert.equal(
    shouldReloadThreadsForTransitions(transitions, [assistantMessage('RUNNING')], 'chart-search'),
    true,
  )
})

test('PENDING and RUNNING are both treated as in-progress states', () => {
  assert.equal(isInProgressChartSearchStatus('PENDING'), true)
  assert.equal(isInProgressChartSearchStatus('RUNNING'), true)
  assert.equal(isInProgressChartSearchStatus('SUCCEEDED'), false)
})

test('a delayed live event cannot regress a terminal state', () => {
  const completedState = chartSearchState({
    assistantContentJson: { requestId: 100, status: 'SUCCEEDED' },
    completedAt: 1770000012,
    stage: 'COMPLETED',
    status: 'SUCCEEDED',
  })
  const delayedRunningState = chartSearchState()
  const knownStates = new Map([[completedState.requestId, completedState]])

  const { nextStates, transitions } = reconcileChartSearchStates(
    knownStates,
    [delayedRunningState],
    [delayedRunningState.requestId],
    'chart-search',
  )

  assert.equal(transitions.length, 0)
  assert.equal(nextStates.get(100)?.status, 'SUCCEEDED')
})

test('an authoritative reconnect snapshot can replace the previously known state', () => {
  const completedState = chartSearchState({
    assistantContentJson: { requestId: 100, status: 'SUCCEEDED' },
    completedAt: 1770000012,
    stage: 'COMPLETED',
    status: 'SUCCEEDED',
  })
  const snapshotState = chartSearchState()
  const knownStates = new Map([[completedState.requestId, completedState]])

  const { nextStates, transitions } = reconcileChartSearchStates(
    knownStates,
    [snapshotState],
    [snapshotState.requestId],
    'snapshot',
  )

  assert.equal(transitions.length, 1)
  assert.equal(nextStates.get(100)?.status, 'RUNNING')
})

test('a delayed in-progress event cannot move the stage backwards', () => {
  const searchingState = chartSearchState({ stage: 'SEARCHING' })
  const delayedAnalyzingState = chartSearchState({ stage: 'ANALYZING_IMAGE' })
  const knownStates = new Map([[searchingState.requestId, searchingState]])

  const { nextStates, transitions } = reconcileChartSearchStates(
    knownStates,
    [delayedAnalyzingState],
    [delayedAnalyzingState.requestId],
    'chart-search',
  )

  assert.equal(transitions.length, 0)
  assert.equal(nextStates.get(100)?.stage, 'SEARCHING')
})

test('an unknown stage remains forward compatible instead of blocking later updates', () => {
  const futureStage = chartSearchState({ stage: 'FUTURE_BACKEND_STAGE' })
  const nextKnownStage = chartSearchState({ stage: 'SEARCHING' })
  const knownStates = new Map([[futureStage.requestId, futureStage]])

  const { nextStates, transitions } = reconcileChartSearchStates(
    knownStates,
    [nextKnownStage],
    [nextKnownStage.requestId],
    'chart-search',
  )

  assert.equal(transitions.length, 1)
  assert.equal(nextStates.get(100)?.stage, 'SEARCHING')
})

test('a message response cannot roll back an SSE state received during the request', () => {
  const staleResponse = [assistantMessage('RUNNING')]
  const runningState = chartSearchState()
  const completedState = chartSearchState({
    assistantContentJson: { requestId: 100, status: 'SUCCEEDED' },
    completedAt: 1770000012,
    stage: 'COMPLETED',
    status: 'SUCCEEDED',
  })
  const statesAtRequestStart = new Map([[runningState.requestId, runningState]])
  const currentStates = new Map([[completedState.requestId, completedState]])

  const messages = reconcileLoadedMessages(
    staleResponse,
    statesAtRequestStart,
    currentStates,
  )

  assert.equal(messages[0]?.contentJson?.status, 'SUCCEEDED')
})

test('a message response remains authoritative when no SSE update arrived during the request', () => {
  const completedResponse = [assistantMessage('SUCCEEDED')]
  const olderRunningState = chartSearchState({
    assistantContentJson: { requestId: 100, status: 'RUNNING' },
  })
  const statesAtRequestStart = new Map([[olderRunningState.requestId, olderRunningState]])
  const currentStates = new Map(statesAtRequestStart)

  const messages = reconcileLoadedMessages(
    completedResponse,
    statesAtRequestStart,
    currentStates,
  )

  assert.equal(messages, completedResponse)
  assert.equal(messages[0]?.contentJson?.status, 'SUCCEEDED')
})

test('an unrelated SSE update does not overwrite newer REST state for another request', () => {
  const completedResponse = [assistantMessage('SUCCEEDED')]
  const olderRunningState = chartSearchState()
  const unrelatedState = chartSearchState({
    assistantContentJson: { requestId: 200, status: 'RUNNING' },
    assistantMessageId: 202,
    requestId: 200,
  })
  const statesAtRequestStart = new Map([[olderRunningState.requestId, olderRunningState]])
  const currentStates = new Map(statesAtRequestStart)
  currentStates.set(unrelatedState.requestId, unrelatedState)

  const messages = reconcileLoadedMessages(
    completedResponse,
    statesAtRequestStart,
    currentStates,
  )

  assert.equal(messages[0]?.contentJson?.status, 'SUCCEEDED')
})

class ControlledSseStream {
  readonly response: Response
  private controller: ReadableStreamDefaultController<Uint8Array> | null = null
  private readonly encoder = new TextEncoder()

  constructor() {
    this.response = new Response(new ReadableStream<Uint8Array>({
      start: (controller) => {
        this.controller = controller
      },
    }), { headers: { 'content-type': 'text/event-stream' } })
  }

  emit(event: string, data: unknown, id = 'sse:test-connection') {
    this.emitRaw(`event: ${event}\nid: ${id}\ndata: ${JSON.stringify(data)}\n\n`)
  }

  emitRaw(value: string) {
    this.controller?.enqueue(this.encoder.encode(value))
  }

  close() {
    try {
      this.controller?.close()
    } catch {
      // A test may close the same stream after the reader has already ended.
    }
    this.controller = null
  }
}

function controlledSseStream() {
  const stream = new ControlledSseStream()
  streams.push(stream)
  return stream
}

function sseResponse(body: string) {
  return new Response(body, { headers: { 'content-type': 'text/event-stream' } })
}

async function waitFor(predicate: () => boolean) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (predicate()) return
    await new Promise((resolve) => setTimeout(resolve, 0))
  }

  assert.fail('Timed out waiting for asynchronous SSE work')
}

function assistantMessage(status: string): ChatMessage {
  return {
    attachments: [],
    content: '',
    contentJson: { requestId: 100, status },
    createdAt: 1770000000,
    id: 102,
    role: 'ASSISTANT',
    threadId: 10,
  }
}

function chartSearchState(
  overrides: Partial<ChartSearchState> = {},
): ChartSearchState {
  return {
    assistantContentJson: { requestId: 100, status: 'RUNNING' },
    assistantMessageId: 102,
    requestId: 100,
    stage: 'SEARCHING',
    status: 'RUNNING',
    threadId: 10,
    ...overrides,
  }
}
