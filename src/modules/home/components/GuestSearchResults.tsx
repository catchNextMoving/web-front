import type { GuestSearchResult } from '../../search/api'
import { InputPatternCard, SearchResults } from '../../search/ui'
import type { Translator } from '../../../shared/types'
import styles from './GuestChartSearchPanel.module.css'

type GuestSearchResultsProps = {
  result: GuestSearchResult
  t: Translator
}

export function GuestSearchResults({ result, t }: GuestSearchResultsProps) {
  return (
    <section className={styles.results} aria-label={t('workspace.results.title')}>
      <p className={styles.notice}>{t('guestSearch.memoryNotice')}</p>
      {result.inputPattern ? <InputPatternCard pattern={result.inputPattern} t={t} /> : null}
      {result.status === 'SUCCEEDED' && result.resultSet ? (
        <SearchResults resultSet={result.resultSet} t={t} />
      ) : null}
      {result.status === 'NOT_FOUND' ? (
        <div role="status">
          <h2>{t('workspace.results.empty')}</h2>
          <p>{t('workspace.results.emptyDescription')}</p>
        </div>
      ) : null}
      {result.status === 'NEEDS_INPUT' ? (
        <div role="status">
          <h2>{t('guestSearch.needsInputTitle')}</h2>
          <p>{t('guestSearch.needsInput')}</p>
        </div>
      ) : null}
      {result.warnings.length > 0 && result.status === 'SUCCEEDED' ? (
        <p className={styles.notice}>{t('guestSearch.warning')}</p>
      ) : null}
    </section>
  )
}
