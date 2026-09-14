import { sessionFetch } from '../../../shared/api/client.ts'
import { readApiError } from '../../../shared/api/request.ts'
import { notifySessionExpired } from '../../../shared/api/session.ts'
import type { ChartSearchStreamFallbackReason } from '../model/chartSearchRealtimeTypes.ts'

export type ChartSearchState = {
  assistantContentJson: Record<string, unknown>
  assistantMessageId: number
  completedAt?: number | null
  createdAt?: number
  errorCode?: string | null
  errorMessage?: string | null
  requestId: number
  searchMode?: string
  stage: string
  status: string
  threadId: number
  userMessageId?: number
}

export type ChartSearchSnapshot = {
  requests: ChartSearchState[]
  serverTime: number
  threadId: number
}

export type ChartSearchSseChange = {
  changedRequestIds: number[]
  source: 'chart-search' | 'snapshot'
}

export type ChartSearchSseOptions = {
  onError?: (failure: ChartSearchStreamFailure) => void
  onSnapshot?: () => void
}

export type ChartSearchStreamFailure = {
  code: string | null
  reason: ChartSearchStreamFallbackReason
  retryAfterSeconds: number | null
}

type ParsedSseEvent = {
  data: string
  event: string
  id: string | null
}

const defaultReconnectDelayMs = 3_000
const maximumReconnectDelayMs = 60_000

export function connectChartSearchSse(
  apiBaseUrl: string,
  threadId: number,
  onChanged: (requests: ChartSearchState[], change: ChartSearchSseChange) => void,
  options: ChartSearchSseOptions = {},
) {
  const states = new Map<number, ChartSearchState>()
  const controller = new AbortController()
  let lastEventId: string | null = null
  let reconnectDelayMs = defaultReconnectDelayMs
  const emit = (change: ChartSearchSseChange) => {
    onChanged([...states.values()], change)
  }

  const reportTransportFailure = () => {
    options.onError?.({
      code: null,
      reason: 'transport-error',
      retryAfterSeconds: Math.ceil(reconnectDelayMs / 1000),
    })
  }

  const handleEvent = (event: ParsedSseEvent) => {
    if (event.id) lastEventId = event.id

    if (event.event === 'server-restarting' || event.event === 'connected') {
      return
    }

    if (event.event === 'snapshot') {
      try {
        const snapshot = parseChartSearchSnapshotData(event.data)
        assertExpectedThread(snapshot.threadId, threadId)

        for (const request of snapshot.requests) {
          assertExpectedThread(request.threadId, threadId)
        }

        for (const request of snapshot.requests) {
          states.set(request.requestId, request)
        }

        emit({
          changedRequestIds: snapshot.requests.map((request) => request.requestId),
          source: 'snapshot',
        })
        options.onSnapshot?.()
      } catch {
        reportTransportFailure()
      }
      return
    }

    if (event.event !== 'chart-search') {
      return
    }

    try {
      const update = parseChartSearchStateData(event.data)
      assertExpectedThread(update.threadId, threadId)
      states.set(update.requestId, {
        ...states.get(update.requestId),
        ...update,
      })
      emit({
        changedRequestIds: [update.requestId],
        source: 'chart-search',
      })
    } catch {
      reportTransportFailure()
    }
  }

  const run = async () => {
    while (!controller.signal.aborted) {
      try {
        const headers = new Headers({ Accept: 'text/event-stream' })
        if (lastEventId) headers.set('Last-Event-ID', lastEventId)

        const response = await sessionFetch(chartSearchStreamUrl(apiBaseUrl, threadId), {
          cache: 'no-store',
          headers,
          method: 'GET',
          signal: controller.signal,
        })
        if (response.status === 401) notifySessionExpired()

        if (!response.ok) {
          const failure = await readStreamFailure(response)
          options.onError?.(failure)
          await waitForReconnect(failure.retryAfterSeconds, controller.signal)
          continue
        }

        if (!response.body) {
          reportTransportFailure()
          await waitForReconnect(reconnectDelayMs / 1000, controller.signal)
          continue
        }

        await consumeSseStream(
          response.body,
          handleEvent,
          (retryMs) => {
            reconnectDelayMs = Math.min(Math.max(retryMs, 0), maximumReconnectDelayMs)
          },
        )
        if (!controller.signal.aborted) reportTransportFailure()
      } catch {
        if (controller.signal.aborted) return
        reportTransportFailure()
      }

      await waitForReconnect(reconnectDelayMs / 1000, controller.signal)
    }
  }

  void run()
  return () => controller.abort()
}

