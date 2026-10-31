import { useCallback, useId, useRef, useState, type DragEvent, type RefObject } from 'react'
import type { FileChangeHandler, Translator } from '../../../shared/types'
import { ImagePreviewDialog } from '../../../shared/ui/ImagePreviewDialog'
import { acceptedImageTypes } from '../../search/model'
import styles from '../pages/HomePage.module.css'

type HomeChartUploadProps = {
  inputRef: RefObject<HTMLInputElement | null>
  canSearch: boolean
  file: File | null
  onDrop: (event: DragEvent<HTMLElement>) => void
  onFileChange: FileChangeHandler
  onRemove: () => void
  onSearch: () => void
  previewUrl: string | null
  status: 'idle' | 'loading' | 'success' | 'error'
  t: Translator
}

export function HomeChartUpload({
  inputRef,
  canSearch,
  file,
  onDrop,
  onFileChange,
  onRemove,
  onSearch,
  previewUrl,
  status,
  t,
}: HomeChartUploadProps) {
  const isLoading = status === 'loading'
  const inputId = useId()
  const dragDepth = useRef(0)
  const [isDragging, setIsDragging] = useState(false)
  const [enlargedPreviewUrl, setEnlargedPreviewUrl] = useState<string | null>(null)
  const closeImagePreview = useCallback(() => setEnlargedPreviewUrl(null), [])
  const isDragActive = isDragging && !isLoading

  function handleDragEnter(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    if (isLoading || !event.dataTransfer.types.includes('Files')) return
    dragDepth.current += 1
    setIsDragging(true)
  }

  function handleDragLeave(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setIsDragging(false)
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    dragDepth.current = 0
    setIsDragging(false)
    if (!isLoading) onDrop(event)
  }

  return (
    <div className={styles.uploadArea}>
      <form className={styles.uploadPanel} aria-busy={isLoading} onSubmit={(event) => event.preventDefault()}>
        <div className={styles.panelHeading}>
          <div>
            <h2>{t('upload.title')}</h2>
            <p>{t('upload.description')}</p>
          </div>
          {file ? (
            <button className={styles.ghostButton} type="button" disabled={isLoading} onClick={onRemove}>
              {t('upload.remove')}
            </button>
          ) : null}
        </div>

        <div
          className={[styles.dropzone, previewUrl ? styles.hasPreview : '', isDragActive ? styles.dragActive : ''].filter(Boolean).join(' ')}
          data-upload-disabled={isLoading}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={(event) => {
            event.preventDefault()
            event.dataTransfer.dropEffect = isLoading ? 'none' : 'copy'
          }}
          onDrop={handleDrop}
        >
          {previewUrl ? (
            <button
              aria-label={t('upload.preview.open')}
              className={styles.previewButton}
              onClick={() => setEnlargedPreviewUrl(previewUrl)}
              title={t('upload.preview.open')}
              type="button"
            >
              <img src={previewUrl} alt={file?.name ?? t('upload.title')} draggable={false} />
            </button>
          ) : (
            <label className={styles.uploadIcon} htmlFor={inputId} aria-hidden="true" />
          )}
          <label className={styles.uploadLabel} aria-disabled={isLoading}>
            <span>
              {t('upload.drop')} <strong>{t('upload.browse')}</strong>
            </span>
            <small>{file ? `${t('upload.selected')}: ${file.name}` : t('upload.requirement')}</small>
            <input
              id={inputId}
              ref={inputRef}
              aria-label={t('upload.browse')}
              disabled={isLoading}
              accept={acceptedImageTypes.join(',')}
              onChange={(event) => { if (!isLoading) onFileChange(event) }}
              type="file"
            />
          </label>
        </div>

        <button
          className={styles.primaryButton}
          disabled={isLoading || !canSearch}
          aria-busy={isLoading}
          aria-live="polite"
          onClick={onSearch}
          type="button"
        >
          {isLoading ? <span className={styles.loadingSpinner} aria-hidden="true" /> : null}
          {isLoading ? t('search.loading') : t('search.cta')}
        </button>
      </form>
      <p className={styles.cleanChartHint}>
        <span className={styles.cleanChartHintContent}>
          <span aria-hidden="true">ⓘ</span>
          {t('upload.cleanChartHint')}
        </span>
      </p>
      {previewUrl && enlargedPreviewUrl === previewUrl ? (
        <ImagePreviewDialog
          alt={file?.name ?? t('upload.title')}
          closeLabel={t('upload.preview.close')}
          onClose={closeImagePreview}
          src={previewUrl}
          title={t('upload.preview.title')}
        />
      ) : null}
    </div>
  )
}
