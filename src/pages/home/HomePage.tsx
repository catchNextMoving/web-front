import type { DragEvent } from 'react'
import { AppHeader } from '../../components/AppHeader'
import { BusinessFooter } from '../../components/BusinessFooter'
import { HomeSearchMotion } from '../../features/home/components/HomeSearchMotion'
import type { ChatFlowStatus } from '../../features/search/useChartSearchFlow'
import type { AuthUser } from '../../lib/api/auth'
import type { FileChangeHandler, Translator } from '../../types'
import { acceptedImageTypes } from '../../types'
import type { Locale } from '../../i18n/messages'
import styles from './HomePage.module.css'

type HomePageProps = {
  canSearch: boolean
  file: File | null
  locale: Locale
  onDrop: (event: DragEvent<HTMLElement>) => void
  onFileChange: FileChangeHandler
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onRemoveFile: () => void
  onSearch: () => void
  onWorkspaceClick: () => void
  previewUrl: string | null
  status: ChatFlowStatus
  t: Translator
  user: AuthUser | null
}

export function HomePage({
  canSearch,
  file,
  locale,
  onDrop,
  onFileChange,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onRemoveFile,
  onSearch,
  onWorkspaceClick,
  previewUrl,
  status,
  t,
  user,
}: HomePageProps) {
  return (
    <section className={`${styles.frame} ${locale === 'en' ? styles.english : styles.korean}`}>
      <div className={styles.inner}>
        <AppHeader
          locale={locale}
          onGoogleLogin={onGoogleLogin}
          onLocaleChange={onLocaleChange}
          onLogout={onLogout}
          onWorkspaceClick={onWorkspaceClick}
          t={t}
          user={user}
        />

        <div className={styles.section} id="product">
          <div className={styles.copy}>
            <p className="eyebrow">{t('home.slogan')}</p>
            <h1>{t('app.title')}</h1>
            <p>{t('app.description')}</p>
          </div>
          <HomeSearchMotion t={t} />
          <ChartUpload
            canSearch={canSearch}
            file={file}
            onDrop={onDrop}
            onFileChange={onFileChange}
            onRemove={onRemoveFile}
            onSearch={onSearch}
            previewUrl={previewUrl}
            status={status}
            t={t}
          />
        </div>

        <BusinessFooter t={t} />
      </div>
    </section>
  )
}

type UploadProps = {
  canSearch: boolean
  file: File | null
  onDrop: (event: DragEvent<HTMLElement>) => void
  onFileChange: FileChangeHandler
  onRemove: () => void
  onSearch: () => void
  previewUrl: string | null
  status: ChatFlowStatus
  t: Translator
}

function ChartUpload({
  canSearch,
  file,
  onDrop,
  onFileChange,
  onRemove,
  onSearch,
  previewUrl,
  status,
  t,
}: UploadProps) {
  const isLoading = status === 'loading'

  return (
    <div className={styles.uploadArea}>
      <form className={styles.uploadPanel} onSubmit={(event) => event.preventDefault()}>
        <div className={styles.panelHeading}>
          <div>
            <h2>{t('upload.title')}</h2>
            <p>{t('upload.description')}</p>
          </div>
          {file ? (
            <button className={styles.ghostButton} type="button" onClick={onRemove}>
              {t('upload.remove')}
            </button>
          ) : null}
        </div>

        <label
          className={previewUrl ? `${styles.dropzone} ${styles.hasPreview}` : styles.dropzone}
          onDragOver={(event) => event.preventDefault()}
          onDrop={onDrop}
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
            accept={acceptedImageTypes.join(',')}
            onChange={onFileChange}
            type="file"
          />
        </label>

        <button
          className={styles.primaryButton}
          disabled={!canSearch}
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
