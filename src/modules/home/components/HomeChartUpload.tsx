import type { DragEvent, RefObject } from 'react'
import type { FileChangeHandler, Translator } from '../../../shared/types'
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

        <label
          className={previewUrl ? `${styles.dropzone} ${styles.hasPreview}` : styles.dropzone}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => { if (isLoading) event.preventDefault(); else onDrop(event) }}
        >
          {previewUrl ? (
            <img src={previewUrl} alt="" />
          ) : (
            <span className={styles.uploadIcon} aria-hidden="true" />
          )}
          <span>
            {t('upload.drop')} <strong>{t('upload.browse')}</strong>
          </span>
          <small>{file ? `${t('upload.selected')}: ${file.name}` : t('upload.requirement')}</small>
          <input
            ref={inputRef}
            aria-label={t('upload.browse')}
            disabled={isLoading}
            accept={acceptedImageTypes.join(',')}
            onChange={onFileChange}
            type="file"
          />
        </label>

        <button
          className={styles.primaryButton}
          disabled={!canSearch}
          aria-live="polite"
          onClick={onSearch}
          type="button"
        >
          {isLoading ? t('search.loading') : t('search.cta')}
        </button>
      </form>
      <p className={styles.cleanChartHint}>
        <span className={styles.cleanChartHintContent}>
          <span aria-hidden="true">ⓘ</span>
          {t('upload.cleanChartHint')}
        </span>
      </p>
    </div>
  )
}
