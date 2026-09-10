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

const originalEventSource = Object.getOwnPropertyDescriptor(globalThis, 'EventSource')

afterEach(() => {
  FakeEventSource.instances.length = 0

  if (originalEventSource) {
    Object.defineProperty(globalThis, 'EventSource', originalEventSource)
  } else {
    Reflect.deleteProperty(globalThis, 'EventSource')
  }
})

test('SSE snapshot and live events merge idempotently by requestId', () => {
  installFakeEventSource()
  const changes: Array<{
    change: ChartSearchSseChange
    requests: ChartSearchState[]
  }> = []

  const disconnect = connectChartSearchSse(
    'https://api.example.com',
    10,
    (requests, change) => changes.push({ change, requests }),
  )
  const source = FakeEventSource.instances[0]
  assert.ok(source)
  assert.equal(
    source.url,
    'https://api.example.com/api/v1/chart-search/stream?threadId=10',
  )
  assert.deepEqual(source.options, { withCredentials: true })

  source.emit('snapshot', JSON.stringify({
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
  }))
  source.emit('chart-search', JSON.stringify({
    requestId: 100,
    threadId: 10,
    userMessageId: 101,
    assistantMessageId: 102,
    status: 'SUCCEEDED',
    stage: 'COMPLETED',
    assistantContentJson: { requestId: 100, status: 'SUCCEEDED' },
    completedAt: 1770000012,
  }))

  assert.equal(changes.length, 2)
  assert.deepEqual(changes[0]?.change, {
    changedRequestIds: [100],
    source: 'snapshot',
  })
  assert.equal(changes[1]?.requests.length, 1)
  assert.equal(changes[1]?.requests[0]?.status, 'SUCCEEDED')
  assert.equal(changes[1]?.requests[0]?.createdAt, 1770000000)
  assert.equal(changes[1]?.requests[0]?.searchMode, 'IMAGE_ONLY')
  assert.equal(changes[1]?.requests[0]?.completedAt, 1770000012)

  source.emit('snapshot', JSON.stringify({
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
  }))

  assert.equal(changes.length, 3)
  assert.equal(changes[2]?.requests.length, 2)
  assert.equal(changes[2]?.requests[0]?.status, 'FAILED')
  assert.equal(changes[2]?.requests[0]?.createdAt, undefined)
  assert.equal(changes[2]?.requests[0]?.searchMode, undefined)
  assert.equal(changes[2]?.requests[0]?.completedAt, undefined)
  assert.deepEqual(changes[2]?.change.changedRequestIds, [100, 200])

  disconnect()
  assert.equal(source.closeCount, 1)
})

test('restart and transport errors keep EventSource open for automatic reconnect', () => {
  installFakeEventSource()
  let errorCount = 0
  let fallbackEnabled = false
  const disconnect = connectChartSearchSse(
    '',
    10,
    () => {},
    {
      onError: () => {
        errorCount += 1
        fallbackEnabled = true
      },
      onSnapshot: () => {
        fallbackEnabled = false
      },
    },
  )
  const source = FakeEventSource.instances[0]
  assert.ok(source)

  source.emit('server-restarting', JSON.stringify({ retryAfterMillis: 3000 }))
  source.fail()

  assert.equal(errorCount, 1)
  assert.equal(fallbackEnabled, true)
  assert.equal(source.closeCount, 0)

  source.emit('snapshot', JSON.stringify({
    threadId: 10,
    serverTime: 1770000020,
    requests: [],
  }))
  assert.equal(fallbackEnabled, false)
  assert.equal(source.closeCount, 0)

  disconnect()
  assert.equal(source.closeCount, 1)
})

test('invalid or cross-thread stream payloads trigger fallback without changing state', () => {
  installFakeEventSource()
  let errorCount = 0
  let changeCount = 0
  const disconnect = connectChartSearchSse(
    '',
    10,
    () => { changeCount += 1 },
    { onError: () => { errorCount += 1 } },
  )
  const source = FakeEventSource.instances[0]
  assert.ok(source)

  source.emit('snapshot', '{invalid json')
  source.emit('chart-search', JSON.stringify({
    requestId: 100,
    threadId: 11,
    assistantMessageId: 102,
    status: 'RUNNING',
    stage: 'SEARCHING',
    assistantContentJson: {},
  }))

  assert.equal(errorCount, 2)
  assert.equal(changeCount, 0)
  assert.equal(source.closeCount, 0)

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

function installFakeEventSource() {
  Object.defineProperty(globalThis, 'EventSource', {
    configurable: true,
    value: FakeEventSource,
  })
}

class FakeEventSource {
  static instances: FakeEventSource[] = []

  readonly listeners = new Map<string, Set<EventListenerOrEventListenerObject>>()
  readonly options: EventSourceInit | undefined
  readonly url: string
  closeCount = 0
  onerror: ((event: Event) => void) | null = null

  constructor(url: string | URL, options?: EventSourceInit) {
    this.url = String(url)
    this.options = options
    FakeEventSource.instances.push(this)
  }

  addEventListener(type: string, listener: EventListenerOrEventListenerObject) {
    const listeners = this.listeners.get(type) ?? new Set()
    listeners.add(listener)
    this.listeners.set(type, listeners)
  }

  close() {
    this.closeCount += 1
  }

  emit(type: string, data: string) {
    const event = { data, type } as MessageEvent<string>
    for (const listener of this.listeners.get(type) ?? []) {
      if (typeof listener === 'function') {
        listener(event)
      } else {
        listener.handleEvent(event)
      }
    }
  }

  fail() {
    this.onerror?.({ type: 'error' } as Event)
  }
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
