import {
  readChartSearchNeedsInput,
  readResultSet,
  readString,
} from '../../search/model'
import { getChartSearchFailureMessage } from '../model/workspaceSearchErrorPresentation'
import { getWorkspaceNeedsInputPresentation } from '../model/workspaceNeedsInputPresentation'
import type { Translator } from '../../../shared/types'
import styles from './Workspace.module.css'
import { SearchResults } from '../../search/ui'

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
  const needsInput = readChartSearchNeedsInput(contentJson)

  if (normalizedStatus === 'RUNNING') {
    return null
  }

  if (needsInput) {
    const presentation = getWorkspaceNeedsInputPresentation(needsInput, t)
    if (presentation.kind === 'image-replacement') {
      return (
        <SearchProgressState
          message={presentation.description}
          title={presentation.title}
        />
      )
    }

    return (
      <div className={styles.searchState}>
        <strong>{presentation.title}</strong>
        <p>{presentation.description}</p>
        {presentation.missingFieldLabels.length > 0 ? (
          <div className={styles.missingFields}>
            <small>{t('workspace.results.missingFields')}</small>
            <ul>
              {presentation.missingFieldLabels.map((field) => <li key={field}>{field}</li>)}
            </ul>
          </div>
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

  return <SearchResults resultSet={resultSet} t={t} />
}
