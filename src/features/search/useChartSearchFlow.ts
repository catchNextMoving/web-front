import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ChatApiError,
  createChatMessage,
  createChatThread,
  deleteChatThread,
  fetchChartSearchRequest,
  fetchChatMessages,
  fetchChatThreads,
  updateChatThreadTitle,
  type ChatMessage,
  type ChatThread,
  type ChatThreadListResponse,
} from '../../lib/api/chat'
import {
  connectChartSearchSse,
  type ChartSearchState,
} from '../../lib/api/chartSearchStream'
import { pushAnalyticsEvent } from '../../lib/analytics'
import { SessionApiError } from '../../lib/api/client'
import type { Page } from '../../types'
import {
  fileSizeBucket,
  useChartAttachment,
  type UploadFileRejectionReason,
} from './useChartAttachment'
import {
  createSearchContentJson,
  defaultSearchPreferences,
  type SearchPreferences,
} from './searchPreferences'
import {
  isInProgressChartSearchStatus,
  mergeChartSearchStatesIntoMessages,
  reconcileChartSearchStates,
  reconcileLoadedMessages,
  shouldReloadMessagesForTransitions,
  shouldReloadThreadsForTransitions,
  type ChartSearchUpdateSource,
} from './chartSearchRealtimeState'

export type {
  AssetScope,
  InstrumentTypeScope,
  ProductFormScope,
  SearchPreferences,
  SymbolMode,
  TimeframeMode,
} from './searchPreferences'

export type ChatFlowStatus = 'error' | 'idle' | 'loading' | 'success'
type ChartSearchStreamStatus = 'connecting' | 'degraded' | 'healthy' | 'unavailable'

export const authRequiredErrorCode = 'AUTH_REQUIRED'
export const csrfUnavailableErrorCode = 'CSRF_UNAVAILABLE'

type UseChartSearchFlowOptions = {
  isAuthenticated: boolean
  onFileRejected: (reason: UploadFileRejectionReason) => void
  onQuestionLimitExceeded: () => void
  onThreadLimitExceeded: () => void
  page: Page
  onNavigateWorkspace: () => void
}

