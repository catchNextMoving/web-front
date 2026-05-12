import type { DragEvent } from 'react'
import { AppHeader } from '../components/AppHeader'
import type { AuthUser } from '../lib/api/auth'
import type { SearchStatus } from '../lib/api/search'
import type { FileChangeHandler, Page, Translator } from '../types'
import { acceptedImageTypes } from '../types'
import type { Locale } from '../i18n/messages'

type HomePageProps = {
  canSearch: boolean
  file: File | null
  locale: Locale
  onDrop: (event: DragEvent<HTMLLabelElement>) => void
  onFileChange: FileChangeHandler
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onNavigate: (page: Page) => void
  onRemoveFile: () => void
  onSearch: () => void
  previewUrl: string | null
  status: SearchStatus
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
  onNavigate,
  onRemoveFile,
  onSearch,
  previewUrl,
  status,
  t,
  user,
}: HomePageProps) {
  return (
    <section className="hero-frame">
      <div className="hero-inner">
        <AppHeader
          locale={locale}
          onGoogleLogin={onGoogleLogin}
          onLocaleChange={onLocaleChange}
          onLogout={onLogout}
          onNavigate={onNavigate}
          t={t}
          user={user}
        />

        <div className="hero-section" id="product">
          <div className="hero-copy">
            <p className="eyebrow">{t('home.slogan')}</p>
            <h1>{t('app.title')}</h1>
            <p>{t('app.description')}</p>
          </div>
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
      </div>
    </section>
  )
}

type UploadProps = {
  canSearch: boolean
  file: File | null
  onDrop: (event: DragEvent<HTMLLabelElement>) => void
  onFileChange: FileChangeHandler
  onRemove: () => void
  onSearch: () => void
  previewUrl: string | null
  status: SearchStatus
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
    <form className="upload-panel" onSubmit={(event) => event.preventDefault()}>
      <div className="panel-heading">
        <div>
          <h2>{t('upload.title')}</h2>
          <p>{t('upload.description')}</p>
        </div>
        {file ? (
          <button className="ghost-button" type="button" onClick={onRemove}>
            {t('upload.remove')}
          </button>
        ) : null}
      </div>

      <label
        className={previewUrl ? 'dropzone has-preview' : 'dropzone'}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
      >
        {previewUrl ? (
          <img src={previewUrl} alt="" />
        ) : (
          <span className="upload-icon" aria-hidden="true" />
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
        className="primary-button"
        disabled={!canSearch}
        onClick={onSearch}
        type="button"
      >
        {isLoading ? t('search.loading') : t('search.cta')}
      </button>
    </form>
  )
}
