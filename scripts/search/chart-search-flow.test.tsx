// @vitest-environment jsdom

import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { ChatMessage, ChatThread } from '../../src/lib/api/chat.ts'
import type {
  ChartSearchSseChange,
  ChartSearchSseOptions,
  ChartSearchState,
} from '../../src/lib/api/chartSearchStream.ts'
import { useChartSearchFlow } from '../../src/features/search/useChartSearchFlow.ts'

const apiMocks = vi.hoisted(() => ({
  createChatMessage: vi.fn(),
  createChatThread: vi.fn(),
  deleteChatThread: vi.fn(),
  fetchChartSearchRequest: vi.fn(),
  fetchChatMessages: vi.fn(),
  fetchChatThreads: vi.fn(),
  updateChatThreadTitle: vi.fn(),
}))

const streamMocks = vi.hoisted(() => ({
  connect: vi.fn(),
}))

vi.mock('../../src/lib/api/chat.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/lib/api/chat.ts')>(),
  createChatMessage: apiMocks.createChatMessage,
  createChatThread: apiMocks.createChatThread,
  deleteChatThread: apiMocks.deleteChatThread,
  fetchChartSearchRequest: apiMocks.fetchChartSearchRequest,
  fetchChatMessages: apiMocks.fetchChatMessages,
  fetchChatThreads: apiMocks.fetchChatThreads,
  updateChatThreadTitle: apiMocks.updateChatThreadTitle,
}))

vi.mock('../../src/lib/api/chartSearchStream.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/lib/api/chartSearchStream.ts')>(),
  connectChartSearchSse: streamMocks.connect,
}))

type StreamConnection = {
  disconnect: ReturnType<typeof vi.fn>
  onChanged: (states: ChartSearchState[], change: ChartSearchSseChange) => void
  options: ChartSearchSseOptions
  threadId: number
}

const connections: StreamConnection[] = []
const threadOne = createThread(1)
const threadTwo = createThread(2)

beforeEach(() => {
  connections.length = 0
  vi.stubGlobal('EventSource', class {})
  for (const mock of Object.values(apiMocks)) {
    mock.mockReset()
  }
  streamMocks.connect.mockReset()
  streamMocks.connect.mockImplementation((
    _apiBaseUrl: string,
    threadId: number,
    onChanged: StreamConnection['onChanged'],
    options: ChartSearchSseOptions,
  ) => {
    const disconnect = vi.fn()
    connections.push({ disconnect, onChanged, options, threadId })
    return disconnect
  })
  apiMocks.fetchChatThreads.mockResolvedValue({
    nextBeforeLastMessageAt: null,
    nextBeforeThreadId: null,
    threads: [threadOne, threadTwo],
  })
  apiMocks.fetchChatMessages.mockImplementation(async (threadId: number) => ({
    messages: [],
    nextBeforeMessageId: null,
    threadId,
  }))
})

afterEach(() => {
  vi.useRealTimers()
  cleanup()
  vi.unstubAllGlobals()
})

