import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  chartSearchStreamUrl,
  ChatApiError,
  createChatMessage,
  createChatThread,
  deleteChatThread,
  fetchChartSearchRequest,
  fetchChatMessages,
  fetchChatThreads,
  parseChartSearchEventData,
  type ChartSearchEvent,
  type ChatMessage,
  type ChatThread,
  type ChatThreadListResponse,
} from '../../lib/api/chat'
import { pushAnalyticsEvent } from '../../lib/analytics'
import type { Page } from '../../types'
import {
  fileSizeBucket,
  useChartAttachment,
  type UploadFileRejectionReason,
} from './useChartAttachment'

export type ChatFlowStatus = 'error' | 'idle' | 'loading' | 'success'

export type TimeframeMode = 'ANY_TIMEFRAME' | 'EXACT_TIMEFRAME' | 'SAME_TIME_UNIT'
export type SymbolMode = 'ANY_SYMBOL' | 'SAME_SYMBOL_ONLY'
export type AssetScope = 'ANY_ASSET_CLASS' | 'SAME_ASSET_CLASS'
export type InstrumentTypeScope = 'ANY' | 'SAME_INSTRUMENT_TYPE'
export type PatternScaleMode = 'FIXED' | 'MULTI_SCALE'
export type SearchProfile = 'fixed_window' | 'multi_scale'

export const authRequiredErrorCode = 'AUTH_REQUIRED'

export type SearchPreferences = {
  assetScope: AssetScope
  instrumentTypeScope: InstrumentTypeScope
  patternScaleMode: PatternScaleMode
  resultLimit: number
  symbolMode: SymbolMode
  timeframeMode: TimeframeMode
}

type UseChartSearchFlowOptions = {
  isAuthenticated: boolean
  onFileRejected: (reason: UploadFileRejectionReason) => void
  onQuestionLimitExceeded: () => void
  onThreadLimitExceeded: () => void
  page: Page
  onNavigateWorkspace: () => void
}

const chatMessagePageSize = 50
const maxQuestionsPerThread = 40
const maxThreadCount = 40

