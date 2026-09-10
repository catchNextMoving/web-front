import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent, ClipboardEvent, DragEvent } from 'react'
import { pushAnalyticsEvent } from '../../../shared/lib/analytics'
import { acceptedImageTypes, maxImageFileBytes } from './chartImagePolicy.ts'

export type UploadFileRejectionReason = 'fileTooLarge' | 'invalidType'

type UseChartAttachmentOptions = {
  onFileRejected: (reason: UploadFileRejectionReason) => void
}

export function useChartAttachment({ onFileRejected }: UseChartAttachmentOptions) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isFileAttaching, setIsFileAttaching] = useState(false)
  const attachRequestIdRef = useRef(0)
  const previewUrlRef = useRef<string | null>(null)

  const clearFile = useCallback(() => {
    attachRequestIdRef.current += 1

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }

    setIsFileAttaching(false)
    setSelectedFile(null)
    setPreviewUrl(null)
  }, [])

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    }
  }, [])

  function applyFile(file: File | undefined) {
    if (!file) {
      clearFile()
      return
    }

    const rejectionReason = getUploadFileRejectionReason(file)

    if (rejectionReason) {
      clearFile()
      onFileRejected(rejectionReason)
      return
    }

    attachRequestIdRef.current += 1
    const attachRequestId = attachRequestIdRef.current

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }

    setIsFileAttaching(true)
    const nextPreviewUrl = URL.createObjectURL(file)
    previewUrlRef.current = nextPreviewUrl
    pushAnalyticsEvent('chart_image_selected', {
      file_size_bucket: fileSizeBucket(file.size),
      file_type: file.type || 'unknown',
    })
    setSelectedFile(file)
    setPreviewUrl(nextPreviewUrl)

    void waitForImageReady(nextPreviewUrl).finally(() => {
      if (attachRequestIdRef.current === attachRequestId) {
        setIsFileAttaching(false)
      }
    })
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    applyFile(event.target.files?.[0])
    event.target.value = ''
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    applyFile(event.dataTransfer.files[0])
  }

  function handlePaste(event: ClipboardEvent<HTMLElement>) {
    const image = Array.from(event.clipboardData.items)
      .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .find((file): file is File => file !== null)
      ?? Array.from(event.clipboardData.files).find((file) => file.type.startsWith('image/'))

    // Leave text, links, and other clipboard content to the focused input.
    if (!image) return

    event.preventDefault()
    applyFile(image)
  }

  return {
    clearFile,
    handleDrop,
    handleFileChange,
    handlePaste,
    isFileAttaching,
    previewUrl,
    selectedFile,
  }
}

function getUploadFileRejectionReason(file: File): UploadFileRejectionReason | null {
  if (!acceptedImageTypes.includes(file.type as (typeof acceptedImageTypes)[number])) {
    return 'invalidType'
  }

  if (file.size > maxImageFileBytes) {
    return 'fileTooLarge'
  }

  return null
}

function waitForImageReady(url: string) {
  return new Promise<void>((resolve) => {
    const image = new Image()

    image.onload = () => {
      if (typeof image.decode !== 'function') {
        resolve()
        return
      }

      void image.decode().then(resolve, resolve)
    }
    image.onerror = () => resolve()
    image.src = url
  })
}

export function fileSizeBucket(size: number) {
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
