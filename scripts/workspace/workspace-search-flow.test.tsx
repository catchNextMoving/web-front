// @vitest-environment jsdom

import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { DragEvent } from 'react'
import { ChatApiError, type ChatMessage, type ChatThread } from '../../src/modules/workspace/api/chat.ts'
import type {
  ChartSearchSseChange,
  ChartSearchSseOptions,
  ChartSearchState,
} from '../../src/modules/search/api/chartSearchStream.ts'
import { useWorkspaceSearchFlow } from '../../src/modules/workspace/model/useWorkspaceSearchFlow.ts'

const apiMocks = vi.hoisted(() => ({
  createChatMessage: vi.fn(),
  createChatThread: vi.fn(),
  deleteChatThread: vi.fn(),
  fetchChartSearchRequest: vi.fn(),
  fetchSearchEngineVersions: vi.fn(),
  fetchChatMessages: vi.fn(),
  fetchChatThreads: vi.fn(),
  updateChatThreadTitle: vi.fn(),
}))

const streamMocks = vi.hoisted(() => ({
  connect: vi.fn(),
}))

vi.mock('../../src/modules/workspace/api/chat.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/modules/workspace/api/chat.ts')>(),
  createChatMessage: apiMocks.createChatMessage,
  createChatThread: apiMocks.createChatThread,
  deleteChatThread: apiMocks.deleteChatThread,
  fetchChatMessages: apiMocks.fetchChatMessages,
  fetchChatThreads: apiMocks.fetchChatThreads,
  updateChatThreadTitle: apiMocks.updateChatThreadTitle,
}))

vi.mock('../../src/modules/search/api/chartSearch', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/modules/search/api/chartSearch')>(),
  fetchChartSearchRequest: apiMocks.fetchChartSearchRequest,
  fetchSearchEngineVersions: apiMocks.fetchSearchEngineVersions,
}))

vi.mock('../../src/modules/search/api/chartSearchStream.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/modules/search/api/chartSearchStream.ts')>(),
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
  apiMocks.fetchSearchEngineVersions.mockResolvedValue({
    defaultVersion: 'v1',
    versions: [
      { version: 'v1', displayName: 'Search V1', selectable: true },
      { version: 'v2', displayName: 'Search V2', selectable: true },
    ],
  })
})

afterEach(() => {
  vi.useRealTimers()
  cleanup()
  vi.unstubAllGlobals()
})

