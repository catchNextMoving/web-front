import { useCallback, useMemo, useRef, useState } from 'react'
import {
  deleteChatThread,
  fetchChatThreads,
  updateChatThreadTitle,
  type ChatThread,
} from '../../lib/api/chat'
import { formatWorkspaceRequestError } from './workspaceRequestError'
import type { WorkspaceFlowStatus } from './workspaceFlowTypes'

const maxThreadCount = 40

type DeleteThreadResult = {
  deleted: boolean
  wasSelected: boolean
}

export function useWorkspaceThreads() {
  const [deletingThreadIds, setDeletingThreadIds] = useState<number[]>([])
  const [selectedThreadId, setSelectedThreadId] = useState<number | null>(null)
  const [threadListErrorMessage, setThreadListErrorMessage] = useState<string | null>(null)
  const [threadListStatus, setThreadListStatus] = useState<WorkspaceFlowStatus>('idle')
  const [threads, setThreads] = useState<ChatThread[]>([])
  const threadLoadSequenceRef = useRef(0)

  const selectedThread = useMemo(
    () => threads.find((thread) => thread.id === selectedThreadId) ?? null,
    [selectedThreadId, threads],
  )

  const loadThreads = useCallback(async (preserveThread?: ChatThread) => {
    const loadSequence = ++threadLoadSequenceRef.current
    setThreadListStatus('loading')

    try {
      const result = await fetchChatThreads()
      if (loadSequence !== threadLoadSequenceRef.current) return

      setThreads(preserveThread ? mergeThreads([preserveThread, ...result.threads]) : result.threads)
      setThreadListErrorMessage(null)
      setThreadListStatus('success')
    } catch (error) {
      if (loadSequence !== threadLoadSequenceRef.current) return

      setThreadListErrorMessage(formatWorkspaceRequestError(error))
      setThreadListStatus('error')
    }
  }, [])

  const isThreadLimitReached = useCallback(async () => {
    const loadSequence = ++threadLoadSequenceRef.current

    try {
      const snapshot = await fetchChatThreads(maxThreadCount)
      if (loadSequence === threadLoadSequenceRef.current) {
        setThreads(snapshot.threads)
        setThreadListErrorMessage(null)
        setThreadListStatus('success')
      }

      return (
        snapshot.threads.length >= maxThreadCount
        || snapshot.nextBeforeLastMessageAt !== null
        || snapshot.nextBeforeThreadId !== null
      )
    } catch (error) {
      if (loadSequence === threadLoadSequenceRef.current) {
        setThreadListErrorMessage(formatWorkspaceRequestError(error))
        setThreadListStatus('error')
      }
      return threads.length >= maxThreadCount
    }
  }, [threads.length])

  async function deleteThread(thread: ChatThread): Promise<DeleteThreadResult> {
    if (deletingThreadIds.includes(thread.id)) {
      return { deleted: false, wasSelected: false }
    }

    setDeletingThreadIds((items) => [...items, thread.id])

    try {
      await deleteChatThread(thread.id)
      const wasSelected = selectedThreadId === thread.id
      setThreads((items) => items.filter((item) => item.id !== thread.id))
      if (wasSelected) setSelectedThreadId(null)
      void loadThreads()
      return { deleted: true, wasSelected }
    } catch (error) {
      setThreadListErrorMessage(formatWorkspaceRequestError(error))
      setThreadListStatus('error')
      return { deleted: false, wasSelected: false }
    } finally {
      setDeletingThreadIds((items) => items.filter((id) => id !== thread.id))
    }
  }

  async function renameThread(thread: ChatThread, title: string) {
    const updatedThread = await updateChatThreadTitle(thread.id, title)
    setThreads((items) => items.map((item) => (
      item.id === updatedThread.id ? updatedThread : item
    )))
  }

  function selectThread(thread: ChatThread) {
    setSelectedThreadId(thread.id)
  }

  function upsertThread(thread: ChatThread) {
    setThreads((items) => mergeThreads([thread, ...items]))
  }

  return {
    clearThreadSelection: () => setSelectedThreadId(null),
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
  }
}

function mergeThreads(threads: ChatThread[]) {
  const seen = new Set<number>()
  return threads.filter((thread) => {
    if (seen.has(thread.id)) return false
    seen.add(thread.id)
    return true
  })
}
