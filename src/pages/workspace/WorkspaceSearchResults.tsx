import { Link } from 'react-router-dom'
import {
  candidateListingDisplayName,
  chartTargetKey,
  chartTargetPath,
  formatScore,
} from '../../features/search/chartSearchPresentation'
import { getChartSearchFailureMessage } from '../../features/search/chartSearchErrorPresentation'
import { isImageReplacementRequired } from '../../features/search/chartSearchImageReplacement'
import { readResultSet } from '../../features/search/chartSearchResponse'
import {
  readString,
  readStringList,
} from '../../features/search/searchResponseParsing'
import type { Translator } from '../../types'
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

  if (normalizedStatus === 'RUNNING') {
    return null
  }

  if (normalizedStatus === 'NEEDS_INPUT' || normalizedStatus === 'NEEDS_CLARIFICATION') {
    if (isImageReplacementRequired(contentJson)) {
      return (
        <SearchProgressState
          message={t('workspace.results.imageReplacementDescription')}
          title={t('workspace.results.imageReplacement')}
        />
      )
    }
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
        message={message ?? t('workspace.results.emptyDescription')}
        title={t('workspace.results.empty')}
      />
    )
  }

  if (normalizedStatus === 'FAILED' || normalizedStatus === 'INVALID_REQUEST') {
    return (
      <SearchProgressState
        isError
        message={getChartSearchFailureMessage(contentJson.errorCode ?? normalizedStatus, t)}
        title={t('workspace.results.failed')}
      />
    )
  }

  return <SearchResultRenderer contentJson={contentJson} t={t} />
}

function SearchProgressState({
  isError = false,
  message,
  title,
}: {
  isError?: boolean
  message: string | null
  title: string
}) {
  return (
    <div
      className={[
        styles.searchState,
        isError ? styles.searchStateError : '',
      ].filter(Boolean).join(' ')}
    >
      <div className={styles.searchStateHeader}>
        <strong>{title}</strong>
      </div>
      {message ? <p>{message}</p> : null}
    </div>
  )
}

function SearchResultRenderer({
  contentJson,
  t,
}: {
  contentJson: Record<string, unknown>
  t: Translator
}) {
  const resultSet = readResultSet(contentJson)

  if (!resultSet) {
    return null
  }

  if (resultSet.status === 'not_found' || resultSet.resultCount === 0 || resultSet.results.length === 0) {
    return (
      <SearchProgressState
        message={t('workspace.results.emptyDescription')}
        title={t('workspace.results.empty')}
      />
    )
  }

  const previewLimit = Math.min(resultSet.chartPreviewLimit, 4, resultSet.results.length)
  const previewResults = resultSet.results.slice(0, previewLimit)
  const listResults = resultSet.results.slice(previewLimit)

  return (
    <div className={styles.searchResults}>
      <div className={styles.searchResultHeader}>
        <strong>{t('workspace.results.title')}</strong>
        <span>
          {resultSet.resultCount} {t('workspace.results.countSuffix')}
        </span>
      </div>
      <div className={styles.previewGrid}>
        {previewResults.map((result) => (
          <SearchResultCard
            key={`${result.rank}:${chartTargetKey(result.chartTarget)}`}
            result={result}
          />
        ))}
      </div>
      {listResults.length > 0 ? (
        <details className={styles.resultDetails}>
          <summary>{t('workspace.results.more')}</summary>
          <div className={styles.textResultList}>
            {listResults.map((result) => (
              <Link
                className={styles.textResultItem}
                key={`${result.rank}:${chartTargetKey(result.chartTarget)}`}
                to={chartTargetPath(result.chartTarget)}
              >
                <strong>#{result.rank}</strong>
                <span>{candidateListingDisplayName(result.candidateListing)}</span>
                <small>
                  {result.candidateListing.symbol} · {result.chartTarget.timeframe} / {formatScore(result.similarityScore)}
                </small>
              </Link>
            ))}
          </div>
        </details>
      ) : null}
    </div>
  )
}
