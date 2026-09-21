import { useCallback, useEffect, useState } from 'react'
import { ApiResponseError } from '../../../shared/api/request.ts'
import { tradingJournalClient } from '../api/client.ts'
import type { JournalEpisodeDetail, JournalEpisodeUpdate } from '../api/tradingJournal.ts'
import type { JournalEpisodeMutationFeedback, JournalLoadStatus } from './useTradingJournalOverview.ts'

export function useTradingJournalDetail(id: string) {
  const [detail, setDetail] = useState<JournalEpisodeDetail | null>(null)
  const [status, setStatus] = useState<JournalLoadStatus>('loading')
  const [noteStatus, setNoteStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle')
  const [episodeMutationFeedback, setEpisodeMutationFeedback] = useState<JournalEpisodeMutationFeedback>(null)
  const [episodeMutationPending, setEpisodeMutationPending] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    void tradingJournalClient.getEpisode(id, controller.signal).then((value) => {
      setDetail(value)
      setStatus('success')
      setNoteStatus('idle')
    }).catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setStatus('error')
    })
    return () => controller.abort()
  }, [id, reloadKey])

  const saveNote = useCallback(async (note: string) => {
    setNoteStatus('saving')
    try {
      await tradingJournalClient.saveNote(id, note)
      setDetail((current) => current ? { ...current, note } : current)
      setNoteStatus('success')
      return true
    } catch {
      setNoteStatus('error')
      return false
    }
  }, [id])

  const updateEpisode = useCallback(async (input: JournalEpisodeUpdate) => {
    if (episodeMutationPending || !detail) return false
    const previous = { hidden: detail.hidden, important: detail.important }
    setEpisodeMutationFeedback(null)
    setEpisodeMutationPending(true)
    setDetail((current) => current ? { ...current, ...input } : current)
    try {
      const result = await tradingJournalClient.updateEpisode(id, input)
      setDetail((current) => current ? {
        ...current,
        hidden: result.hidden,
        important: result.important,
      } : current)
      setEpisodeMutationFeedback('success')
      return true
    } catch (error) {
      setDetail((current) => current ? { ...current, ...previous } : current)
      setEpisodeMutationFeedback(error instanceof ApiResponseError
        && error.code === 'TRADING_IMPORTANT_EPISODE_LIMIT_EXCEEDED' ? 'limit' : 'error')
      return false
    } finally {
      setEpisodeMutationPending(false)
    }
  }, [detail, episodeMutationPending, id])

  return {
    detail,
    episodeMutationFeedback,
    episodeMutationPending,
    noteStatus,
    reload: () => {
      setDetail(null)
      setStatus('loading')
      setReloadKey((value) => value + 1)
    },
    saveNote,
    status,
    updateEpisode,
  }
}