export function chartSearchStreamUrl(apiBaseUrl: string, threadId: number) {
  const params = new URLSearchParams({ threadId: String(threadId) })
  return `${apiBaseUrl}/api/v1/chart-search/stream?${params.toString()}`
}

export function parseChartSearchSnapshotData(data: string): ChartSearchSnapshot {
  const value = JSON.parse(data) as unknown
  if (!isRecord(value) || !Array.isArray(value.requests)) {
    throw new Error('Invalid chart search snapshot')
  }

  const serverTime = readNumber(value.serverTime)
  const threadId = readNumber(value.threadId)
  if (serverTime === null || threadId === null) {
    throw new Error('Invalid chart search snapshot')
  }

  return {
    requests: value.requests.map(normalizeChartSearchState),
    serverTime,
    threadId,
  }
}

export function parseChartSearchStateData(data: string): ChartSearchState {
  return normalizeChartSearchState(JSON.parse(data) as unknown)
}

export function normalizeChartSearchState(value: unknown): ChartSearchState {
  if (!isRecord(value)) {
    throw new Error('Invalid chart search state')
  }

  const assistantContentJson = isRecord(value.assistantContentJson)
    ? value.assistantContentJson
    : null
  const assistantMessageId = readNumber(value.assistantMessageId)
  const requestId = readNumber(value.requestId)
  const stage = readString(value.stage)
  const status = readString(value.status)
  const threadId = readNumber(value.threadId)

  if (
    !assistantContentJson
    || assistantMessageId === null
    || requestId === null
    || !stage
    || !status
    || threadId === null
  ) {
    throw new Error('Invalid chart search state')
  }

  const state: ChartSearchState = {
    assistantContentJson,
    assistantMessageId,
    requestId,
    stage,
    status,
    threadId,
  }

  assignIfDefined(state, 'completedAt', readNullableNumber(value.completedAt))
  assignIfDefined(state, 'createdAt', readOptionalNumber(value.createdAt))
  assignIfDefined(state, 'errorCode', readNullableString(value.errorCode))
  assignIfDefined(state, 'errorMessage', readNullableString(value.errorMessage))
  assignIfDefined(state, 'searchMode', readOptionalString(value.searchMode))
  assignIfDefined(state, 'userMessageId', readOptionalNumber(value.userMessageId))

  return state
}

function assertExpectedThread(actualThreadId: number, expectedThreadId: number) {
  if (actualThreadId !== expectedThreadId) {
    throw new Error('Chart search stream returned an unexpected thread')
  }
}

function assignIfDefined<
  TKey extends keyof ChartSearchState,
