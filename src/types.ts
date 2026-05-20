import type { ChangeEvent } from 'react'
import type { Locale, createTranslator } from './i18n/messages'
import type {
  ChartSearchResponse,
  SearchStatus,
  SimilarPatternResult,
} from './lib/api/search'

export const acceptedImageTypes = ['image/png', 'image/jpeg', 'image/webp']

export type Translator = ReturnType<typeof createTranslator>

export type Page =
  | 'account'
  | 'authCallback'
  | 'home'
  | 'legal'
  | 'marketChart'
  | 'privacy'
  | 'refundPolicy'
  | 'terms'
  | 'workspace'

export type SearchHistoryItem = {
  id: string
  title: string
  fileName: string
  createdAt: string
  resultCount: number
  response: ChartSearchResponse
}

export type FileChangeHandler = (event: ChangeEvent<HTMLInputElement>) => void

export type AppRouteProps = {
  locale: Locale
  status: SearchStatus
  t: Translator
}

export type AnalysisSelectionProps = {
  response: ChartSearchResponse | null
  selectedResult: SimilarPatternResult | null
  selectedResultId: string | null
  setSelectedResultId: (id: string) => void
}
