import { Link } from 'react-router-dom'
import { candidateListingDisplayName, chartTargetKey, chartTargetPath, formatScore } from '../model/chartSearchPresentation'
import type { ChartSearchResultSet } from '../model/chartSearchResponse'
import type { Translator } from '../../../shared/types'
import { SearchResultCard } from './SearchResultCard'
import styles from './SearchResults.module.css'

export function SearchResults({ resultSet, t }: { resultSet: ChartSearchResultSet; t: Translator }) {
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
            t={t}
          />
        ))}
      </div>
      {listResults.length > 0 ? (
        <details className={styles.resultDetails} data-timeline-detail="results">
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