>(
  state: ChartSearchState,
  key: TKey,
  value: ChartSearchState[TKey] | undefined,
) {
  if (value !== undefined) {
    state[key] = value
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function readOptionalNumber(value: unknown) {
  return value === undefined ? undefined : readNumber(value) ?? undefined
}

function readNullableNumber(value: unknown) {
  if (value === null) {
    return null
  }

  return readOptionalNumber(value)
}

function readString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value : null
}

function readOptionalString(value: unknown) {
  return value === undefined ? undefined : readString(value) ?? undefined
}

function readNullableString(value: unknown) {
  if (value === null) {
    return null
  }

  return readOptionalString(value)
}

async function readStreamFailure(response: Response): Promise<ChartSearchStreamFailure> {
  const error = await readApiError(response, 'Failed to connect to live chart search updates')
  const retryAfterSeconds = readRetryAfterSeconds(response, error.details)

  return {
    code: error.code ?? null,
    reason: streamFallbackReason(error.code),
    retryAfterSeconds,
  }
}

function streamFallbackReason(code: string | null | undefined): ChartSearchStreamFallbackReason {
  if (code === 'ACCOUNT_SSE_CONNECTION_LIMIT_EXCEEDED') {
    return 'connection-limit-exceeded'
  }

  if (code === 'SSE_CONNECTION_REGISTRY_UNAVAILABLE' || code === 'SSE_CONNECTION_UNAVAILABLE') {
    return 'service-unavailable'
  }

  return 'transport-error'
}

function readRetryAfterSeconds(response: Response, details: Record<string, unknown> | null | undefined) {
  const detailValue = details?.retryAfterSeconds
  if (typeof detailValue === 'number' && Number.isFinite(detailValue) && detailValue > 0) {
    return Math.ceil(detailValue)
  }

  const headerValue = response.headers.get('retry-after')
  if (headerValue) {
    const seconds = Number(headerValue)
    if (Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds)
  }

  return null
}

async function waitForReconnect(retryAfterSeconds: number | null, signal: AbortSignal) {
  const requestedDelayMs = retryAfterSeconds === null
    ? defaultReconnectDelayMs
    : retryAfterSeconds * 1000
  const delayMs = Math.min(Math.max(requestedDelayMs, 0), maximumReconnectDelayMs)
  if (delayMs === 0 || signal.aborted) return

  await new Promise<void>((resolve) => {
    const timeoutId = globalThis.setTimeout(cleanup, delayMs)
    const handleAbort = () => cleanup()

    function cleanup() {
      globalThis.clearTimeout(timeoutId)
      signal.removeEventListener('abort', handleAbort)
      resolve()
    }

    signal.addEventListener('abort', handleAbort, { once: true })
  })
}

async function consumeSseStream(
  stream: ReadableStream<Uint8Array>,
  onEvent: (event: ParsedSseEvent) => void,
  onRetry: (retryMs: number) => void,
) {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let dataLines: string[] = []
  let eventName = 'message'
  let eventId: string | null = null

  const dispatch = () => {
    if (dataLines.length > 0) {
      onEvent({ data: dataLines.join('\n'), event: eventName, id: eventId })
    }
    dataLines = []
    eventName = 'message'
    eventId = null
  }

  const processLine = (line: string) => {
    if (!line) {
      dispatch()
      return
    }
    if (line.startsWith(':')) return

    const colonIndex = line.indexOf(':')
    const field = colonIndex === -1 ? line : line.slice(0, colonIndex)
    let value = colonIndex === -1 ? '' : line.slice(colonIndex + 1)
    if (value.startsWith(' ')) value = value.slice(1)

    if (field === 'data') dataLines.push(value)
    else if (field === 'event') eventName = value || 'message'
    else if (field === 'id' && !value.includes('\0')) eventId = value
    else if (field === 'retry' && /^\d+$/.test(value)) onRetry(Number(value))
  }

  while (true) {
    const { done, value } = await reader.read()
    buffer += decoder.decode(value, { stream: !done })

    let lineBreak = nextLineBreak(buffer)
    while (lineBreak) {
      processLine(buffer.slice(0, lineBreak.index))
      buffer = buffer.slice(lineBreak.index + lineBreak.length)
      lineBreak = nextLineBreak(buffer)
    }

    if (done) break
  }

  if (buffer) processLine(buffer)
  dispatch()
}

function nextLineBreak(value: string) {
  for (let index = 0; index < value.length; index += 1) {
    if (value[index] === '\n') return { index, length: 1 }
    if (value[index] === '\r') {
      if (index === value.length - 1) return null
      return { index, length: value[index + 1] === '\n' ? 2 : 1 }
    }
  }

  return null
}
