import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import {
  GuestSearchApiError,
  initializeGuestSearch,
  submitGuestSearch,
  type GuestSearchResult,
} from '../api/guestChartSearch'
import { useChartAttachment, type UploadFileRejectionReason } from './useChartAttachment'
import { guestSearchErrorMessage } from './guestSearchErrorPresentation'
import type { Translator } from '../../../shared/types'

export function useGuestChartSearch(t: Translator) {
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<GuestSearchResult | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [fileError, setFileError] = useState<UploadFileRejectionReason | null>(null)
  const [retryAt, setRetryAt] = useState(0)
  const [now, setNow] = useState(Date.now)
  const inFlight = useRef<AbortController | null>(null)
  const attachment = useChartAttachment({ onFileRejected: setFileError })

  useEffect(() => () => { inFlight.current?.abort() }, [])

  useEffect(() => {
    if (!retryAt) return

    const timer = window.setInterval(() => {
      const time = Date.now()
      setNow(time)
      if (time >= retryAt) {
        setRetryAt(0)
        window.clearInterval(timer)
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [retryAt])

  function resetFeedback() {
    setResult(null)
    setFileError(null)
    setError(null)
  }

  function clearFile() {
    if (inFlight.current) return
    attachment.clearFile()
    resetFeedback()
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    if (inFlight.current) return
    resetFeedback()
    attachment.handleFileChange(event)
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    if (inFlight.current) return
    resetFeedback()
    attachment.handleDrop(event)
  }

  async function search() {
    if (inFlight.current || !attachment.selectedFile || attachment.isFileAttaching || Date.now() < retryAt) return

    const controller = new AbortController()
    inFlight.current = controller
    setIsLoading(true)
    resetFeedback()
    try {
      const session = await initializeGuestSearch(controller.signal)
      if (attachment.selectedFile.size > session.maxImageBytes) {
        throw new GuestSearchApiError({
          code: 'INVALID_REQUEST',
          message: 'Image exceeds server limit',
          status: 400,
        })
      }
      const response = await submitGuestSearch(attachment.selectedFile, session, controller.signal)
      if (!controller.signal.aborted) setResult(response)
    } catch (reason) {
      if (!controller.signal.aborted) {
        setError(reason)
        if (reason instanceof GuestSearchApiError && reason.retryAfterSeconds) {
          const time = Date.now()
          setNow(time)
          setRetryAt(time + reason.retryAfterSeconds * 1000)
        }
      }
    } finally {
      if (!controller.signal.aborted) setIsLoading(false)
      if (inFlight.current === controller) inFlight.current = null
    }
  }

  const errorMessage = fileError
    ? t(fileError === 'invalidType' ? 'upload.errorInvalidType' : 'upload.errorFileTooLarge')
    : error ? guestSearchErrorMessage(error, t) : null
  const remainingSeconds = Math.max(0, Math.ceil((retryAt - now) / 1000))

  return {
    ...attachment,
    canSearch: Boolean(attachment.selectedFile) && !attachment.isFileAttaching && !isLoading && remainingSeconds === 0,
    clearFile,
    errorMessage,
    handleDrop,
    handleFileChange,
    isLoading,
    remainingSeconds,
    result,
    search,
  }
}
