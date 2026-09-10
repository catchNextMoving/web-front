import {
  ApiResponseError,
  fetchSessionWithTimeout,
  readApiError,
  RequestTimeoutError,
  type ApiErrorDetails,
} from '../../../shared/api/request.ts'
import { normalizeChartSearchState, type ChartSearchState } from './chartSearchStream.ts'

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
