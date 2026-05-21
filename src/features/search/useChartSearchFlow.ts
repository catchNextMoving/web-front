import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import type { Locale } from '../../i18n/messages'
import {
  searchSimilarChartPatterns,
  type ChartSearchResponse,
  type SearchStatus,
} from '../../lib/api/search'
import { pushAnalyticsEvent } from '../../lib/analytics'
import type { SearchHistoryItem } from '../../types'

type UseChartSearchFlowOptions = {
  locale: Locale
  onNavigateWorkspace: () => void
}

export function useChartSearchFlow({
  locale,
  onNavigateWorkspace,
}: UseChartSearchFlowOptions) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [status, setStatus] = useState<SearchStatus>('idle')
  const [response, setResponse] = useState<ChartSearchResponse | null>(null)
  const [selectedResultId, setSelectedResultId] = useState<string | null>(null)
  const [searchPrompt, setSearchPrompt] = useState('')
  const [lastPrompt, setLastPrompt] = useState('')
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([])
  const previewUrlRef = useRef<string | null>(null)

  const selectedResult = useMemo(() => {
    return (
      response?.results.find((result) => result.id === selectedResultId) ??
      response?.results[0] ??
      null
    )
  }, [response, selectedResultId])

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    }
  }, [])

  function applyFile(file: File | undefined) {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }

    if (!file) {
      setSelectedFile(null)
      setPreviewUrl(null)
      setStatus('idle')
      setResponse(null)
      setSelectedResultId(null)
      return
    }

    const nextPreviewUrl = URL.createObjectURL(file)
    previewUrlRef.current = nextPreviewUrl
    pushAnalyticsEvent('chart_image_selected', {
      file_size_bucket: fileSizeBucket(file.size),
      file_type: file.type || 'unknown',
    })
    setSelectedFile(file)
    setPreviewUrl(nextPreviewUrl)
    setStatus('idle')
    setResponse(null)
    setSelectedResultId(null)
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    applyFile(event.target.files?.[0])
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    applyFile(event.dataTransfer.files[0])
  }

  async function runSearch(file: File | null, prompt: string) {
    if (!file) {
      return
    }

    const nextPrompt = prompt.trim()
    setStatus('loading')
    setLastPrompt(nextPrompt)
    pushAnalyticsEvent('chart_search_start', {
      file_size_bucket: fileSizeBucket(file.size),
      file_type: file.type || 'unknown',
      has_prompt: nextPrompt.length > 0,
    })

    try {
      const result = await searchSimilarChartPatterns({ image: file })
      pushAnalyticsEvent('chart_search_success', {
        result_count: result.results.length,
        top_similarity: result.results[0]?.similarity ?? null,
      })
      setResponse(result)
      setSelectedResultId(result.results[0]?.id ?? null)
      setSearchHistory((items) => [
        {
          id: `${Date.now()}`,
          title: nextPrompt || file.name,
          fileName: file.name,
          createdAt: new Intl.DateTimeFormat(locale, {
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            month: 'short',
          }).format(new Date()),
          resultCount: result.results.length,
          response: result,
        },
        ...items,
      ])
      setStatus('success')
    } catch {
      pushAnalyticsEvent('chart_search_failure', {
        reason: 'request_failed',
      })
      setStatus('error')
    }
  }

  function handleSearch() {
    onNavigateWorkspace()
    void runSearch(selectedFile, searchPrompt)
  }

  function handleComposerSubmit() {
    void runSearch(selectedFile, searchPrompt)
    setSearchPrompt('')
  }

  function handleHistorySelect(item: SearchHistoryItem) {
    pushAnalyticsEvent('chart_history_select', {
      result_count: item.resultCount,
    })
    setResponse(item.response)
    setSelectedResultId(item.response.results[0]?.id ?? null)
    setLastPrompt(item.title)
    setStatus('success')
  }

  return {
    canSearch: Boolean(selectedFile) && status !== 'loading',
    handleComposerSubmit,
    handleDrop,
    handleFileChange,
    handleHistorySelect,
    handleSearch,
    lastPrompt,
    previewUrl,
    response,
    searchHistory,
    searchPrompt,
    selectedFile,
    selectedResult,
    selectedResultId,
    setSearchPrompt,
    setSelectedResultId,
    status,
    clearFile: () => applyFile(undefined),
  }
}

function fileSizeBucket(size: number) {
  if (size < 1024 * 1024) {
    return 'under_1mb'
  }

  if (size < 4 * 1024 * 1024) {
    return '1mb_to_4mb'
  }

  if (size < 8 * 1024 * 1024) {
    return '4mb_to_8mb'
  }

  return 'over_8mb'
}
