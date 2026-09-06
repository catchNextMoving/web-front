import { useCallback, useRef, useState } from 'react'
import { fetchChatMessages, type ChatMessage } from '../../lib/api/chat'
import { formatWorkspaceRequestError } from './workspaceRequestError'
import type { WorkspaceFlowStatus } from './workspaceFlowTypes'

const chatMessagePageSize = 50

type LoadedMessageTransform = (messages: ChatMessage[]) => ChatMessage[]

export function useWorkspaceMessages() {
  const [messageListErrorMessage, setMessageListErrorMessage] = useState<string | null>(null)
  const [messageListStatus, setMessageListStatus] = useState<WorkspaceFlowStatus>('idle')
  const [messageListThreadId, setMessageListThreadId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [nextBeforeMessageId, setNextBeforeMessageId] = useState<number | null>(null)
  const messageLoadSequenceRef = useRef(0)

  const loadMessages = useCallback(async (
    threadId: number,
    showLoading = true,
    transform: LoadedMessageTransform = (loadedMessages) => loadedMessages,
  ) => {
    const loadSequence = ++messageLoadSequenceRef.current

    if (showLoading) {
      setMessageListStatus('loading')
    }

    try {
      const result = await fetchChatMessages(threadId, chatMessagePageSize)
      if (loadSequence !== messageLoadSequenceRef.current) {
        return
      }

      setMessages(transform(result.messages))
      setMessageListThreadId(threadId)
      setNextBeforeMessageId(result.nextBeforeMessageId)
      setMessageListErrorMessage(null)
      setMessageListStatus('success')
    } catch (error) {
      if (loadSequence !== messageLoadSequenceRef.current) {
        return
      }

      setMessages([])
      setMessageListThreadId(threadId)
      setNextBeforeMessageId(null)
      setMessageListErrorMessage(formatWorkspaceRequestError(error))
      setMessageListStatus('error')
    }
  }, [])

  const clearMessages = useCallback(() => {
    messageLoadSequenceRef.current += 1
    setMessageListThreadId(null)
    setMessages([])
    setNextBeforeMessageId(null)
    setMessageListErrorMessage(null)
    setMessageListStatus('idle')
  }, [])

  return {
    clearMessages,
    loadMessages,
    messageListErrorMessage,
    messageListStatus,
    messageListThreadId,
    messages,
    nextBeforeMessageId,
    replaceMessages: setMessages,
  }
}
