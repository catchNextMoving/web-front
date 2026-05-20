import type { ChangeEvent } from 'react'
import { MetricView, SummaryItemView } from '../components/Summary'
import type {
  ChartSearchResponse,
  SearchStatus,
  SimilarPatternResult,
} from '../lib/api/search'
import type { SearchHistoryItem, Translator } from '../types'
import { acceptedImageTypes } from '../types'
import { formatPercent } from '../utils/format'
import styles from './WorkspacePage.module.css'

type WorkspacePageProps = {
  file: File | null
  history: SearchHistoryItem[]
  lastPrompt: string
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  onHistorySelect: (item: SearchHistoryItem) => void
  onNavigateHome: () => void
  onPromptChange: (value: string) => void
  onSubmit: () => void
  prompt: string
  response: ChartSearchResponse | null
  selectedResult: SimilarPatternResult | null
  selectedResultId: string | null
  setSelectedResultId: (id: string) => void
  status: SearchStatus
  t: Translator
}

export function WorkspacePage({
  file,
  history,
  lastPrompt,
  onFileChange,
  onHistorySelect,
  onNavigateHome,
  onPromptChange,
  onSubmit,
  prompt,
  response,
  selectedResult,
  selectedResultId,
  setSelectedResultId,
  status,
  t,
}: WorkspacePageProps) {
  const results = response?.results ?? []
  const canSubmit = Boolean(file) && status !== 'loading'

  return (
    <section className={styles.page}>
      <section className={styles.workspace} id="dashboard">
        <aside className={styles.sidebar} aria-label={t('workspace.history')}>
          <button className={styles.brand} onClick={onNavigateHome} type="button">
            <img src="/catchnexttrading_logo.png" alt={t('app.brand')} />
            <span>{t('app.brand')}</span>
          </button>
          <div className={styles.heading}>
            <span>{t('workspace.history')}</span>
            <button className={styles.compactButton} type="button">
              {t('workspace.newSearch')}
            </button>
          </div>
          <div className={styles.historyList}>
            {history.length === 0 ? <p>{t('workspace.noHistory')}</p> : null}
            {history.map((item) => (
              <button
                className={styles.historyItem}
                key={item.id}
                onClick={() => onHistorySelect(item)}
                type="button"
              >
                <strong>{item.title}</strong>
                <span>{item.fileName}</span>
                <small>
                  {item.createdAt} / {item.resultCount}
                </small>
              </button>
            ))}
          </div>
        </aside>

        <section className={styles.panel} aria-live="polite">
          <div className={styles.header}>
            <div>
              <p className="eyebrow">{t('workspace.title')}</p>
              <h2>{t('workspace.subtitle')}</h2>
            </div>
          </div>

          <div className={styles.stream}>
            {lastPrompt ? (
              <article className={`${styles.message} ${styles.userMessage}`}>
                <span>{t('workspace.userRequest')}</span>
                <p>{lastPrompt}</p>
              </article>
            ) : null}

            <article className={`${styles.message} ${styles.assistantMessage}`}>
              <span>{t('workspace.assistantResult')}</span>
              {status === 'loading' ? <p>{t('search.loading')}</p> : null}
              {status === 'error' ? (
                <>
                  <h3>{t('state.errorTitle')}</h3>
                  <p>{t('state.errorDescription')}</p>
                </>
              ) : null}
              {status !== 'success' || !response ? (
                status !== 'loading' && status !== 'error' ? (
                  <>
                    <h3>{t('workspace.readyTitle')}</h3>
                    <p>{t('workspace.readyDescription')}</p>
                  </>
                ) : null
              ) : (
                <AnalysisResult
                  response={response}
                  results={results}
                  selectedResult={selectedResult}
                  selectedResultId={selectedResultId}
                  setSelectedResultId={setSelectedResultId}
                  t={t}
                />
              )}
            </article>
          </div>

          <form
            className={styles.composer}
            onSubmit={(event) => {
              event.preventDefault()
              onSubmit()
            }}
          >
            <textarea
              onChange={(event) => onPromptChange(event.target.value)}
              placeholder={t('workspace.composerPlaceholder')}
              rows={2}
              value={prompt}
            />
            <div className={styles.composerActions}>
              <label className={styles.attachButton}>
                {t('workspace.attach')}
                <input
                  accept={acceptedImageTypes.join(',')}
                  onChange={onFileChange}
                  type="file"
                />
              </label>
              {file ? (
                <span className={styles.attachedFile}>
                  {t('workspace.currentFile')}: {file.name}
                </span>
              ) : null}
              <button className={styles.sendButton} disabled={!canSubmit} type="submit">
                {t('workspace.send')}
              </button>
            </div>
          </form>
        </section>
      </section>
    </section>
  )
}

function AnalysisResult({
  response,
  results,
  selectedResult,
  selectedResultId,
  setSelectedResultId,
  t,
}: {
  response: ChartSearchResponse
  results: SimilarPatternResult[]
  selectedResult: SimilarPatternResult | null
  selectedResultId: string | null
  setSelectedResultId: (id: string) => void
  t: Translator
}) {
  return (
    <div className={styles.resultGrid}>
      <div className={styles.resultSummary}>
        <div className={styles.summaryList}>
          <SummaryItemView label={t('summary.pattern')} tone="dark" value={response.summary.detectedPattern} />
          <SummaryItemView
            label={t('summary.confidence')}
            tone="dark"
            value={`${Math.round(response.summary.imageConfidence * 100)}%`}
          />
          <SummaryItemView label={t('summary.market')} tone="dark" value={response.summary.market} />
          <SummaryItemView label={t('summary.window')} tone="dark" value={response.summary.comparisonWindow} />
        </div>
        <div className={styles.metricRow}>
          <MetricView label={t('metric.matches')} tone="dark" value={String(results.length)} />
          <MetricView
            label={t('metric.average')}
            tone="dark"
            value={formatPercent(response.summary.averageForwardReturn)}
          />
        </div>
      </div>

      <div className={styles.resultList}>
        {results.map((result) => (
          <button
            className={result.id === selectedResultId ? `${styles.resultItem} ${styles.resultActive}` : styles.resultItem}
            key={result.id}
            onClick={() => setSelectedResultId(result.id)}
            type="button"
          >
            <span>
              <strong>{result.symbol}</strong>
              <small>{result.period}</small>
            </span>
            <span className={styles.score}>{Math.round(result.similarity * 100)}%</span>
          </button>
        ))}
      </div>

      <div className={styles.selectedDetail}>
        {selectedResult ? (
          <>
            <div className={styles.detailTitle}>
              <strong>{selectedResult.symbol}</strong>
              <span>{selectedResult.timeframe}</span>
            </div>
            <div className={styles.summaryListCompact}>
              <SummaryItemView
                label={t('detail.forwardReturn')}
                tone="dark"
                value={formatPercent(selectedResult.forwardReturn)}
              />
              <SummaryItemView
                label={t('detail.maxDrawdown')}
                tone="dark"
                value={formatPercent(selectedResult.maxDrawdown)}
              />
              <SummaryItemView label={t('detail.followThrough')} tone="dark" value={selectedResult.direction} />
            </div>
            <p className={styles.notes}>
              <strong>{t('detail.notes')}</strong>
              {selectedResult.notes}
            </p>
          </>
        ) : (
          <p>{t('detail.select')}</p>
        )}
      </div>
    </div>
  )
}
