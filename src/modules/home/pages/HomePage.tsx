import { useRef, type DragEvent, type MouseEvent } from 'react'
import { HomeLandingStory } from '../components/HomeLandingStory'
import { AppHeader, BusinessFooter, ProductLandingSwitch } from '../../shell/ui'
import { HomeSearchMotion } from '../components/HomeSearchMotion'
import type { WorkspaceFlowStatus } from '../../workspace/model'
import type { AuthUser } from '../../auth/api'
import type { FileChangeHandler, Translator } from '../../../shared/types'
import { HomeChartUpload } from '../components/HomeChartUpload'
import { GuestChartSearchPanel } from '../components/GuestChartSearchPanel'
import type { Locale } from '../../../shared/i18n/schema'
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
  status: WorkspaceFlowStatus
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
  const uploadInputRef = useRef<HTMLInputElement>(null)

  function exploreStory(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const story = document.getElementById('why-history')
    if (!story) return
    event.preventDefault()
    story.focus({ preventScroll: true })
    story.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    })
  }

  function returnToUpload() {
    const input = uploadInputRef.current
    if (!input) return
    input.focus({ preventScroll: true })
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  return (
    <section className={`${styles.frame} ${locale === 'en' ? styles.english : styles.korean}`}>
      <div className={styles.hero}>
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
          <ProductLandingSwitch active="chartSearch" t={t} />

          <div className={styles.section} id="product">
            <div className={styles.copy}>
              <p className="eyebrow">{t('home.slogan')}</p>
              <h1>{t('app.title')}</h1>
              <p>{t('app.description')}</p>
            </div>
            <HomeSearchMotion t={t} />
            {user ? <HomeChartUpload
              inputRef={uploadInputRef}
              canSearch={canSearch}
              file={file}
              onDrop={onDrop}
              onFileChange={onFileChange}
              onRemove={onRemoveFile}
              onSearch={onSearch}
              previewUrl={previewUrl}
              status={status}
              t={t}
            /> : <GuestChartSearchPanel inputRef={uploadInputRef} t={t} />}
            <a className={styles.storyLink} href="#why-history" onClick={exploreStory}>
              {t('home.story.explore')}
              <svg aria-hidden="true" width="18" height="26" viewBox="0 0 20 28" fill="none">
                <path d="M10 2v22m-6-6 6 6 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          </div>
        </div>
      </div>
      <div className={styles.storySeam} aria-hidden="true" />
      <HomeLandingStory onReturnToUpload={returnToUpload} t={t} />
      <div className={styles.footerInner}>
        <BusinessFooter t={t} />
      </div>
    </section>
  )
}
