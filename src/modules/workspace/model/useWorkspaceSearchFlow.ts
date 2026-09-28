import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChatApiError, createChatMessage, createChatThread, type ChatMessage, type ChatThread } from '../api/chat'
import type { ChartSearchState } from '../../search/api'
import type { ChartSearchUpdate } from '../../search/model'
import { pushAnalyticsEvent } from '../../../shared/lib/analytics'
import type { Page } from '../../../shared/types'
import { useWorkspaceMessages } from './useWorkspaceMessages'
import { useWorkspaceThreads } from './useWorkspaceThreads'
import {
  formatWorkspaceRequestError,
  getSearchRateLimitRetryAfterSeconds,
  searchRateLimitErrorCode,
} from './workspaceRequestError'
import type { WorkspaceFlowStatus } from './workspaceFlowTypes'
import type { WorkspaceTimelineViews } from './workspaceTimelineView'
import {
  fileSizeBucket,
  useChartAttachment,
  useChartSearchRealtime,
  useSearchEngineVersions,
  type UploadFileRejectionReason,
} from '../../search/hooks'
import {
  createSearchContentJson,
  defaultSearchPreferences,
  type SearchPreferences,
} from '../../search/model'
import {
  isInProgressChartSearchStatus,
  mergeChartSearchStatesIntoMessages,
  reconcileChartSearchStates,
  reconcileLoadedMessages,
  shouldReloadMessagesForTransitions,
  shouldReloadThreadsForTransitions,
} from './chartSearchMessageState'
type UseWorkspaceSearchFlowOptions = {
  isAdmin: boolean
  isAuthenticated: boolean
  onFileRejected: (reason: UploadFileRejectionReason) => void
  onQuestionLimitExceeded: () => void
  onThreadLimitExceeded: () => void
  page: Page
  onNavigateWorkspace: () => void
}

const maxQuestionsPerThread = 40