describe('chart search SSE lifecycle', () => {
  test('reloading messages for the selected thread preserves its EventSource connection', async () => {
    const { result } = renderChartSearchFlow()

    await selectThread(result, threadOne)
    expect(connections).toHaveLength(1)

    act(() => result.current.handleThreadSelect(threadOne))
    await waitFor(() => expect(apiMocks.fetchChatMessages).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(result.current.messageListStatus).toBe('success'))

    expect(connections).toHaveLength(1)
    expect(connections[0]?.disconnect).not.toHaveBeenCalled()
  })

  test('changing threads closes the previous EventSource before opening the next one', async () => {
    const { result } = renderChartSearchFlow()

    await selectThread(result, threadOne)
    await selectThread(result, threadTwo)

    expect(connections.map(({ threadId }) => threadId)).toEqual([1, 2])
    expect(connections[0]?.disconnect).toHaveBeenCalledTimes(1)
    expect(connections[1]?.disconnect).not.toHaveBeenCalled()
  })

  test('logout preparation closes the active EventSource and failure recovery reconnects it', async () => {
    const { result } = renderChartSearchFlow()

    await selectThread(result, threadOne)
    const connection = connections[0]!

    act(() => result.current.suspendRealtimeForLogout())
    expect(connection.disconnect).toHaveBeenCalledTimes(1)

    act(() => result.current.resumeRealtimeAfterLogoutFailure())
    await waitFor(() => expect(connections).toHaveLength(2))
    expect(connections[1]?.threadId).toBe(threadOne.id)
  })

  test('a stream error enables polling and a later snapshot disables it without reconnecting', async () => {
    apiMocks.fetchChatMessages.mockImplementation(async (threadId: number) => ({
      messages: [createAssistantMessage(threadId, 100, 'RUNNING')],
      nextBeforeMessageId: null,
      threadId,
    }))
    apiMocks.fetchChartSearchRequest.mockResolvedValue(createSearchState(1, 100, 'RUNNING'))
    const { result } = renderChartSearchFlow()

    await selectThread(result, threadOne)
    const connection = connections[0]!

    vi.useFakeTimers()
    act(() => connection.options.onError?.())
    await act(async () => vi.advanceTimersByTimeAsync(0))
    expect(apiMocks.fetchChartSearchRequest).toHaveBeenCalledWith(100)

    act(() => connection.options.onSnapshot?.())
    const pollCountAfterSnapshot = apiMocks.fetchChartSearchRequest.mock.calls.length
    await act(async () => vi.advanceTimersByTimeAsync(3000))

    expect(apiMocks.fetchChartSearchRequest).toHaveBeenCalledTimes(pollCountAfterSnapshot)
    expect(connections).toHaveLength(1)
    expect(connection.disconnect).not.toHaveBeenCalled()
  })

  test('polling starts when the initial snapshot does not arrive within the recovery timeout', async () => {
    vi.useFakeTimers()
    apiMocks.fetchChatMessages.mockImplementation(async (threadId: number) => ({
      messages: [createAssistantMessage(threadId, 100, 'PENDING')],
      nextBeforeMessageId: null,
      threadId,
    }))
    apiMocks.fetchChartSearchRequest.mockResolvedValue(createSearchState(1, 100, 'PENDING'))
    const { result } = renderChartSearchFlow()

    act(() => result.current.handleThreadSelect(threadOne))
    await act(async () => vi.advanceTimersByTimeAsync(0))
    expect(connections).toHaveLength(1)
    expect(apiMocks.fetchChartSearchRequest).not.toHaveBeenCalled()

    await act(async () => vi.advanceTimersByTimeAsync(9999))
    expect(apiMocks.fetchChartSearchRequest).not.toHaveBeenCalled()

    await act(async () => vi.advanceTimersByTimeAsync(1))
    expect(apiMocks.fetchChartSearchRequest).toHaveBeenCalledWith(100)
  })

  test('a stale thread-list response cannot overwrite a newer response', async () => {
    const { result } = renderChartSearchFlow()

    await selectThread(result, threadOne)
    await waitFor(() => expect(result.current.threadListStatus).toBe('success'))
    const firstResponse = deferred<ReturnType<typeof threadListResponse>>()
    const secondResponse = deferred<ReturnType<typeof threadListResponse>>()
    apiMocks.fetchChatThreads.mockReset()
    apiMocks.fetchChatThreads
      .mockImplementationOnce(() => firstResponse.promise)
      .mockImplementationOnce(() => secondResponse.promise)
    const connection = connections[0]!

    act(() => connection.onChanged(
      [createSearchState(1, 100, 'SUCCEEDED')],
      { changedRequestIds: [100], source: 'chart-search' },
    ))
    act(() => connection.onChanged(
      [
        createSearchState(1, 100, 'SUCCEEDED'),
        createSearchState(1, 200, 'FAILED'),
      ],
      { changedRequestIds: [200], source: 'chart-search' },
    ))
    expect(apiMocks.fetchChatThreads).toHaveBeenCalledTimes(2)

    await act(async () => {
      secondResponse.resolve(threadListResponse([threadTwo]))
      await secondResponse.promise
    })
    expect(result.current.threads.map((thread) => thread.id)).toEqual([2])

    await act(async () => {
      firstResponse.resolve(threadListResponse([threadOne]))
      await firstResponse.promise
    })
    expect(result.current.threads.map((thread) => thread.id)).toEqual([2])
  })
})

describe('chat thread title updates', () => {
  test('replaces the matching sidebar thread with the PATCH response', async () => {
    const updatedThread = {
      ...threadOne,
      title: 'Renamed analysis',
      updatedAt: 100,
    }
    apiMocks.updateChatThreadTitle.mockResolvedValue(updatedThread)
    const { result } = renderChartSearchFlow()

    await waitFor(() => expect(result.current.threads).toHaveLength(2))
    await act(async () => {
      await result.current.handleThreadRename(threadOne, 'Renamed analysis')
    })

    expect(apiMocks.updateChatThreadTitle).toHaveBeenCalledWith(threadOne.id, 'Renamed analysis')
    expect(result.current.threads.find(({ id }) => id === threadOne.id)).toEqual(updatedThread)
  })
})

function renderChartSearchFlow() {
  return renderHook(() => useChartSearchFlow({
    isAuthenticated: true,
    onFileRejected: vi.fn(),
    onNavigateWorkspace: vi.fn(),
    onQuestionLimitExceeded: vi.fn(),
    onThreadLimitExceeded: vi.fn(),
    page: 'workspace',
  }))
}

async function selectThread(
  result: ReturnType<typeof renderChartSearchFlow>['result'],
  thread: ChatThread,
) {
  act(() => result.current.handleThreadSelect(thread))
  await waitFor(() => expect(result.current.selectedThreadId).toBe(thread.id))
  await waitFor(() => expect(
    connections.some((connection) => connection.threadId === thread.id),
  ).toBe(true))
}

function createThread(id: number): ChatThread {
  return {
    createdAt: id,
    id,
    lastMessageAt: id,
    lastMessagePreview: '',
    messageCount: 1,
    status: 'ACTIVE',
    title: `Thread ${id}`,
    updatedAt: id,
  }
}

function createAssistantMessage(
  threadId: number,
  requestId: number,
  status: string,
): ChatMessage {
  return {
    attachments: [],
    content: '',
    contentJson: { requestId, status },
    createdAt: 1,
    id: requestId,
    role: 'ASSISTANT',
    threadId,
  }
}

function createSearchState(
  threadId: number,
  requestId: number,
  status: string,
): ChartSearchState {
  return {
    assistantContentJson: { requestId, status },
    assistantMessageId: requestId,
    requestId,
    stage: 'SEARCHING',
    status,
    threadId,
  }
}

function threadListResponse(threads: ChatThread[]) {
  return {
    nextBeforeLastMessageAt: null,
    nextBeforeThreadId: null,
    threads,
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise
  })

  return { promise, resolve }
}
