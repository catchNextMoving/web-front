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
  onError?: () => void
  onSnapshot?: () => void
}

export function connectChartSearchSse(
  apiBaseUrl: string,
  threadId: number,
  onChanged: (requests: ChartSearchState[], change: ChartSearchSseChange) => void,
  options: ChartSearchSseOptions = {},
) {
  const states = new Map<number, ChartSearchState>()
  const emit = (change: ChartSearchSseChange) => {
    onChanged([...states.values()], change)
  }
  const source = new EventSource(chartSearchStreamUrl(apiBaseUrl, threadId), {
    withCredentials: true,
  })

  source.addEventListener('snapshot', (event) => {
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
      options.onError?.()
    }
  })

  source.addEventListener('chart-search', (event) => {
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
      options.onError?.()
    }
  })

  source.addEventListener('server-restarting', () => {
    // Keep EventSource open so the browser reconnects to the ready instance.
  })

  source.onerror = () => {
    options.onError?.()
  }

  return () => source.close()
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