type ChartSearchUpdate = {
  changedRequestIds: number[]
  source: ChartSearchUpdateSource
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''
const chatMessagePageSize = 50
const chartSearchStreamRecoveryTimeoutMs = 10_000
const maxQuestionsPerThread = 40
const maxThreadCount = 40

export function useChartSearchFlow({
  isAuthenticated,
  onFileRejected,
  onQuestionLimitExceeded,
  onThreadLimitExceeded,
  page,
  onNavigateWorkspace,
}: UseChartSearchFlowOptions) {
  const [sendStatus, setSendStatus] = useState<ChatFlowStatus>('idle')
  const [sendErrorMessage, setSendErrorMessage] = useState<string | null>(null)
  const [threadListErrorMessage, setThreadListErrorMessage] = useState<string | null>(null)
  const [messageListErrorMessage, setMessageListErrorMessage] = useState<string | null>(null)
  const [threadListStatus, setThreadListStatus] = useState<ChatFlowStatus>('idle')
  const [messageListStatus, setMessageListStatus] = useState<ChatFlowStatus>('idle')
  const [messageListThreadId, setMessageListThreadId] = useState<number | null>(null)
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [deletingThreadIds, setDeletingThreadIds] = useState<number[]>([])
  const [selectedThreadId, setSelectedThreadId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [nextBeforeMessageId, setNextBeforeMessageId] = useState<number | null>(null)
  const [searchPrompt, setSearchPrompt] = useState('')
  const [searchPreferences, setSearchPreferences] = useState<SearchPreferences>(defaultSearchPreferences)
  const [chartSearchStreamStatus, setChartSearchStreamStatus] = useState<ChartSearchStreamStatus>('connecting')
  const [realtimeLifecycleVersion, setRealtimeLifecycleVersion] = useState(0)
  const messageLoadSequenceRef = useRef(0)
  const messagesRef = useRef<ChatMessage[]>([])
  const realtimeDisconnectRef = useRef<(() => void) | null>(null)
  const realtimePollingStopRef = useRef<(() => void) | null>(null)
  const searchStatesRef = useRef(new Map<number, ChartSearchState>())
  const threadLoadSequenceRef = useRef(0)
  const previousPageRef = useRef<Page>(page)
  const {
    clearFile,
    handleDrop,
    handleFileChange,
    handlePaste,
    isFileAttaching,
    previewUrl,
    selectedFile,
  } = useChartAttachment({ onFileRejected })

  const selectedThread = useMemo(() => {
    return threads.find((thread) => thread.id === selectedThreadId) ?? null
  }, [selectedThreadId, threads])

  const inProgressRequestIds = useMemo(
    () => getInProgressRequestIds(messages),
    [messages],
  )
  const inProgressRequestIdKey = inProgressRequestIds.join(',')
  const isSearchStatusFallbackEnabled = (
    chartSearchStreamStatus === 'degraded'
    || chartSearchStreamStatus === 'unavailable'
  )
  const isResponsePending = sendStatus === 'loading' || hasInProgressAssistantMessage(messages)

  const canSubmit =
    Boolean(selectedFile) &&
    !isFileAttaching &&
    !isResponsePending

  const suspendRealtimeForLogout = useCallback(() => {
    realtimeDisconnectRef.current?.()
    realtimePollingStopRef.current?.()
  }, [])

  const resumeRealtimeAfterLogoutFailure = useCallback(() => {
    setRealtimeLifecycleVersion((version) => version + 1)
  }, [])

  useEffect(() => {
    const previousPage = previousPageRef.current

    if (previousPage === 'workspace' && page !== 'workspace') {
      setSearchPrompt('')
      setSendErrorMessage(null)
      setSendStatus('idle')
      clearFile()
    }

    previousPageRef.current = page
  }, [clearFile, page])

  const loadThreads = useCallback(async (preserveThread?: ChatThread) => {
    const loadSequence = ++threadLoadSequenceRef.current
    setThreadListStatus('loading')

    try {
      const result = await fetchChatThreads()
      if (loadSequence !== threadLoadSequenceRef.current) {
        return
      }

      setThreads(preserveThread ? mergeThreads([preserveThread, ...result.threads]) : result.threads)
      setThreadListErrorMessage(null)
      setThreadListStatus('success')
    } catch (error) {
      if (loadSequence !== threadLoadSequenceRef.current) {
        return
      }

      setThreadListErrorMessage(formatSendError(error))
      setThreadListStatus('error')
    }
  }, [])

  const loadMessages = useCallback(async (threadId: number, showLoading = true) => {
    const loadSequence = ++messageLoadSequenceRef.current
    const searchStatesAtStart = new Map(searchStatesRef.current)

    if (showLoading) {
      setMessageListStatus('loading')
    }

    try {
      const result = await fetchChatMessages(threadId, chatMessagePageSize)
      if (loadSequence !== messageLoadSequenceRef.current) {
        return
      }

      const nextMessages = reconcileLoadedMessages(
        result.messages,
        searchStatesAtStart,
        searchStatesRef.current,
      )
      messagesRef.current = nextMessages
      setMessages(nextMessages)
      setMessageListThreadId(threadId)
      setNextBeforeMessageId(result.nextBeforeMessageId)
      setMessageListErrorMessage(null)
      setMessageListStatus('success')
    } catch (error) {
      if (loadSequence !== messageLoadSequenceRef.current) {
        return
      }

      messagesRef.current = []
      setMessages([])
      setMessageListThreadId(threadId)
      setNextBeforeMessageId(null)
      setMessageListErrorMessage(formatSendError(error))
      setMessageListStatus('error')
    }
  }, [])

  const applyChartSearchStates = useCallback((
    states: ChartSearchState[],
    update: ChartSearchUpdate,
  ) => {
    const relevantStates = states.filter((state) => state.threadId === selectedThreadId)
    const { nextStates, transitions } = reconcileChartSearchStates(
      searchStatesRef.current,
      relevantStates,
      update.changedRequestIds,
      update.source,
    )

    if (transitions.length === 0) {
      return
    }

    const shouldReloadMessages = shouldReloadMessagesForTransitions(
      transitions,
      messagesRef.current,
      update.source,
    )
    const shouldReloadThreads = shouldReloadThreadsForTransitions(
      transitions,
      messagesRef.current,
      update.source,
    )

    searchStatesRef.current = nextStates
    const nextMessages = mergeChartSearchStatesIntoMessages(
      messagesRef.current,
      nextStates.values(),
    )
    messagesRef.current = nextMessages
    setMessages(nextMessages)

    if (shouldReloadThreads) {
      void loadThreads()
    }

    if (shouldReloadMessages && selectedThreadId) {
      void loadMessages(selectedThreadId, false)
    }
  }, [loadMessages, loadThreads, selectedThreadId])

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    if (page === 'workspace' && isAuthenticated && threadListStatus === 'idle') {
      const timeoutId = window.setTimeout(() => {
        void loadThreads()
      }, 0)

      return () => window.clearTimeout(timeoutId)
    }
  }, [isAuthenticated, loadThreads, page, threadListStatus])

  useEffect(() => {
    if (
      page !== 'workspace'
      || !isAuthenticated
      || !selectedThreadId
      || messageListThreadId !== selectedThreadId
    ) {
      return
    }

    if (typeof EventSource === 'undefined') {
      const timeoutId = window.setTimeout(() => {
        setChartSearchStreamStatus('unavailable')
      }, 0)

      return () => window.clearTimeout(timeoutId)
    }

    searchStatesRef.current.clear()
    const connectingTimeoutId = window.setTimeout(() => {
      setChartSearchStreamStatus('connecting')
    }, 0)
    const recoveryTimeoutId = window.setTimeout(() => {
      setChartSearchStreamStatus('degraded')
    }, chartSearchStreamRecoveryTimeoutMs)
    const disconnectSource = connectChartSearchSse(
      apiBaseUrl,
      selectedThreadId,
      applyChartSearchStates,
      {
        onError: () => {
          window.clearTimeout(connectingTimeoutId)
          window.clearTimeout(recoveryTimeoutId)
          setChartSearchStreamStatus('degraded')
        },
        onSnapshot: () => {
          window.clearTimeout(connectingTimeoutId)
          window.clearTimeout(recoveryTimeoutId)
          setChartSearchStreamStatus('healthy')
        },
      },
    )
    let isDisconnected = false
    const disconnectRealtime = () => {
      if (isDisconnected) {
        return
      }

      isDisconnected = true
      window.clearTimeout(connectingTimeoutId)
      window.clearTimeout(recoveryTimeoutId)
      disconnectSource()
      if (realtimeDisconnectRef.current === disconnectRealtime) {
        realtimeDisconnectRef.current = null
      }
    }
    realtimeDisconnectRef.current = disconnectRealtime

    return disconnectRealtime
  }, [
    applyChartSearchStates,
    isAuthenticated,
    messageListThreadId,
    page,
    realtimeLifecycleVersion,
    selectedThreadId,
  ])

  useEffect(() => {
    if (
      page !== 'workspace'
      || !isAuthenticated
      || !selectedThreadId
      || !isSearchStatusFallbackEnabled
      || !inProgressRequestIdKey
    ) {
      return
    }

    let isStopped = false
    const requestIds = inProgressRequestIdKey
      .split(',')
      .map((requestId) => Number(requestId))
      .filter((requestId) => Number.isFinite(requestId))

    async function refreshInProgressRequests() {
      const results = await Promise.allSettled(
        requestIds.map((requestId) => fetchChartSearchRequest(requestId)),
      )

      if (isStopped) {
        return
      }

      for (const result of results) {
        if (result.status === 'fulfilled') {
          applyChartSearchStates([result.value], {
            changedRequestIds: [result.value.requestId],
            source: 'polling',
          })
        }
      }
    }

    void refreshInProgressRequests()
    const intervalId = window.setInterval(refreshInProgressRequests, 3000)

    const stopPolling = () => {
      if (isStopped) {
        return
      }

      isStopped = true
      window.clearInterval(intervalId)
      if (realtimePollingStopRef.current === stopPolling) {
        realtimePollingStopRef.current = null
      }
    }
    realtimePollingStopRef.current = stopPolling

    return stopPolling
  }, [
    applyChartSearchStates,
    isAuthenticated,
    isSearchStatusFallbackEnabled,
    page,
    inProgressRequestIdKey,
    realtimeLifecycleVersion,
    selectedThreadId,
  ])

  async function submitMessage() {
    if (!canSubmit) {
      return
    }

    if (selectedThreadId && getThreadQuestionCount(selectedThread, messages) >= maxQuestionsPerThread) {
      onQuestionLimitExceeded()
      return
    }

    const content = searchPrompt.trim()
    const images = selectedFile ? [selectedFile] : []
    const contentJson = createSearchContentJson(searchPreferences)

    setSendStatus('loading')
    setSendErrorMessage(null)

    let threadListSnapshot: ChatThreadListResponse | null

    if (!selectedThreadId) {
      const loadSequence = ++threadLoadSequenceRef.current
      try {
        threadListSnapshot = await fetchChatThreads(maxThreadCount)
        if (loadSequence === threadLoadSequenceRef.current) {
          setThreads(threadListSnapshot.threads)
          setThreadListErrorMessage(null)
          setThreadListStatus('success')
        }
      } catch (error) {
        threadListSnapshot = null
        if (loadSequence === threadLoadSequenceRef.current) {
          setThreadListErrorMessage(formatSendError(error))
          setThreadListStatus('error')
        }
      }

      if (isThreadLimitReached(threadListSnapshot, threads)) {
        onThreadLimitExceeded()
        setSendStatus('idle')
        return
      }
    }

    pushAnalyticsEvent('chart_search_start', {
      file_size_bucket: selectedFile ? fileSizeBucket(selectedFile.size) : 'none',
      file_type: selectedFile?.type || 'none',
      has_prompt: content.length > 0,
    })

    try {
      if (selectedThreadId) {
        await createChatMessage(selectedThreadId, { content, contentJson, images })
        await loadMessages(selectedThreadId)
        await loadThreads()
      } else {
        const thread = await createChatThread({
          content,
          contentJson,
          images,
          title: content || selectedFile?.name,
        })
        setChartSearchStreamStatus('connecting')
        setSelectedThreadId(thread.id)
        setThreads((items) => [thread, ...items.filter((item) => item.id !== thread.id)])
        await loadMessages(thread.id)
        await loadThreads(thread)
      }

      pushAnalyticsEvent('chart_search_success', {
        result_count: 1,
        top_similarity: null,
      })
      setSearchPrompt('')
      clearFile()
      setSendStatus('success')
    } catch (error) {
      if (isThreadLimitError(error)) {
        onThreadLimitExceeded()
        setSendStatus('idle')
        return
      }

      if (isQuestionLimitError(error)) {
        onQuestionLimitExceeded()
        setSendStatus('idle')
        return
      }

      pushAnalyticsEvent('chart_search_failure', {
        reason: 'request_failed',
      })
      setSendErrorMessage(formatSendError(error))
      setSendStatus('error')
    }
  }

  function handleSearch() {
    onNavigateWorkspace()
    void submitMessage()
  }

  function handleComposerSubmit() {
    void submitMessage()
  }

  function handleThreadSelect(thread: ChatThread) {
    if (thread.id !== selectedThreadId) {
      setChartSearchStreamStatus('connecting')
    }
    setSelectedThreadId(thread.id)
    void loadMessages(thread.id)
  }

  async function handleThreadDelete(thread: ChatThread) {
    if (deletingThreadIds.includes(thread.id)) {
      return
    }

    setDeletingThreadIds((items) => [...items, thread.id])

    try {
      await deleteChatThread(thread.id)
      setThreads((items) => items.filter((item) => item.id !== thread.id))

      if (selectedThreadId === thread.id) {
        messageLoadSequenceRef.current += 1
        searchStatesRef.current.clear()
        setChartSearchStreamStatus('connecting')
        setMessageListThreadId(null)
        setSelectedThreadId(null)
        messagesRef.current = []
        setMessages([])
        setNextBeforeMessageId(null)
        setMessageListErrorMessage(null)
        setMessageListStatus('idle')
      }

      await loadThreads()
    } catch (error) {
      setThreadListErrorMessage(formatSendError(error))
      setThreadListStatus('error')
    } finally {
      setDeletingThreadIds((items) => items.filter((id) => id !== thread.id))
    }
  }

  async function handleThreadRename(thread: ChatThread, title: string) {
    const updatedThread = await updateChatThreadTitle(thread.id, title)
    setThreads((items) => items.map((item) => (
      item.id === updatedThread.id ? updatedThread : item
    )))
  }

  function handleNewAnalysis() {
    messageLoadSequenceRef.current += 1
    searchStatesRef.current.clear()
    setChartSearchStreamStatus('connecting')
    setMessageListThreadId(null)
    setSelectedThreadId(null)
    messagesRef.current = []
    setMessages([])
    setNextBeforeMessageId(null)
    setMessageListErrorMessage(null)
    setMessageListStatus('idle')
    setSearchPreferences(defaultSearchPreferences)
  }

  return {
    canSearch: Boolean(selectedFile) && !isFileAttaching && !isResponsePending,
    canSubmit,
    clearFile,
    deletingThreadIds,
    handleComposerSubmit,
    handleDrop,
    handleFileChange,
    handlePaste,
    handleNewAnalysis,
    handleSearch,
    handleThreadSelect,
    handleThreadDelete,
    handleThreadRename,
    isFileAttaching,
    isResponsePending,
    messageListStatus,
    messageListErrorMessage,
    messages,
    nextBeforeMessageId,
    previewUrl,
    resumeRealtimeAfterLogoutFailure,
    searchPreferences,
    searchPrompt,
    selectedFile,
    selectedThread,
    selectedThreadId,
    sendStatus,
    sendErrorMessage,
    setSearchPreferences,
    setSearchPrompt,
    suspendRealtimeForLogout,
    threadListStatus,
    threadListErrorMessage,
    threads,
  }
}

