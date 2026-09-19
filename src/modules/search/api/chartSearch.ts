import {
  ApiResponseError,
  fetchSessionWithTimeout,
  readApiError,
  RequestTimeoutError,
  type ApiErrorDetails,
} from '../../../shared/api/request.ts'
import { normalizeChartSearchState, type ChartSearchState } from './chartSearchStream.ts'
import type {
  SearchEngineVersion,
  SearchEngineVersionCatalog,
} from '../model/searchPreferences.ts'

export class ChartSearchApiError extends ApiResponseError {
  constructor(details: ApiErrorDetails) {
    super('ChartSearchApiError', details)
  }
}

const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? ''

export async function fetchChartSearchRequest(requestId: number): Promise<ChartSearchState> {
  let response: Response
  try {
    response = await fetchSessionWithTimeout(`${apiBaseUrl}/api/v1/chart-search/requests/${requestId}`)
  } catch (error) {
    if (error instanceof RequestTimeoutError) {
      throw new ChartSearchApiError({ message: error.message, status: 0 })
    }
    throw error
  }
  if (!response.ok) {
    throw new ChartSearchApiError(await readApiError(response, 'Failed to load chart search request'))
  }
  return normalizeChartSearchState(await response.json())
}

export async function fetchSearchEngineVersions(): Promise<SearchEngineVersionCatalog> {
  let response: Response
  try {
    response = await fetchSessionWithTimeout(`${apiBaseUrl}/api/v1/chart-search/engine-versions`)
  } catch (error) {
    if (error instanceof RequestTimeoutError) {
      throw new ChartSearchApiError({ message: error.message, status: 0 })
    }
    throw error
  }
  if (!response.ok) {
    throw new ChartSearchApiError(await readApiError(response, 'Failed to load search engine versions'))
  }

  return parseSearchEngineVersionCatalog(await response.json(), response.status)
}

function parseSearchEngineVersionCatalog(value: unknown, status: number): SearchEngineVersionCatalog {
  if (!isRecord(value) || !isSearchEngineVersion(value.defaultVersion) || !Array.isArray(value.versions)) {
    throw invalidEngineVersionResponse(status)
  }

  const versions = value.versions.flatMap((option) => {
    if (
      !isRecord(option)
      || !isSearchEngineVersion(option.version)
      || typeof option.displayName !== 'string'
      || option.displayName.trim().length === 0
      || typeof option.selectable !== 'boolean'
    ) {
      return []
    }
    return [{
      displayName: option.displayName,
      selectable: option.selectable,
      version: option.version,
    }]
  })

  if (!versions.some(({ version }) => version === value.defaultVersion)) {
    throw invalidEngineVersionResponse(status)
  }

  return { defaultVersion: value.defaultVersion, versions }
}

function invalidEngineVersionResponse(status: number) {
  return new ChartSearchApiError({
    message: 'Invalid search engine version response',
    status,
  })
}

function isSearchEngineVersion(value: unknown): value is SearchEngineVersion {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9._-]{0,79}$/.test(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