const defaultSearchPreferences: SearchPreferences = {
  assetScope: 'SAME_ASSET_CLASS',
  instrumentTypeScope: 'SAME_INSTRUMENT_TYPE',
  patternScaleMode: 'FIXED',
  resultLimit: 20,
  symbolMode: 'ANY_SYMBOL',
  timeframeMode: 'EXACT_TIMEFRAME',
}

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
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [deletingThreadIds, setDeletingThreadIds] = useState<number[]>([])
  const [selectedThreadId, setSelectedThreadId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [nextBeforeMessageId, setNextBeforeMessageId] = useState<number | null>(null)
  const [searchPrompt, setSearchPrompt] = useState('')
  const [searchPreferences, setSearchPreferences] = useState<SearchPreferences>(defaultSearchPreferences)
  const [isSearchStatusFallbackEnabled, setIsSearchStatusFallbackEnabled] = useState(false)
  const messagesRef = useRef<ChatMessage[]>([])
  const previousPageRef = useRef<Page>(page)
  const {
    clearFile,
    handleDrop,
    handleFileChange,
    isFileAttaching,
    previewUrl,
    selectedFile,
  } = useChartAttachment({ onFileRejected })

  const selectedThread = useMemo(() => {
    return threads.find((thread) => thread.id === selectedThreadId) ?? null
  }, [selectedThreadId, threads])

  const runningRequestIds = useMemo(
    () => getRunningRequestIds(messages),
    [messages],
  )
  const runningRequestIdKey = runningRequestIds.join(',')
  const isResponsePending = sendStatus === 'loading' || hasRunningAssistantMessage(messages)

  const canSubmit =
    Boolean(selectedFile) &&
    !isFileAttaching &&
    !isResponsePending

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
    setThreadListStatus('loading')

    try {
      const result = await fetchChatThreads()
      setThreads(preserveThread ? mergeThreads([preserveThread, ...result.threads]) : result.threads)
      setThreadListErrorMessage(null)
      setThreadListStatus('success')
    } catch (error) {
      setThreadListErrorMessage(formatSendError(error))
      setThreadListStatus('error')
    }
  }, [])

  const loadMessages = useCallback(async (threadId: number, showLoading = true) => {
    if (showLoading) {
      setMessageListStatus('loading')
    }

    try {
      const result = await fetchChatMessages(threadId, chatMessagePageSize)
      setMessages(result.messages)
      setNextBeforeMessageId(result.nextBeforeMessageId)
      setIsSearchStatusFallbackEnabled(hasRunningAssistantMessage(result.messages))
      setMessageListErrorMessage(null)
      setMessageListStatus('success')
    } catch (error) {
      setMessages([])
      setNextBeforeMessageId(null)
      setIsSearchStatusFallbackEnabled(false)
      setMessageListErrorMessage(formatSendError(error))
      setMessageListStatus('error')
    }
  }, [])

  const applyChartSearchEvent = useCallback((event: ChartSearchEvent) => {
    const hasMatchingMessage = messagesRef.current.some(
      (message) => message.id === event.assistantMessageId && message.role === 'ASSISTANT',
    )

    setMessages((items) => {
      const nextItems = items.map((message) => {
        if (message.id !== event.assistantMessageId || message.role !== 'ASSISTANT') {
          return message
        }

        return {
          ...message,
          contentJson: event.assistantContentJson,
        }
      })

      return hasMatchingMessage ? nextItems : items
    })

    if (!isRunningStatus(event.status)) {
      void loadThreads()
    }

    if (!hasMatchingMessage && event.threadId === selectedThreadId) {
      void loadMessages(event.threadId, false)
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
    if (page !== 'workspace' || !isAuthenticated || !selectedThreadId || messageListStatus === 'loading') {
      return
    }

    if (typeof EventSource === 'undefined') {
      const timeoutId = window.setTimeout(() => {
        setIsSearchStatusFallbackEnabled(true)
      }, 0)

      return () => window.clearTimeout(timeoutId)
    }

    const eventSource = new EventSource(chartSearchStreamUrl(selectedThreadId), {
      withCredentials: true,
    })

    eventSource.onerror = () => {
      setIsSearchStatusFallbackEnabled(true)
    }

    eventSource.addEventListener('chart-search', (event) => {
      try {
        applyChartSearchEvent(parseChartSearchEventData(event.data))
      } catch {
        setIsSearchStatusFallbackEnabled(true)
      }
    })

    return () => eventSource.close()
  }, [applyChartSearchEvent, isAuthenticated, messageListStatus, page, selectedThreadId])

  useEffect(() => {
    if (!selectedThreadId || !isSearchStatusFallbackEnabled || !runningRequestIdKey) {
      return
    }

    let isMounted = true
    const requestIds = runningRequestIdKey
      .split(',')
      .map((requestId) => Number(requestId))
      .filter((requestId) => Number.isFinite(requestId))

    async function refreshRunningRequests() {
      const results = await Promise.allSettled(
        requestIds.map((requestId) => fetchChartSearchRequest(requestId)),
      )

      if (!isMounted) {
        return
      }

      for (const result of results) {
        if (result.status === 'fulfilled') {
          applyChartSearchEvent(result.value)
        }
      }
    }

    void refreshRunningRequests()
    const intervalId = window.setInterval(refreshRunningRequests, 3000)

    return () => {
      isMounted = false
      window.clearInterval(intervalId)
    }
  }, [
    applyChartSearchEvent,
    isSearchStatusFallbackEnabled,
    runningRequestIdKey,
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
    const {
      assetScope,
      instrumentTypeScope,
      patternScaleMode,
      resultLimit,
      symbolMode,
      timeframeMode,
    } = searchPreferences
    const contentJson = {
      resultLimit,
      resultOffset: 0,
      searchPreferences: {
        assetScope,
        instrumentTypeScope,
        searchProfile: getSearchProfile(patternScaleMode),
        symbolMode,
        timeframeMode,
      },
    }

    setSendStatus('loading')
    setSendErrorMessage(null)

    let threadListSnapshot: ChatThreadListResponse | null

    if (!selectedThreadId) {
      try {
        threadListSnapshot = await fetchChatThreads(maxThreadCount)
        setThreads(threadListSnapshot.threads)
        setThreadListErrorMessage(null)
        setThreadListStatus('success')
      } catch {
        threadListSnapshot = null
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
        setSelectedThreadId(null)
        setMessages([])
        setNextBeforeMessageId(null)
        setMessageListErrorMessage(null)
        setMessageListStatus('idle')
        setIsSearchStatusFallbackEnabled(false)
      }

      await loadThreads()
    } catch (error) {
      setThreadListErrorMessage(formatSendError(error))
      setThreadListStatus('error')
    } finally {
      setDeletingThreadIds((items) => items.filter((id) => id !== thread.id))
    }
  }

  function handleNewAnalysis() {
    setSelectedThreadId(null)
    setMessages([])
    setNextBeforeMessageId(null)
    setMessageListErrorMessage(null)
    setMessageListStatus('idle')
    setIsSearchStatusFallbackEnabled(false)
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
    handleNewAnalysis,
    handleSearch,
    handleThreadSelect,
    handleThreadDelete,
    isFileAttaching,
    isResponsePending,
    messageListStatus,
    messageListErrorMessage,
    messages,
    nextBeforeMessageId,
    previewUrl,
    searchPreferences,
    searchPrompt,
    selectedFile,
    selectedThread,
    selectedThreadId,
    sendStatus,
    sendErrorMessage,
    setSearchPreferences,
    setSearchPrompt,
    threadListStatus,
    threadListErrorMessage,
    threads,
  }
}

function formatSendError(error: unknown) {
  if (isAuthRequiredError(error)) {
    return authRequiredErrorCode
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

function getSearchProfile(patternScaleMode: PatternScaleMode): SearchProfile {
  return patternScaleMode === 'MULTI_SCALE' ? 'multi_scale' : 'fixed_window'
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

function hasRunningAssistantMessage(messages: ChatMessage[]) {
  return messages.some((message) => {
    if (message.role !== 'ASSISTANT') {
      return false
    }

    return isRunningStatus(message.contentJson?.status)
  })
}

function getRunningRequestIds(messages: ChatMessage[]) {
  return messages.flatMap((message) => {
    const contentJson = message.contentJson

    if (message.role !== 'ASSISTANT' || !isRunningStatus(contentJson?.status)) {
      return []
    }

    const requestId = contentJson?.requestId
    return typeof requestId === 'number' && Number.isFinite(requestId)
      ? [requestId]
      : []
  })
}

function isRunningStatus(status: unknown) {
  return typeof status === 'string' && status.toUpperCase() === 'RUNNING'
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
