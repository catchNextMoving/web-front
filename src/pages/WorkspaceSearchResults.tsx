import { Link } from 'react-router-dom'
import {
  chartTargetPath,
  formatScore,
  readInputPattern,
  readResultSet,
  readString,
  readStringList,
  type ChartInputPattern,
} from '../features/search/chartSearchResponse'
import type { Translator } from '../types'
import { InputPatternCard } from './WorkspaceInputPatternCard'
import styles from './WorkspacePage.module.css'
import { SearchResultCard } from './WorkspaceSearchResultCard'

export function AssistantSearchContent({
  contentJson,
  t,
}: {
  contentJson: Record<string, unknown>
  t: Translator
}) {
  const status = readString(contentJson.status)
  const normalizedStatus = status?.toUpperCase()
  const message = readString(contentJson.message)
  const inputPattern = readInputPattern(contentJson)

  if (normalizedStatus === 'RUNNING') {
    return (
      <SearchProgressState
        inputPattern={inputPattern}
        message={message}
        title={inputPattern ? t('workspace.results.searchingAfterPattern') : t('workspace.results.running')}
        t={t}
      />
    )
  }

  if (normalizedStatus === 'NEEDS_INPUT' || normalizedStatus === 'NEEDS_CLARIFICATION') {
    const missingFields = readStringList(contentJson.missingFields) ?? readStringList(contentJson.missing_fields) ?? []
    const missingFieldText = missingFields.length > 0 ? missingFields.join(', ') : null
    const description = readString(contentJson.errorMessage) ?? message ?? t('workspace.results.needsInputDescription')

    return (
      <div className={styles.searchState}>
        <strong>{t('workspace.results.needsInput')}</strong>
        <p>{description}</p>
        {missingFieldText ? (
          <small>
            {t('workspace.results.missingFields')}: {missingFieldText}
          </small>
        ) : null}
      </div>
    )
  }

  if (normalizedStatus === 'NOT_FOUND') {
    return (
      <SearchProgressState
        inputPattern={inputPattern}
        message={message ?? t('workspace.results.emptyDescription')}
        title={t('workspace.results.empty')}
        t={t}
      />
    )
  }

  if (normalizedStatus === 'FAILED' || normalizedStatus === 'INVALID_REQUEST') {
    return (
      <SearchProgressState
        inputPattern={inputPattern}
        isError
        message={readString(contentJson.errorMessage) ?? message ?? t('workspace.results.failedDescription')}
        title={t('workspace.results.failed')}
        t={t}
      />
    )
  }

  return <SearchResultRenderer contentJson={contentJson} inputPattern={inputPattern} t={t} />
}

function SearchProgressState({
  inputPattern,
  isError = false,
  message,
  title,
  t,
}: {
  inputPattern: ChartInputPattern | null
  isError?: boolean
  message: string | null
  title: string
  t: Translator
}) {
  return (
    <>
      {inputPattern ? <InputPatternCard pattern={inputPattern} t={t} /> : null}
      <div className={isError ? `${styles.searchState} ${styles.searchStateError}` : styles.searchState}>
        <strong>{title}</strong>
        {message ? <p>{message}</p> : null}
      </div>
    </>
  )
}

function SearchResultRenderer({
  contentJson,
  inputPattern,
  t,
}: {
  contentJson: Record<string, unknown>
  inputPattern: ChartInputPattern | null
  t: Translator
}) {
  const resultSet = readResultSet(contentJson)

  if (!resultSet) {
    return inputPattern ? <InputPatternCard pattern={inputPattern} t={t} /> : null
  }

  if (resultSet.status === 'not_found' || resultSet.resultCount === 0 || resultSet.results.length === 0) {
    return (
      <SearchProgressState
        inputPattern={inputPattern}
        message={t('workspace.results.emptyDescription')}
        title={t('workspace.results.empty')}
        t={t}
      />
    )
  }

  const previewLimit = Math.max(0, resultSet.chartPreviewLimit || 4)
  const previewResults = resultSet.results.slice(0, previewLimit)
  const listResults = resultSet.results.slice(previewLimit)

  return (
    <>
      {inputPattern ? <InputPatternCard pattern={inputPattern} t={t} /> : null}
      <div className={styles.searchResults}>
        <div className={styles.searchResultHeader}>
          <strong>{t('workspace.results.title')}</strong>
          <span>
            {resultSet.resultCount} {t('workspace.results.countSuffix')}
          </span>
        </div>
        <div className={styles.previewGrid}>
          {previewResults.map((result) => (
            <SearchResultCard key={`${result.rank}-${result.chartTarget.listingId}`} result={result} />
          ))}
        </div>
        {listResults.length > 0 ? (
          <details className={styles.resultDetails}>
            <summary>{t('workspace.results.more')}</summary>
            <div className={styles.textResultList}>
              {listResults.map((result) => (
                <Link className={styles.textResultItem} key={result.rank} to={chartTargetPath(result.chartTarget)}>
                  <strong>#{result.rank}</strong>
                  <span>{result.market.displayName || result.market.symbol}</span>
                  <small>
                    {result.market.timeframe} / {formatScore(result.similarityScore)}
                  </small>
                </Link>
              ))}
            </div>
          </details>
        ) : null}
      </div>
    </>
  )
}
