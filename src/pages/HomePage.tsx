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

        <BusinessFooter />
      </div>
    </section>
  )
}

const businessInfo = [
  { label: '상호명', value: '캐치넥스트트레이딩' },
  { label: '대표자', value: '심경보' },
  { label: '사업자등록번호', value: '474-10-03212' },
  { label: '통신판매업신고', value: '입력예정' },
  { label: '주소', value: '입력예정' },
  { label: '고객센터', value: '010-5134-2468' },
  { label: '이메일', value: 'wcwdfucode@gmail.com' },
  { label: '개인정보보호책임자', value: '심경보' },
]

function BusinessFooter() {
  return (
    <footer className="business-footer" aria-label="사업자 정보">
      <div className="business-footer-top">
        <strong>Catch Next Trading</strong>
        <nav aria-label="푸터 링크">
          <a href="#terms">이용약관</a>
          <a href="#privacy">개인정보처리방침</a>
          <a href="#support">고객지원</a>
        </nav>
      </div>
      <dl className="business-info-list">
        {businessInfo.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
      <p className="business-disclaimer">
        본 서비스의 시장 데이터와 분석 결과는 투자 참고용이며, 투자 판단의 책임은 이용자에게 있습니다.
      </p>
      <p className="business-copyright">
        © 2026 Catch Next Trading Inc. All rights reserved.
      </p>
    </footer>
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
