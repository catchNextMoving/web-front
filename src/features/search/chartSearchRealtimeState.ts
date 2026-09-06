import type { ChatMessage } from '../../lib/api/chat'
import { isImageReplacementRequired } from './chartSearchImageReplacement.ts'
import type {
  ChartSearchSseChange,
  ChartSearchState,
} from '../../lib/api/chartSearchStream'

export type ChartSearchUpdateSource = ChartSearchSseChange['source'] | 'polling'

export type ChartSearchStateTransition = {
  current: ChartSearchState
  previous: ChartSearchState | undefined
}

export function reconcileChartSearchStates(
  knownStates: ReadonlyMap<number, ChartSearchState>,
  incomingStates: ChartSearchState[],
  changedRequestIds: number[],
  source: ChartSearchUpdateSource,
) {
  const nextStates = new Map(knownStates)
  const incomingByRequestId = new Map(
    incomingStates.map((state) => [state.requestId, state]),
  )
  const transitions: ChartSearchStateTransition[] = []

  for (const requestId of new Set(changedRequestIds)) {
    const current = incomingByRequestId.get(requestId)
    if (!current) {
      continue
    }

    const previous = knownStates.get(requestId)
    if (previous && areJsonValuesEqual(previous, current)) {
      continue
    }
    if (previous && shouldIgnoreRegressiveState(previous, current, source)) {
      continue
    }

    nextStates.set(requestId, current)
    transitions.push({ current, previous })
  }

  return { nextStates, transitions }
}

export function mergeChartSearchStatesIntoMessages(
  messages: ChatMessage[],
  states: Iterable<ChartSearchState>,
) {
  const searchStates = [...states]
  const statesByAssistantMessageId = new Map(
    searchStates.map((state) => [state.assistantMessageId, state]),
  )
  const rejectedUserMessageIds = new Set(searchStates
    .filter((state) => isImageReplacementRequired(state.assistantContentJson))
    .map((state) => state.userMessageId))
  let changed = false
  const nextMessages = messages.map((message) => {
    if (message.role === 'USER' && rejectedUserMessageIds.has(message.id)) {
      const attachments = message.attachments.filter((attachment) => attachment.type !== 'IMAGE')
      if (attachments.length !== message.attachments.length) {
        changed = true
        return { ...message, attachments }
      }
    }
    if (message.role !== 'ASSISTANT') {
      return message
    }

    const state = statesByAssistantMessageId.get(message.id)
    if (!state || areJsonValuesEqual(message.contentJson, state.assistantContentJson)) {
      return message
    }

    changed = true
    return {
      ...message,
      contentJson: state.assistantContentJson,
    }
  })

  return changed ? nextMessages : messages
}

export function reconcileLoadedMessages(
  messages: ChatMessage[],
  statesAtRequestStart: ReadonlyMap<number, ChartSearchState>,
  currentStates: ReadonlyMap<number, ChartSearchState>,
) {
  const statesChangedDuringRequest: ChartSearchState[] = []

  for (const current of currentStates.values()) {
    const stateAtRequestStart = statesAtRequestStart.get(current.requestId)
    // A delayed history response must not restore a rejected image or restart its search.
    if (
      isImageReplacementRequired(current.assistantContentJson)
      || !stateAtRequestStart
      || !areJsonValuesEqual(stateAtRequestStart, current)
    ) {
      statesChangedDuringRequest.push(current)
    }
  }

  return mergeChartSearchStatesIntoMessages(messages, statesChangedDuringRequest)
}

export function shouldReloadMessagesForTransitions(
  transitions: ChartSearchStateTransition[],
  loadedMessages: ChatMessage[],
  source: ChartSearchUpdateSource,
) {
  const loadedAssistantMessageIds = new Set(
    loadedMessages
      .filter((message) => message.role === 'ASSISTANT')
      .map((message) => message.id),
  )

  return transitions.some(({ current }) => {
    if (loadedAssistantMessageIds.has(current.assistantMessageId)) {
      return false
    }

    return source !== 'snapshot' || isInProgressChartSearchStatus(current.status)
  })
}

export function shouldReloadThreadsForTransitions(
  transitions: ChartSearchStateTransition[],
  loadedMessages: ChatMessage[],
  source: ChartSearchUpdateSource,
) {
  const loadedAssistantMessagesById = new Map(
    loadedMessages
      .filter((message) => message.role === 'ASSISTANT')
      .map((message) => [message.id, message]),
  )

  return transitions.some(({ current, previous }) => {
    if (!isTerminalChartSearchStatus(current.status)) {
      return false
    }

    if (previous) {
      return (
        isInProgressChartSearchStatus(previous.status)
        || previous.status !== current.status
        || previous.stage !== current.stage
        || previous.completedAt !== current.completedAt
      )
    }

    if (source !== 'snapshot') {
      return true
    }

    const loadedMessage = loadedAssistantMessagesById.get(current.assistantMessageId)
    return isInProgressChartSearchStatus(loadedMessage?.contentJson?.status)
  })
}

export function isInProgressChartSearchStatus(status: unknown) {
  if (typeof status !== 'string') {
    return false
  }

  const normalizedStatus = status.toUpperCase()
  return normalizedStatus === 'PENDING' || normalizedStatus === 'RUNNING'
}

export function isTerminalChartSearchStatus(status: unknown) {
  if (typeof status !== 'string') {
    return false
  }

  return ['CANCELLED', 'FAILED', 'NEEDS_INPUT', 'SUCCEEDED'].includes(status.toUpperCase())
}

function shouldIgnoreRegressiveState(
  previous: ChartSearchState,
  current: ChartSearchState,
  source: ChartSearchUpdateSource,
) {
  if (source === 'snapshot') {
    return false
  }

  if (isTerminalChartSearchStatus(previous.status)) {
    return true
  }

  if (
    previous.status.toUpperCase() === 'RUNNING'
    && current.status.toUpperCase() === 'PENDING'
  ) {
    return true
  }

  if (
    isInProgressChartSearchStatus(previous.status)
    && isInProgressChartSearchStatus(current.status)
  ) {
    const previousStageRank = stageRank(previous.stage)
    const currentStageRank = stageRank(current.stage)
    return (
      previousStageRank !== null
      && currentStageRank !== null
      && currentStageRank < previousStageRank
    )
  }

  return false
}

function stageRank(stage: string) {
  const ranks: Record<string, number> = {
    REQUEST_ACCEPTED: 0,
    ANALYZING_IMAGE: 1,
    INPUT_PATTERN_READY: 2,
    SEARCHING: 3,
    COMPLETED: 4,
    FAILED: 4,
  }

  return ranks[stage.toUpperCase()] ?? null
}

function areJsonValuesEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) {
    return true
  }

  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) {
      return false
    }

    return left.every((value, index) => areJsonValuesEqual(value, right[index]))
  }

  if (!isRecord(left) || !isRecord(right)) {
    return false
  }

  const leftKeys = Object.keys(left)
  const rightKeys = Object.keys(right)
  if (leftKeys.length !== rightKeys.length) {
    return false
  }

  return leftKeys.every((key) => (
    Object.hasOwn(right, key)
    && areJsonValuesEqual(left[key], right[key])
  ))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
