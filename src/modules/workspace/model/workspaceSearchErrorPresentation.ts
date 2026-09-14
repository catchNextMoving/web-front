import type { Translator } from '../../../shared/types'

const chartSearchErrorMessageKeys = {
  IMAGE_ANALYSIS_FAILED: 'workspace.results.error.imageAnalysisFailed',
  INVALID_REQUEST: 'workspace.results.error.invalidRequest',
  PATTERN_EXTRACTION_FAILED: 'workspace.results.error.patternExtractionFailed',
  SEARCH_CAPACITY_EXCEEDED: 'workspace.results.error.searchCapacityExceeded',
  SEARCH_ENGINE_TIMEOUT: 'workspace.results.error.searchEngineTimeout',
  SEARCH_ENGINE_UNAVAILABLE: 'workspace.results.error.searchEngineUnavailable',
  UNKNOWN_SEARCH_ERROR: 'workspace.results.error.unknownSearchError',
} as const

type ChartSearchErrorCode = keyof typeof chartSearchErrorMessageKeys

export function getChartSearchFailureMessage(errorCode: unknown, t: Translator) {
  const normalizedErrorCode = typeof errorCode === 'string'
    ? errorCode.trim().toUpperCase()
    : ''
  const messageKey = isChartSearchErrorCode(normalizedErrorCode)
    ? chartSearchErrorMessageKeys[normalizedErrorCode]
    : chartSearchErrorMessageKeys.UNKNOWN_SEARCH_ERROR

  return t(messageKey)
}

function isChartSearchErrorCode(value: string): value is ChartSearchErrorCode {
  return Object.hasOwn(chartSearchErrorMessageKeys, value)
}
