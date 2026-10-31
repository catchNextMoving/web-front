import { lazy, Suspense, type RefObject } from 'react'
import { useGuestChartSearchState } from '../../search/hooks'
import type { Translator } from '../../../shared/types'
import { HomeChartUpload } from './HomeChartUpload'
import styles from './GuestChartSearchPanel.module.css'

const GuestSearchResults = lazy(() => import('./GuestSearchResults')
  .then(({ GuestSearchResults }) => ({ default: GuestSearchResults })))

type GuestChartSearchPanelProps = {
  inputRef: RefObject<HTMLInputElement | null>
  t: Translator
}

export function GuestChartSearchPanel({ inputRef, t }: GuestChartSearchPanelProps) {
  const search = useGuestChartSearchState()
  const result = search.result

  return (
    <div className={styles.panel}>
      <HomeChartUpload
        inputRef={inputRef}
        canSearch={search.canSearch}
        file={search.selectedFile}
        onDrop={search.handleDrop}
        onFileChange={search.handleFileChange}
        onRemove={search.clearFile}
        onSearch={() => { void search.search() }}
        previewUrl={search.previewUrl}
        status={search.isLoading ? 'loading' : 'idle'}
        t={t}
      />
      <p className={styles.notice}>{t('guestSearch.limitNotice')}</p>
      {search.errorMessage || search.remainingSeconds > 0 ? (
        <div className={styles.error} role="alert">
          {search.errorMessage ? <p>{search.errorMessage}</p> : null}
          {search.remainingSeconds > 0 ? (
            <p>{t('guestSearch.retryAfter')} {Math.ceil(search.remainingSeconds / 60)} {t('guestSearch.minutes')}</p>
          ) : null}
        </div>
      ) : null}
      {result ? (
        <Suspense fallback={<p role="status">{t('app.routeLoading')}</p>}>
          <GuestSearchResults result={result} t={t} />
        </Suspense>
      ) : null}
    </div>
  )
}