export function useWorkspaceSearchFlow({
  isAdmin,
  isAuthenticated,
  onFileRejected,
  onQuestionLimitExceeded,
  onThreadLimitExceeded,
  page,
  onNavigateWorkspace,
}: UseWorkspaceSearchFlowOptions) {
  const [sendStatus, setSendStatus] = useState<WorkspaceFlowStatus>('idle')
  const [sendErrorMessage, setSendErrorMessage] = useState<string | null>(null)
  const [searchRateLimitRetryAt, setSearchRateLimitRetryAt] = useState<number | null>(null)
  const [retryClock, setRetryClock] = useState(() => Date.now())
  const [searchPrompt, setSearchPrompt] = useState('')
  const [searchPreferences, setSearchPreferences] = useState<SearchPreferences>(defaultSearchPreferences)
  const [timelineViews] = useState<WorkspaceTimelineViews>(() => new Map())
  useEffect(() => {
    if (!isAuthenticated) {
      timelineViews.clear()
      const timeoutId = window.setTimeout(() => {
        setSearchRateLimitRetryAt(null)
        setSendErrorMessage((message) => message === searchRateLimitErrorCode ? null : message)
      }, 0)
      return () => window.clearTimeout(timeoutId)
    }
  }, [isAuthenticated, timelineViews])
  const messagesRef = useRef<ChatMessage[]>([])
  const searchStatesRef = useRef(new Map<number, ChartSearchState>())
  const previousPageRef = useRef<Page>(page)
  const {
    clearMessages,
    loadMessages: loadWorkspaceMessages,
    messageListErrorMessage,
    messageListStatus,
    messageListThreadId,
    messages,
    nextBeforeMessageId,
    replaceMessages,
  } = useWorkspaceMessages()
  const {
    clearThreadSelection,
    deleteThread,
    deletingThreadIds,
    isThreadLimitReached,
    loadThreads,
    renameThread,
    selectThread,
    selectedThread,
    selectedThreadId,
    threadListErrorMessage,
    threadListStatus,
    threads,
    upsertThread,
  } = useWorkspaceThreads()
  const {
    clearFile,
    handleDrop,
    handleFileChange,
    handlePaste,
    isFileAttaching,
    previewUrl,
    selectedFile,
  } = useChartAttachment({ onFileRejected })
  const {
    catalog: searchEngineVersionCatalog,
    reload: reloadSearchEngineVersions,
    resetToDefault: resetSearchEngineVersion,
    selectedVersion: searchEngineVersion,
    selectVersion: setSearchEngineVersion,
    status: searchEngineVersionStatus,
  } = useSearchEngineVersions({ enabled: isAuthenticated && isAdmin })

  const inProgressRequestIds = useMemo(
    () => getInProgressRequestIds(messages),
    [messages],
  )
  const isResponsePending = sendStatus === 'loading' || hasInProgressAssistantMessage(messages)

  const searchRateLimitRemainingSeconds = searchRateLimitRetryAt === null
    ? null
    : Math.max(0, Math.ceil((searchRateLimitRetryAt - retryClock) / 1000))
  const isSearchRateLimited = searchRateLimitRemainingSeconds !== null
    && searchRateLimitRemainingSeconds > 0
  const canSubmit =
    Boolean(selectedFile) &&
    !isFileAttaching &&
    !isResponsePending &&
    !isSearchRateLimited &&
    (!isAdmin || (searchEngineVersionStatus === 'success' && searchEngineVersion !== null))

  useEffect(() => {
    if (searchRateLimitRetryAt === null) return

    const updateClock = () => {
      const now = Date.now()
      setRetryClock(now)
      if (now < searchRateLimitRetryAt) return

      setSearchRateLimitRetryAt(null)
      setSendErrorMessage((message) => message === searchRateLimitErrorCode ? null : message)
      setSendStatus((status) => status === 'error' ? 'idle' : status)
    }

    updateClock()
    const intervalId = window.setInterval(updateClock, 1000)
    return () => window.clearInterval(intervalId)
  }, [searchRateLimitRetryAt])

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

  const loadMessages = useCallback((threadId: number, showLoading = true) => {
    const searchStatesAtStart = new Map(searchStatesRef.current)

    return loadWorkspaceMessages(threadId, showLoading, (loadedMessages) => {
      const nextMessages = reconcileLoadedMessages(
        loadedMessages,
        searchStatesAtStart,
        searchStatesRef.current,
      )
      messagesRef.current = nextMessages
      return nextMessages
    })
  }, [loadWorkspaceMessages])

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
    replaceMessages(nextMessages)

    if (shouldReloadThreads) {
      void loadThreads()
    }

    if (shouldReloadMessages && selectedThreadId) {
      void loadMessages(selectedThreadId, false)
    }
  }, [loadMessages, loadThreads, replaceMessages, selectedThreadId])

  const clearSearchStatesBeforeConnect = useCallback(() => {
    searchStatesRef.current.clear()
  }, [])
  const {
    resetRealtime,
    resumeRealtimeAfterLogoutFailure,
    streamFallbackReason,
    suspendRealtimeForLogout,
  } = useChartSearchRealtime({
    applyStates: applyChartSearchStates,
    inProgressRequestIds,
    isAuthenticated,
    messageListThreadId,
    onBeforeConnect: clearSearchStatesBeforeConnect,
    enabled: page === 'workspace',
    selectedThreadId,
  })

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
    const contentJson = createSearchContentJson(
      searchPreferences,
      isAdmin ? searchEngineVersion ?? undefined : undefined,
    )

    setSendStatus('loading')
    setSendErrorMessage(null)

    if (!selectedThreadId) {
      if (await isThreadLimitReached()) {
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
        resetRealtime()
        selectThread(thread)
        upsertThread(thread)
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
      const retryAfterSeconds = getSearchRateLimitRetryAfterSeconds(error)
      if (retryAfterSeconds !== null) {
        setRetryClock(Date.now())
        setSearchRateLimitRetryAt(Date.now() + retryAfterSeconds * 1000)
        setSendErrorMessage(searchRateLimitErrorCode)
        setSendStatus('error')
        pushAnalyticsEvent('chart_search_failure', {
          reason: 'account_rate_limit_exceeded',
        })
        return
      }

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
      setSendErrorMessage(formatWorkspaceRequestError(error))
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
      resetRealtime()
    }
    selectThread(thread)
    void loadMessages(thread.id)
  }

  async function handleThreadDelete(thread: ChatThread) {
    const result = await deleteThread(thread)
    if (result.deleted) timelineViews.delete(thread.id)
    if (result.deleted && result.wasSelected) {
      searchStatesRef.current.clear()
      resetRealtime()
      messagesRef.current = []
      clearMessages()
    }
  }

  const handleThreadRename = renameThread

  function handleNewAnalysis() {
    searchStatesRef.current.clear()
    resetRealtime()
    clearThreadSelection()
    messagesRef.current = []
    clearMessages()
    setSearchPreferences(defaultSearchPreferences)
    resetSearchEngineVersion()
  }

  return {
    canSearch: canSubmit,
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
    searchEngineVersion,
    searchEngineVersionCatalog,
    searchEngineVersionStatus,
    searchPrompt,
    searchRateLimitRemainingSeconds,
    selectedFile,
    selectedThread,
    selectedThreadId,
    sendStatus,
    sendErrorMessage,
    streamFallbackReason,
    setSearchPreferences,
    setSearchEngineVersion,
    reloadSearchEngineVersions,
    setSearchPrompt,
    suspendRealtimeForLogout,
    threadListStatus,
    threadListErrorMessage,
    threads,
    timelineViews,
  }
}

function getThreadQuestionCount(thread: ChatThread | null, messages: ChatMessage[]) {
  const userMessageCount = messages.filter((message) => message.role === 'USER').length
  const estimatedQuestionCount = thread ? Math.ceil(thread.messageCount / 2) : 0

  return Math.max(userMessageCount, estimatedQuestionCount)
}

function isThreadLimitError(error: unknown) {
  return error instanceof ChatApiError && error.code === 'CHAT_THREAD_LIMIT_EXCEEDED'
}

function isQuestionLimitError(error: unknown) {
  return error instanceof ChatApiError && error.code === 'CHAT_THREAD_PROCESS_LIMIT_EXCEEDED'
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