function formatSendError(error: unknown) {
  if (isAuthRequiredError(error)) {
    return authRequiredErrorCode
  }

  if (error instanceof SessionApiError) {
    return csrfUnavailableErrorCode
  }

  if (error instanceof ChatApiError) {
    const code = error.code ? ` / ${error.code}` : ''
    return `${error.status}${code}: ${error.message}`
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return null
}

function getThreadQuestionCount(thread: ChatThread | null, messages: ChatMessage[]) {
  const userMessageCount = messages.filter((message) => message.role === 'USER').length
  const estimatedQuestionCount = thread ? Math.ceil(thread.messageCount / 2) : 0

  return Math.max(userMessageCount, estimatedQuestionCount)
}

function isThreadLimitReached(
  snapshot: ChatThreadListResponse | null,
  currentThreads: ChatThread[],
) {
  if (!snapshot) {
    return currentThreads.length >= maxThreadCount
  }

  return (
    snapshot.threads.length >= maxThreadCount ||
    snapshot.nextBeforeLastMessageAt !== null ||
    snapshot.nextBeforeThreadId !== null
  )
}

function isThreadLimitError(error: unknown) {
  return error instanceof ChatApiError && error.code === 'CHAT_THREAD_LIMIT_EXCEEDED'
}

function isQuestionLimitError(error: unknown) {
  return error instanceof ChatApiError && error.code === 'CHAT_THREAD_PROCESS_LIMIT_EXCEEDED'
}

function isAuthRequiredError(error: unknown) {
  return error instanceof ChatApiError && error.status === 401
}

function hasInProgressAssistantMessage(messages: ChatMessage[]) {
  return messages.some((message) => {
    if (message.role !== 'ASSISTANT') {
      return false
    }

    return isInProgressChartSearchStatus(message.contentJson?.status)
  })
}

function getInProgressRequestIds(messages: ChatMessage[]) {
  return messages.flatMap((message) => {
    const contentJson = message.contentJson

    if (
      message.role !== 'ASSISTANT'
      || !isInProgressChartSearchStatus(contentJson?.status)
    ) {
      return []
    }

    const requestId = contentJson?.requestId
    return typeof requestId === 'number' && Number.isFinite(requestId)
      ? [requestId]
      : []
  })
}

function mergeThreads(threads: ChatThread[]) {
  const seen = new Set<number>()
  return threads.filter((thread) => {
    if (seen.has(thread.id)) {
      return false
    }

    seen.add(thread.id)
    return true
  })
}
