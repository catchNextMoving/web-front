import { notifySessionExpired } from './session'
import { sessionFetch } from './client.ts'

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

export type ChartSearchStatus = 'FAILED' | 'RUNNING' | 'SUCCEEDED' | string

export type ChartSearchEvent = {
  assistantContentJson: Record<string, unknown>
  assistantMessageId: number
  completedAt?: number | null
  requestId: number
  status: ChartSearchStatus
  threadId: number
  userMessageId?: number
}

export class ChatApiError extends Error {
  code: string | null
  details: Record<string, unknown> | null
  status: number

  constructor({
    code,
    details,
    message,
    status,
  }: {
    code?: string | null
    details?: Record<string, unknown> | null
    message: string
    status: number
  }) {
    super(message)
    this.name = 'ChatApiError'
    this.code = code ?? null
    this.details = details ?? null
    this.status = status
  }
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''
const requestTimeoutMs = 15000

export function chatAttachmentUrl(contentUrl: string) {
  if (contentUrl.startsWith('http://') || contentUrl.startsWith('https://')) {
    return contentUrl
  }

  return `${apiBaseUrl}${contentUrl}`
}

export function chartSearchStreamUrl(threadId: number) {
  const params = new URLSearchParams({ threadId: String(threadId) })
  return `${apiBaseUrl}/api/v1/chart-search/stream?${params.toString()}`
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

export async function fetchChartSearchRequest(requestId: number): Promise<ChartSearchEvent> {
  const response = await fetchWithTimeout(`${apiBaseUrl}/api/v1/chart-search/requests/${requestId}`)

  if (!response.ok) {
    throw await toChatApiError(response, 'Failed to load chart search request')
  }

  return normalizeChartSearchEvent(await response.json())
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

export function parseChartSearchEventData(data: string): ChartSearchEvent {
  return normalizeChartSearchEvent(JSON.parse(data) as unknown)
}

function normalizeChartSearchEvent(value: unknown): ChartSearchEvent {
  if (!isRecord(value)) {
    throw new Error('Invalid chart search event')
  }

  const assistantContentJson = isRecord(value.assistantContentJson)
    ? value.assistantContentJson
    : null
  const assistantMessageId = readNumber(value.assistantMessageId)
  const requestId = readNumber(value.requestId)
  const status = readString(value.status)
  const threadId = readNumber(value.threadId)

  if (!assistantContentJson || assistantMessageId === null || requestId === null || !status || threadId === null) {
    throw new Error('Invalid chart search event')
  }

  return {
    assistantContentJson,
    assistantMessageId,
    completedAt: readOptionalNumber(value.completedAt),
    requestId,
    status,
    threadId,
    userMessageId: readOptionalNumber(value.userMessageId),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function readOptionalNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function readString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value : null
}

async function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}) {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), requestTimeoutMs)

  try {
    const response = await sessionFetch(input, {
      ...init,
      signal: controller.signal,
    })

    if (response.status === 401) {
      notifySessionExpired()
    }

    return response
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ChatApiError({
        message: 'Request timed out.',
        status: 0,
      })
    }

    throw error
  } finally {
    window.clearTimeout(timeoutId)
  }
}

async function toChatApiError(response: Response, fallbackMessage: string) {
  const contentType = response.headers.get('content-type') ?? ''

  if (contentType.includes('application/json')) {
    try {
      const body = await response.json() as unknown
      if (isRecord(body)) {
        return new ChatApiError({
          code: readString(body.code),
          details: isRecord(body.details) ? body.details : null,
          message: readString(body.message) ?? fallbackMessage,
          status: response.status,
        })
      }
    } catch {
      // Fall through to the generic error below.
    }
  }

  return new ChatApiError({
    message: fallbackMessage,
    status: response.status,
  })
}
