import { useCallback, useEffect, useState } from 'react'
import { tradingJournalClient } from '../api/client.ts'
import type { JournalEpisodeDetail } from '../api/tradingJournal.ts'
import type { JournalLoadStatus } from './useTradingJournalOverview.ts'

export function useTradingJournalDetail(id: string) {
  const [detail, setDetail] = useState<JournalEpisodeDetail | null>(null)
  const [status, setStatus] = useState<JournalLoadStatus>('loading')
  const [noteStatus, setNoteStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle')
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

  return {
    detail,
    noteStatus,
    reload: () => {
      setDetail(null)
      setStatus('loading')
      setReloadKey((value) => value + 1)
    },
    saveNote,
    status,
  }
}
