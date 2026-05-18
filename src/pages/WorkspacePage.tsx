import type { ChangeEvent } from 'react'
import { Metric, SummaryItem } from '../components/Summary'
import type {
  ChartSearchResponse,
  SearchStatus,
  SimilarPatternResult,
} from '../lib/api/search'
import type { SearchHistoryItem, Translator } from '../types'
import { acceptedImageTypes } from '../types'
import { formatPercent } from '../utils/format'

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
    <section className="workspace-page">
      <section className="analysis-workspace app-shell" id="dashboard">
        <aside className="history-sidebar" aria-label={t('workspace.history')}>
          <button className="workspace-brand" onClick={onNavigateHome} type="button">
            <img src="/catchnexttrading_logo.png" alt={t('app.brand')} />
            <span>{t('app.brand')}</span>
          </button>
          <div className="workspace-heading">
            <span>{t('workspace.history')}</span>
            <button className="compact-button" type="button">
              {t('workspace.newSearch')}
            </button>
          </div>
          <div className="history-list">
            {history.length === 0 ? <p>{t('workspace.noHistory')}</p> : null}
            {history.map((item) => (
              <button
                className="history-item"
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

        <section className="analysis-panel" aria-live="polite">
          <div className="analysis-header">
            <div>
              <p className="eyebrow">{t('workspace.title')}</p>
              <h2>{t('workspace.subtitle')}</h2>
            </div>
          </div>

          <div className="conversation-stream">
            {lastPrompt ? (
              <article className="message user-message">
                <span>{t('workspace.userRequest')}</span>
                <p>{lastPrompt}</p>
              </article>
            ) : null}

            <article className="message assistant-message">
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
            className="composer"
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
            <div className="composer-actions">
              <label className="attach-button">
                {t('workspace.attach')}
                <input
                  accept={acceptedImageTypes.join(',')}
                  onChange={onFileChange}
                  type="file"
                />
              </label>
              {file ? (
                <span className="attached-file">
                  {t('workspace.currentFile')}: {file.name}
                </span>
              ) : null}
              <button className="send-button" disabled={!canSubmit} type="submit">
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
    <div className="analysis-result-grid">
      <div className="result-summary">
        <div className="summary-list">
          <SummaryItem label={t('summary.pattern')} value={response.summary.detectedPattern} />
          <SummaryItem
            label={t('summary.confidence')}
            value={`${Math.round(response.summary.imageConfidence * 100)}%`}
          />
          <SummaryItem label={t('summary.market')} value={response.summary.market} />
          <SummaryItem label={t('summary.window')} value={response.summary.comparisonWindow} />
        </div>
        <div className="metric-row">
          <Metric label={t('metric.matches')} value={String(results.length)} />
          <Metric
            label={t('metric.average')}
            value={formatPercent(response.summary.averageForwardReturn)}
          />
        </div>
      </div>

      <div className="result-list">
        {results.map((result) => (
          <button
            className={result.id === selectedResultId ? 'result-item is-active' : 'result-item'}
            key={result.id}
            onClick={() => setSelectedResultId(result.id)}
            type="button"
          >
            <span>
              <strong>{result.symbol}</strong>
              <small>{result.period}</small>
            </span>
            <span className="score">{Math.round(result.similarity * 100)}%</span>
          </button>
        ))}
      </div>

      <div className="selected-detail">
        {selectedResult ? (
          <>
            <div className="detail-title">
              <strong>{selectedResult.symbol}</strong>
              <span>{selectedResult.timeframe}</span>
            </div>
            <div className="summary-list compact">
              <SummaryItem
                label={t('detail.forwardReturn')}
                value={formatPercent(selectedResult.forwardReturn)}
              />
              <SummaryItem
                label={t('detail.maxDrawdown')}
                value={formatPercent(selectedResult.maxDrawdown)}
              />
              <SummaryItem label={t('detail.followThrough')} value={selectedResult.direction} />
            </div>
            <p className="notes">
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