describe('chart search SSE lifecycle', () => {
  test('reloading messages for the selected thread preserves its SSE connection', async () => {
    const { result } = renderChartSearchFlow()

    await selectThread(result, threadOne)
    expect(connections).toHaveLength(1)

    act(() => result.current.handleThreadSelect(threadOne))
    await waitFor(() => expect(apiMocks.fetchChatMessages).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(result.current.messageListStatus).toBe('success'))

    expect(connections).toHaveLength(1)
    expect(connections[0]?.disconnect).not.toHaveBeenCalled()
  })

  test('changing threads closes the previous SSE connection before opening the next one', async () => {
    const { result } = renderChartSearchFlow()

    await selectThread(result, threadOne)
    await selectThread(result, threadTwo)

    expect(connections.map(({ threadId }) => threadId)).toEqual([1, 2])
    expect(connections[0]?.disconnect).toHaveBeenCalledTimes(1)
    expect(connections[1]?.disconnect).not.toHaveBeenCalled()
  })

  test('logout preparation closes the active SSE connection and failure recovery reconnects it', async () => {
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
    act(() => connection.options.onError?.(transportFailure()))
    await act(async () => vi.advanceTimersByTimeAsync(0))
    expect(apiMocks.fetchChartSearchRequest).toHaveBeenCalledWith(100)
    expect(result.current.streamFallbackReason).toBe('transport-error')

    act(() => connection.options.onSnapshot?.())
    expect(result.current.streamFallbackReason).toBeNull()
    const pollCountAfterSnapshot = apiMocks.fetchChartSearchRequest.mock.calls.length
    await act(async () => vi.advanceTimersByTimeAsync(3000))

    expect(apiMocks.fetchChartSearchRequest).toHaveBeenCalledTimes(pollCountAfterSnapshot)
    expect(connections).toHaveLength(1)
    expect(connection.disconnect).not.toHaveBeenCalled()
  })

  test('connection caps and registry outages remain distinguishable while polling', async () => {
    const { result } = renderChartSearchFlow()
    await selectThread(result, threadOne)
    const connection = connections[0]!

    act(() => connection.options.onError?.({
      code: 'ACCOUNT_SSE_CONNECTION_LIMIT_EXCEEDED',
      reason: 'connection-limit-exceeded',
      retryAfterSeconds: 45,
    }))
    expect(result.current.streamFallbackReason).toBe('connection-limit-exceeded')

    act(() => connection.options.onError?.({
      code: 'SSE_CONNECTION_REGISTRY_UNAVAILABLE',
      reason: 'service-unavailable',
      retryAfterSeconds: 3,
    }))
    expect(result.current.streamFallbackReason).toBe('service-unavailable')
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

describe('search admission rate limit', () => {
  test('keeps the prompt and image, blocks immediate resubmission, and counts down Retry-After', async () => {
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = vi.fn(() => 'blob:rate-limited-chart')
      static revokeObjectURL = vi.fn()
    })
    vi.stubGlobal('Image', class {
      onload: (() => void) | null = null
      set src(_value: string) { this.onload?.() }
    })
    const { result } = renderChartSearchFlow()
    await selectThread(result, threadOne)
    const file = new File(['chart'], 'rate-limit.png', { type: 'image/png' })
    await attachImage(result, file)
    act(() => result.current.setSearchPrompt('이 문구를 유지해 주세요'))
    apiMocks.createChatMessage.mockRejectedValue(new ChatApiError({
      code: 'ACCOUNT_SEARCH_RATE_LIMIT_EXCEEDED',
      details: { maxRequests: 20, retryAfterSeconds: 2, windowSeconds: 3600 },
      message: 'Search request limit exceeded.',
      status: 429,
    }))
    vi.useFakeTimers()

    act(() => result.current.handleComposerSubmit())
    await act(async () => { await Promise.resolve(); await Promise.resolve() })

    expect(result.current.sendErrorMessage).toBe('ACCOUNT_SEARCH_RATE_LIMIT_EXCEEDED')
    expect(result.current.searchRateLimitRemainingSeconds).toBe(2)
    expect(result.current.canSubmit).toBe(false)
    expect(result.current.searchPrompt).toBe('이 문구를 유지해 주세요')
    expect(result.current.selectedFile).toBe(file)
    act(() => result.current.handleComposerSubmit())
    expect(apiMocks.createChatMessage).toHaveBeenCalledTimes(1)

    await act(async () => vi.advanceTimersByTimeAsync(1000))
    expect(result.current.searchRateLimitRemainingSeconds).toBe(1)
    await act(async () => vi.advanceTimersByTimeAsync(1000))
    expect(result.current.searchRateLimitRemainingSeconds).toBeNull()
    expect(result.current.sendErrorMessage).toBeNull()
    expect(result.current.canSubmit).toBe(true)
  })
})

describe('admin search engine version', () => {
  test('loads the admin catalog and sends the selected version', async () => {
    stubImageAttachment('blob:admin-chart')
    const { result } = renderChartSearchFlow({ isAdmin: true })
    await waitFor(() => expect(result.current.searchEngineVersionStatus).toBe('success'))
    expect(result.current.searchEngineVersion).toBe('v1')
    expect(apiMocks.fetchSearchEngineVersions).toHaveBeenCalledTimes(1)

    await selectThread(result, threadOne)
    const file = new File(['chart'], 'admin.png', { type: 'image/png' })
    await attachImage(result, file)
    act(() => result.current.setSearchEngineVersion('v2'))
    apiMocks.createChatMessage.mockResolvedValue({})
    act(() => result.current.handleComposerSubmit())

    await waitFor(() => expect(apiMocks.createChatMessage).toHaveBeenCalledTimes(1))
    expect(apiMocks.createChatMessage.mock.calls[0]?.[1].contentJson).toMatchObject({
      searchPreferences: { searchEngineVersion: 'v2' },
    })
  })

  test('keeps unavailable v2 disabled and falls back to the selectable default', async () => {
    apiMocks.fetchSearchEngineVersions.mockResolvedValue({
      defaultVersion: 'v1',
      versions: [
        { version: 'v1', displayName: 'Search V1', selectable: true },
        { version: 'v2', displayName: 'Search V2', selectable: false },
      ],
    })
    const { result } = renderChartSearchFlow({ isAdmin: true })
    await waitFor(() => expect(result.current.searchEngineVersionStatus).toBe('success'))

    act(() => result.current.setSearchEngineVersion('v2'))
    expect(result.current.searchEngineVersion).toBe('v1')
  })

  test('never loads or serializes an engine version for a regular user', async () => {
    stubImageAttachment('blob:user-chart')
    const { result } = renderChartSearchFlow()
    await selectThread(result, threadOne)
    await attachImage(result, new File(['chart'], 'user.png', { type: 'image/png' }))
    apiMocks.createChatMessage.mockResolvedValue({})
    act(() => result.current.handleComposerSubmit())

    await waitFor(() => expect(apiMocks.createChatMessage).toHaveBeenCalledTimes(1))
    expect(apiMocks.fetchSearchEngineVersions).not.toHaveBeenCalled()
    const contentJson = apiMocks.createChatMessage.mock.calls[0]?.[1].contentJson
    expect(contentJson.searchPreferences).not.toHaveProperty('searchEngineVersion')
  })

  test.each([
    'CHAT_SEARCH_ENGINE_VERSION_FORBIDDEN',
    'CHAT_SEARCH_ENGINE_VERSION_UNAVAILABLE',
  ])('%s preserves the draft and image with a stable error code', async (code) => {
    stubImageAttachment(`blob:${code}`)
    const { result } = renderChartSearchFlow({ isAdmin: true })
    await waitFor(() => expect(result.current.searchEngineVersionStatus).toBe('success'))
    await selectThread(result, threadOne)
    const file = new File(['chart'], 'retry.png', { type: 'image/png' })
    await attachImage(result, file)
    act(() => result.current.setSearchPrompt('초안과 이미지를 유지해 주세요'))
    apiMocks.createChatMessage.mockRejectedValue(new ChatApiError({
      code,
      message: 'backend diagnostics',
      status: code.endsWith('FORBIDDEN') ? 403 : 409,
    }))

    act(() => result.current.handleComposerSubmit())
    await waitFor(() => expect(result.current.sendStatus).toBe('error'))

    expect(result.current.sendErrorMessage).toBe(code)
    expect(result.current.searchPrompt).toBe('초안과 이미지를 유지해 주세요')
    expect(result.current.selectedFile).toBe(file)
  })
})

describe('search execution capacity failure', () => {
  test.each(['chart-search', 'snapshot', 'polling'] as const)(
    '%s preserves the next draft and terminates without automatic resubmission', async (source) => {
      vi.stubGlobal('URL', class extends URL {
        static createObjectURL = vi.fn(() => 'blob:next-chart')
        static revokeObjectURL = vi.fn()
      })
      vi.stubGlobal('Image', class {
        onload: (() => void) | null = null
        set src(_value: string) { this.onload?.() }
      })
      const submittedUser = createImageMessage(99)
      apiMocks.fetchChatMessages.mockResolvedValue({
        messages: [submittedUser, createAssistantMessage(1, 100, 'RUNNING')],
        nextBeforeMessageId: null,
        threadId: 1,
      })
      const { result } = renderChartSearchFlow()
      await selectThread(result, threadOne)
      const nextFile = new File(['next chart'], 'next.png', { type: 'image/png' })
      await attachImage(result, nextFile)
      act(() => result.current.setSearchPrompt('다음 검색에 사용할 프롬프트'))
      const connection = connections[0]!
      const failedState = capacityFailureState()
      vi.useFakeTimers()

      if (source === 'polling') {
        apiMocks.fetchChartSearchRequest.mockResolvedValue(failedState)
        act(() => connection.options.onError?.(transportFailure()))
        await act(async () => vi.advanceTimersByTimeAsync(0))
      } else {
        act(() => connection.onChanged([failedState], { changedRequestIds: [100], source }))
        if (source === 'snapshot') act(() => connection.options.onSnapshot?.())
      }

      expect(result.current.isResponsePending).toBe(false)
      expect(result.current.messages.find(({ id }) => id === 100)?.contentJson).toEqual(
        failedState.assistantContentJson,
      )
      expect(result.current.messages.find(({ id }) => id === 99)).toEqual(submittedUser)
      expect(result.current.searchPrompt).toBe('다음 검색에 사용할 프롬프트')
      expect(result.current.selectedFile).toBe(nextFile)
      expect(apiMocks.createChatMessage).not.toHaveBeenCalled()
      expect(apiMocks.createChatThread).not.toHaveBeenCalled()

      const pollCount = apiMocks.fetchChartSearchRequest.mock.calls.length
      act(() => connection.options.onError?.(transportFailure()))
      await act(async () => vi.advanceTimersByTimeAsync(12000))
      expect(apiMocks.fetchChartSearchRequest).toHaveBeenCalledTimes(pollCount)
    },
  )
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

describe('chart image replacement', () => {
  test.each(['chart-search', 'snapshot', 'polling'] as const)(
    '%s stops the rejected request and removes only its image', async (source) => {
      const rejectedUser = createImageMessage(99)
      const otherUser = createImageMessage(199)
      apiMocks.fetchChatMessages.mockResolvedValue({
        messages: [rejectedUser, createAssistantMessage(1, 100, 'RUNNING'), otherUser],
        nextBeforeMessageId: null,
      })
      const { result } = renderChartSearchFlow()
      await selectThread(result, threadOne)
      expect(result.current.isResponsePending).toBe(true)
      const connection = connections[0]!
      const state = replacementState()
      vi.useFakeTimers()

      if (source === 'polling') {
        apiMocks.fetchChartSearchRequest.mockResolvedValue(state)
        act(() => connection.options.onError?.(transportFailure()))
        await act(async () => vi.advanceTimersByTimeAsync(0))
      } else {
        act(() => connection.onChanged([state], { changedRequestIds: [100], source }))
        act(() => connection.options.onError?.(transportFailure()))
      }

      expect(result.current.isResponsePending).toBe(false)
      expect(result.current.messages.find(({ id }) => id === 99)?.attachments).toEqual([])
      expect(result.current.messages.find(({ id }) => id === 199)).toEqual(otherUser)
      const pollCount = apiMocks.fetchChartSearchRequest.mock.calls.length
      await act(async () => vi.advanceTimersByTimeAsync(12000))
      expect(apiMocks.fetchChartSearchRequest).toHaveBeenCalledTimes(pollCount)
      expect(apiMocks.createChatMessage).not.toHaveBeenCalled()
      expect(apiMocks.createChatThread).not.toHaveBeenCalled()

      // An older polling result cannot resume this completed request.
      act(() => connection.onChanged([createSearchState(1, 100, 'RUNNING')], {
        changedRequestIds: [100], source: 'chart-search',
      }))
      expect(result.current.isResponsePending).toBe(false)
    },
  )

  test('a stale history reload cannot restore the rejected attachment', async () => {
    apiMocks.fetchChatMessages.mockResolvedValue({
      messages: [createImageMessage(99), createAssistantMessage(1, 100, 'RUNNING')],
      nextBeforeMessageId: null,
    })
    const { result } = renderChartSearchFlow()
    await selectThread(result, threadOne)
    act(() => connections[0]!.onChanged([replacementState()], {
      changedRequestIds: [100], source: 'chart-search',
    }))
    act(() => result.current.handleThreadSelect(threadOne))
    await waitFor(() => expect(result.current.messageListStatus).toBe('success'))
    expect(result.current.messages[0]?.attachments).toEqual([])
    expect(result.current.isResponsePending).toBe(false)
  })

  test('fresh history keeps replacement terminal without polling or retry', async () => {
    apiMocks.fetchChatMessages.mockResolvedValue({
      messages: [
        { ...createImageMessage(99), attachments: [] },
        { ...createAssistantMessage(1, 100, 'NEEDS_INPUT'), contentJson: replacementState().assistantContentJson },
      ],
      nextBeforeMessageId: null,
    })
    const { result } = renderChartSearchFlow()
    await selectThread(result, threadOne)
    expect(result.current.isResponsePending).toBe(false)
    expect(result.current.messages[0]?.attachments).toEqual([])
    vi.useFakeTimers()
    act(() => connections[0]!.options.onError?.(transportFailure()))
    await act(async () => vi.advanceTimersByTimeAsync(12000))
    expect(apiMocks.fetchChartSearchRequest).not.toHaveBeenCalled()
    expect(apiMocks.createChatMessage).not.toHaveBeenCalled()
  })

  test.each([
    ['NEEDS_INPUT', 'SEARCH_NEEDS_INPUT'],
    ['FAILED', 'IMAGE_ANALYSIS_FAILED'],
  ])('preserves the original image for %s / %s', async (status, errorCode) => {
    const user = createImageMessage(99)
    apiMocks.fetchChatMessages.mockResolvedValue({
      messages: [user, createAssistantMessage(1, 100, 'RUNNING')], nextBeforeMessageId: null,
    })
    const { result } = renderChartSearchFlow()
    await selectThread(result, threadOne)
    const state = replacementState()
    state.status = status
    state.assistantContentJson = { status, errorCode, requestId: 100 }
    act(() => connections[0]!.onChanged([state], { changedRequestIds: [100], source: 'chart-search' }))
    expect(result.current.messages[0]).toEqual(user)
    expect(result.current.isResponsePending).toBe(false)
  })

  test('clears the uploaded local preview and submits a new image through the same upload flow', async () => {
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = vi.fn((file: File) => `blob:${file.name}`)
      static revokeObjectURL = revokeObjectURL
    })
    vi.stubGlobal('Image', class {
      onload: (() => void) | null = null
      set src(_value: string) { this.onload?.() }
    })
    const { result } = renderChartSearchFlow()
    await selectThread(result, threadOne)
    apiMocks.createChatMessage.mockResolvedValue({})
    apiMocks.fetchChatMessages.mockResolvedValue({
      messages: [createImageMessage(99), createAssistantMessage(1, 100, 'RUNNING')],
      nextBeforeMessageId: null,
    })

    const first = new File(['invalid chart'], 'first.png', { type: 'image/png' })
    await attachImage(result, first)
    act(() => result.current.handleComposerSubmit())
    await waitFor(() => expect(result.current.sendStatus).toBe('success'))
    expect(result.current.previewUrl).toBeNull()
    expect(result.current.selectedFile).toBeNull()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:first.png')

    act(() => connections[0]!.onChanged([replacementState()], {
      changedRequestIds: [100], source: 'chart-search',
    }))
    expect(result.current.canSubmit).toBe(false)
    const second = new File(['chart'], 'second.png', { type: 'image/png' })
    await attachImage(result, second)
    expect(result.current.canSubmit).toBe(true)
    // A repeated old event must preserve the newly selected image.
    act(() => connections[0]!.onChanged([replacementState()], {
      changedRequestIds: [100], source: 'chart-search',
    }))
    expect(result.current.selectedFile).toBe(second)
    apiMocks.fetchChatMessages.mockResolvedValue({
      messages: [createImageMessage(199), createAssistantMessage(1, 200, 'PENDING')],
      nextBeforeMessageId: null,
    })
    act(() => result.current.handleComposerSubmit())
    await waitFor(() => expect(result.current.sendStatus).toBe('success'))
    expect(apiMocks.createChatMessage).toHaveBeenCalledTimes(2)
    expect(apiMocks.createChatMessage).toHaveBeenLastCalledWith(1, expect.objectContaining({ images: [second] }))
    expect(result.current.isResponsePending).toBe(true)
  })
})

describe('chart search clarification', () => {
  test.each(['chart-search', 'snapshot', 'polling'] as const)(
    '%s keeps the structured clarification payload and the submitted image', async (source) => {
      const submittedUser = createImageMessage(99)
      apiMocks.fetchChatMessages.mockResolvedValue({
        messages: [submittedUser, createAssistantMessage(1, 100, 'RUNNING')],
        nextBeforeMessageId: null,
      })
      const { result } = renderChartSearchFlow()
      await selectThread(result, threadOne)
      const connection = connections[0]!
      const state = clarificationState()
      vi.useFakeTimers()

      if (source === 'polling') {
        apiMocks.fetchChartSearchRequest.mockResolvedValue(state)
        act(() => connection.options.onError?.(transportFailure()))
        await act(async () => vi.advanceTimersByTimeAsync(0))
      } else {
        act(() => connection.onChanged([state], { changedRequestIds: [100], source }))
        if (source === 'snapshot') act(() => connection.options.onSnapshot?.())
      }

      expect(result.current.isResponsePending).toBe(false)
      expect(result.current.messages.find(({ id }) => id === 100)?.contentJson).toEqual(
        state.assistantContentJson,
      )
      expect(result.current.messages.find(({ id }) => id === 99)).toEqual(submittedUser)
    },
  )
})

function createImageMessage(id: number): ChatMessage {
  return {
    ...createAssistantMessage(1, id, ''), role: 'USER', contentJson: null,
    attachments: [{
      id: id + 1000, type: 'IMAGE', contentUrl: `/attachments/${id}`, originalFilename: `${id}.png`,
      storageProvider: 'LOCAL', storageKey: `${id}`, mimeType: 'image/png', fileSizeBytes: 10,
      width: 100, height: 100, sha256: null, metadataJson: null, createdAt: 1,
    }],
  }
}

function replacementState(): ChartSearchState {
  return {
    ...createSearchState(1, 100, 'NEEDS_INPUT'), userMessageId: 99,
    stage: 'ANALYZING_IMAGE', completedAt: 2,
    assistantContentJson: {
      requestId: 100, status: 'NEEDS_INPUT', stage: 'ANALYZING_IMAGE',
      errorCode: 'IMAGE_REPLACEMENT_REQUIRED', missingFields: ['image'], inputPattern: null, resultSet: null,
    },
  }
}

function clarificationState(): ChartSearchState {
  return {
    ...createSearchState(1, 100, 'NEEDS_INPUT'),
    userMessageId: 99,
    stage: 'COMPLETED',
    completedAt: 2,
    assistantContentJson: {
      requestId: 100,
      status: 'NEEDS_INPUT',
      errorCode: 'SEARCH_NEEDS_INPUT',
      warnings: [{ code: 'missing_chart_metadata' }],
      missingFields: ['symbol', 'interval'],
      inputPattern: {},
      resultSet: null,
    },
  }
}

function capacityFailureState(): ChartSearchState {
  return {
    ...createSearchState(1, 100, 'FAILED'),
    completedAt: 2,
    errorCode: 'SEARCH_CAPACITY_EXCEEDED',
    stage: 'FAILED',
    assistantContentJson: {
      errorCode: 'SEARCH_CAPACITY_EXCEEDED',
      message: 'executor diagnostics must stay private',
      requestId: 100,
      status: 'FAILED',
    },
  }
}

async function attachImage(result: ReturnType<typeof renderChartSearchFlow>['result'], file: File) {
  await act(async () => result.current.handleDrop({
    preventDefault: vi.fn(), dataTransfer: { files: [file] },
  } as unknown as DragEvent<HTMLElement>))
}

function renderChartSearchFlow({ isAdmin = false }: { isAdmin?: boolean } = {}) {
  return renderHook(() => useWorkspaceSearchFlow({
    isAdmin,
    isAuthenticated: true,
    onFileRejected: vi.fn(),
    onNavigateWorkspace: vi.fn(),
    onQuestionLimitExceeded: vi.fn(),
    onThreadLimitExceeded: vi.fn(),
    page: 'workspace',
  }))
}

function stubImageAttachment(previewUrl: string) {
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = vi.fn(() => previewUrl)
    static revokeObjectURL = vi.fn()
  })
  vi.stubGlobal('Image', class {
    onload: (() => void) | null = null
    set src(_value: string) { this.onload?.() }
  })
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

function transportFailure() {
  return {
    code: null,
    reason: 'transport-error' as const,
    retryAfterSeconds: 3,
  }
}
