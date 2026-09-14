import { ApiResponseError, fetchSessionWithTimeout, readApiError, RequestTimeoutError, type ApiErrorDetails } from '../../../shared/api/request.ts'

export type ChatThreadStatus = 'ACTIVE' | 'ARCHIVED' | 'DELETED'

export type ChatMessageRole = 'ASSISTANT' | 'SYSTEM' | 'USER'

export type ChatAttachment = {
  id: number
  type: 'IMAGE' | string
  storageProvider: string
  storageKey: string
  originalFilename: string | null
  mimeType: string
  fileSizeBytes: number
  width: number | null
  height: number | null
  sha256: string | null
  metadataJson: Record<string, unknown> | null
  contentUrl: string
  createdAt: number
}

export type ChatMessage = {
  id: number
  threadId: number
  role: ChatMessageRole
  userTurnIndex?: number | null
  content: string
  contentJson: Record<string, unknown> | null
  attachments: ChatAttachment[]
  createdAt: number
}

export type ChatThread = {
  id: number
  title: string
  status: ChatThreadStatus | string
  messageCount: number
  lastMessagePreview: string
  lastMessageAt: number
  createdAt: number
  updatedAt: number
}

export type ChatThreadListResponse = {
  threads: ChatThread[]
  nextBeforeLastMessageAt: number | null
  nextBeforeThreadId: number | null
}

export type ChatMessageListResponse = {
  threadId: number
  messages: ChatMessage[]
  nextBeforeMessageId: number | null
}

export type ChatMessageInput = {
  content: string
  contentJson?: Record<string, unknown>
  images: File[]
  title?: string
}

export class ChatApiError extends ApiResponseError {
  constructor(details: ApiErrorDetails) {
    super('ChatApiError', details)
  }
}

const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? ''

export function chatAttachmentUrl(contentUrl: string) {
  if (contentUrl.startsWith('http://') || contentUrl.startsWith('https://')) {
    return contentUrl
  }

  return `${apiBaseUrl}${contentUrl}`
}

export async function fetchChatThreads(limit = 40): Promise<ChatThreadListResponse> {
  const params = new URLSearchParams({ limit: String(limit) })
  const response = await fetchWithTimeout(`${apiBaseUrl}/api/v1/chat/threads?${params.toString()}`)

  if (!response.ok) {
    throw await toChatApiError(response, 'Failed to load chat threads')
  }

  return (await response.json()) as ChatThreadListResponse
}

export async function fetchChatMessages(
  threadId: number,
  limit = 50,
): Promise<ChatMessageListResponse> {
  const params = new URLSearchParams({ limit: String(limit) })
  const response = await fetchWithTimeout(
    `${apiBaseUrl}/api/v1/chat/threads/${threadId}/messages?${params.toString()}`,
  )

  if (!response.ok) {
    throw await toChatApiError(response, 'Failed to load chat messages')
  }

  return (await response.json()) as ChatMessageListResponse
}

export async function createChatThread(input: ChatMessageInput): Promise<ChatThread> {
  const response = await fetchWithTimeout(`${apiBaseUrl}/api/v1/chat/threads`, {
    body: toMessageFormData(input),
    method: 'POST',
  })

  if (!response.ok) {
    throw await toChatApiError(response, 'Failed to create chat thread')
  }

  return (await response.json()) as ChatThread
}

export async function createChatMessage(
  threadId: number,
  input: ChatMessageInput,
): Promise<ChatMessage> {
  const response = await fetchWithTimeout(`${apiBaseUrl}/api/v1/chat/threads/${threadId}/messages`, {
    body: toMessageFormData(input),
    method: 'POST',
  })

  if (!response.ok) {
    throw await toChatApiError(response, 'Failed to create chat message')
  }

  return (await response.json()) as ChatMessage
}

export async function deleteChatThread(threadId: number): Promise<void> {
  const response = await fetchWithTimeout(`${apiBaseUrl}/api/v1/chat/threads/${threadId}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw await toChatApiError(response, 'Failed to delete chat thread')
  }
}

export async function updateChatThreadTitle(
  threadId: number,
  title: string,
): Promise<ChatThread> {
  const response = await fetchWithTimeout(`${apiBaseUrl}/api/v1/chat/threads/${threadId}`, {
    body: JSON.stringify({ title }),
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'PATCH',
  })

  if (!response.ok) {
    throw await toChatApiError(response, 'Failed to update chat thread title')
  }

  return (await response.json()) as ChatThread
}

function toMessageFormData(input: ChatMessageInput) {
  const formData = new FormData()
  const content = input.content.trim()

  if (input.title?.trim()) {
    formData.append('title', input.title.trim())
  }

  if (content) {
    formData.append('content', content)
  }

  if (input.contentJson) {
    formData.append(
      'contentJson',
      new Blob([JSON.stringify(input.contentJson)], {
        type: 'application/json',
      }),
    )
  }

  for (const image of input.images) {
    formData.append('images', image)
  }

  return formData
}

async function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}) {
  try {
    return await fetchSessionWithTimeout(input, init)
  } catch (error) {
    if (error instanceof RequestTimeoutError) {
      throw new ChatApiError({ message: error.message, status: 0 })
    }
    throw error
  }
}

async function toChatApiError(response: Response, fallbackMessage: string) {
  return new ChatApiError(await readApiError(response, fallbackMessage))
}
