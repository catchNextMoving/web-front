import type { ChangeEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CandlestickSeries,
  ColorType,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts'
import type { ChatFlowStatus, SearchPreferences } from '../features/search/useChartSearchFlow'
import {
  chatAttachmentUrl,
  type ChatMessage,
  type ChatThread,
} from '../lib/api/chat'
import { fetchMarketCandles, type MarketCandle, type MarketTimeframe } from '../lib/api/marketData'
import type { Translator } from '../types'
import { acceptedImageTypes } from '../types'
import styles from './WorkspacePage.module.css'

type WorkspacePageProps = {
  canSubmit: boolean
  deletingThreadIds: number[]
  file: File | null
  isFileAttaching: boolean
  messageListErrorMessage: string | null
  messageListStatus: ChatFlowStatus
  messages: ChatMessage[]
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  onNavigateHome: () => void
  onNewAnalysis: () => void
  onPromptChange: (value: string) => void
  onSubmit: () => void
  onThreadDelete: (thread: ChatThread) => void
  onThreadSelect: (thread: ChatThread) => void
  previewUrl: string | null
  prompt: string
  searchPreferences: SearchPreferences
  selectedThreadId: number | null
  sendErrorMessage: string | null
  sendStatus: ChatFlowStatus
  setSearchPreferences: (preferences: SearchPreferences) => void
  t: Translator
  threadListStatus: ChatFlowStatus
  threadListErrorMessage: string | null
  threads: ChatThread[]
}

export function WorkspacePage({
  canSubmit,
  deletingThreadIds,
  file,
  isFileAttaching,
  messageListErrorMessage,
  messageListStatus,
  messages,
  onFileChange,
  onNavigateHome,
  onNewAnalysis,
  onPromptChange,
  onSubmit,
  onThreadDelete,
  onThreadSelect,
  previewUrl,
  prompt,
  searchPreferences,
  selectedThreadId,
  sendErrorMessage,
  sendStatus,
  setSearchPreferences,
  t,
  threadListStatus,
  threadListErrorMessage,
  threads,
}: WorkspacePageProps) {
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
            <button className={styles.compactButton} onClick={onNewAnalysis} type="button">
              {t('workspace.newSearch')}
            </button>
          </div>
          <ThreadList
            deletingThreadIds={deletingThreadIds}
            onThreadDelete={onThreadDelete}
            onThreadSelect={onThreadSelect}
            selectedThreadId={selectedThreadId}
            status={threadListStatus}
            t={t}
            threadListErrorMessage={threadListErrorMessage}
            threads={threads}
          />
        </aside>

        <section className={styles.panel} aria-live="polite">
          <div className={styles.header}>
            <div>
              <p className="eyebrow">{t('workspace.title')}</p>
              <h2>{t('workspace.subtitle')}</h2>
            </div>
          </div>

          <MessageTimeline
            messageListStatus={messageListStatus}
            messageListErrorMessage={messageListErrorMessage}
            messages={messages}
            selectedThreadId={selectedThreadId}
            t={t}
          />

          <form
            className={styles.composer}
            onSubmit={(event) => {
              event.preventDefault()
              onSubmit()
            }}
          >
            <SearchPreferencePanel
              preferences={searchPreferences}
              setPreferences={setSearchPreferences}
              t={t}
            />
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
                  {isFileAttaching ? t('workspace.filePreparing') : t('workspace.currentFile')}: {file.name}
                </span>
              ) : null}
              <button className={styles.sendButton} disabled={!canSubmit} type="submit">
                {sendStatus === 'loading' ? t('workspace.sending') : t('workspace.send')}
              </button>
            </div>
            {previewUrl ? (
              <div className={styles.pendingPreview}>
                <img alt="" src={previewUrl} />
              </div>
            ) : null}
            {sendStatus === 'error' ? (
              <p className={styles.composerError}>
                {t('workspace.sendError')}
                {sendErrorMessage ? <small>{sendErrorMessage}</small> : null}
              </p>
            ) : null}
          </form>
        </section>
      </section>
    </section>
  )
}

function SearchPreferencePanel({
  preferences,
  setPreferences,
  t,
}: {
  preferences: SearchPreferences
  setPreferences: (preferences: SearchPreferences) => void
  t: Translator
}) {
  return (
    <details className={styles.preferencePanel}>
      <summary className={styles.preferenceHeader}>
        <strong>{t('workspace.preferences.title')}</strong>
        <span>{t('workspace.preferences.description')}</span>
      </summary>
      <div className={styles.preferenceGrid}>
        <PreferenceGroup
          description={t('workspace.preferences.resultLimit.description')}
          label={t('workspace.preferences.resultLimit')}
          name="resultLimit"
          onChange={(resultLimit) => setPreferences({ ...preferences, resultLimit })}
          options={[
            { label: '10', value: 10 },
            { label: '20', value: 20 },
            { label: '30', value: 30 },
          ]}
          value={preferences.resultLimit}
        />
        <PreferenceGroup
          description={t('workspace.preferences.timeframe.description')}
          label={t('workspace.preferences.timeframe')}
          name="timeframeMode"
          onChange={(timeframeMode) => setPreferences({ ...preferences, timeframeMode })}
          options={[
            { label: t('workspace.preferences.timeframe.exact'), value: 'EXACT_TIMEFRAME' },
            { label: t('workspace.preferences.timeframe.sameUnit'), value: 'SAME_TIME_UNIT' },
            { label: t('workspace.preferences.any'), value: 'ANY_TIMEFRAME' },
          ]}
          value={preferences.timeframeMode}
        />
        <PreferenceGroup
          description={t('workspace.preferences.symbol.description')}
          label={t('workspace.preferences.symbol')}
          name="symbolMode"
          onChange={(symbolMode) => setPreferences({ ...preferences, symbolMode })}
          options={[
            { label: t('workspace.preferences.symbol.same'), value: 'SAME_SYMBOL_ONLY' },
            { label: t('workspace.preferences.any'), value: 'ANY_SYMBOL' },
          ]}
          value={preferences.symbolMode}
        />
        <PreferenceGroup
          description={t('workspace.preferences.assetClass.description')}
          label={t('workspace.preferences.assetClass')}
          name="assetScope"
          onChange={(assetScope) => setPreferences({ ...preferences, assetScope })}
          options={[
            { label: t('workspace.preferences.assetClass.same'), value: 'SAME_ASSET_CLASS' },
            { label: t('workspace.preferences.any'), value: 'ANY_ASSET_CLASS' },
          ]}
          value={preferences.assetScope}
        />
        <PreferenceGroup
          description={t('workspace.preferences.instrumentType.description')}
          label={t('workspace.preferences.instrumentType')}
          name="instrumentTypeScope"
          onChange={(instrumentTypeScope) => setPreferences({ ...preferences, instrumentTypeScope })}
          options={[
            { label: t('workspace.preferences.instrumentType.same'), value: 'SAME_INSTRUMENT_TYPE' },
            { label: t('workspace.preferences.any'), value: 'ANY' },
          ]}
          value={preferences.instrumentTypeScope}
        />
      </div>
    </details>
  )
}

function PreferenceGroup<TValue extends number | string>({
  description,
  label,
  name,
  onChange,
  options,
  value,
}: {
  description: string
  label: string
  name: string
  onChange: (value: TValue) => void
  options: Array<{ label: string; value: TValue }>
  value: TValue
}) {
  return (
    <fieldset className={styles.preferenceGroup}>
      <legend>{label}</legend>
      <div className={styles.segmentedControl}>
        {options.map((option) => (
          <label
            className={
              option.value === value
                ? `${styles.segmentedOption} ${styles.segmentedOptionActive}`
                : styles.segmentedOption
            }
            key={option.value}
          >
            <input
              checked={option.value === value}
              name={name}
              onChange={() => onChange(option.value)}
              type="radio"
              value={option.value}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      <small>{description}</small>
    </fieldset>
  )
}

function AssistantSearchContent({ contentJson, t }: { contentJson: Record<string, unknown>; t: Translator }) {
  const status = readString(contentJson.status)
  const message = readString(contentJson.message)

  if (status === 'RUNNING') {
    return (
      <div className={styles.searchState}>
        <strong>{t('workspace.results.running')}</strong>
        {message ? <p>{message}</p> : null}
      </div>
    )
  }

  if (status === 'FAILED') {
    return (
      <div className={`${styles.searchState} ${styles.searchStateError}`}>
        <strong>{t('workspace.results.failed')}</strong>
        <p>{readString(contentJson.errorMessage) ?? message ?? t('workspace.results.failedDescription')}</p>
      </div>
    )
  }

  return <SearchResultRenderer contentJson={contentJson} t={t} />
}

function SearchResultRenderer({ contentJson, t }: { contentJson: Record<string, unknown>; t: Translator }) {
  const resultSet = readResultSet(contentJson)

  if (!resultSet || resultSet.results.length === 0) {
    return null
  }

  const previewLimit = Math.max(0, resultSet.chartPreviewLimit || 4)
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
  )
}

function SearchResultCard({ result }: { result: ChartSearchResult }) {
  const candles = usePreviewCandles(result)

  return (
    <Link className={styles.previewCard} to={chartTargetPath(result.chartTarget)}>
      <div className={styles.previewCardHeader}>
        <span>#{result.rank}</span>
        <strong>{formatScore(result.similarityScore)}</strong>
      </div>
      <MiniCandlestickChart candles={candles} resetKey={`${result.rank}-${result.chartTarget.listingId}`} />
      <div className={styles.previewMeta}>
        <strong>{result.market.displayName || result.market.symbol}</strong>
        <span>{result.market.timeframe}</span>
      </div>
    </Link>
  )
}

function ThreadList({
  deletingThreadIds,
  onThreadDelete,
  onThreadSelect,
  selectedThreadId,
  status,
  t,
  threadListErrorMessage,
  threads,
}: {
  deletingThreadIds: number[]
  onThreadDelete: (thread: ChatThread) => void
  onThreadSelect: (thread: ChatThread) => void
  selectedThreadId: number | null
  status: ChatFlowStatus
  t: Translator
  threadListErrorMessage: string | null
  threads: ChatThread[]
}) {
  const [openThreadMenuId, setOpenThreadMenuId] = useState<number | null>(null)

  if (status === 'loading' && threads.length === 0) {
    return <div className={styles.historyList}><p>{t('workspace.historyLoading')}</p></div>
  }

  if (status === 'error' && threads.length === 0) {
    return (
      <div className={styles.historyList}>
        <p className={styles.historyError}>{t('workspace.historyError')}</p>
        {threadListErrorMessage ? <small className={styles.historyErrorDetail}>{threadListErrorMessage}</small> : null}
      </div>
    )
  }

  return (
    <div className={styles.historyList}>
      {status === 'error' ? (
        <>
          <p className={styles.historyError}>{t('workspace.historyError')}</p>
          {threadListErrorMessage ? <small className={styles.historyErrorDetail}>{threadListErrorMessage}</small> : null}
        </>
      ) : null}
      {status === 'loading' ? <p>{t('workspace.historyLoading')}</p> : null}
      {status !== 'error' && status !== 'loading' && threads.length === 0 ? <p>{t('workspace.noHistory')}</p> : null}
      {threads.map((thread) => {
        const isDeleting = deletingThreadIds.includes(thread.id)

        return (
          <div
            className={
              thread.id === selectedThreadId
                ? `${styles.historyItem} ${styles.historyItemActive}`
                : styles.historyItem
            }
            key={thread.id}
          >
            <button
              className={styles.historyItemButton}
              onClick={() => onThreadSelect(thread)}
              type="button"
            >
              <strong>{thread.title}</strong>
              <span>{thread.lastMessagePreview}</span>
              <small>
                {formatTimestamp(thread.lastMessageAt)} / {thread.messageCount}
              </small>
            </button>
            <div className={styles.historyMenu}>
              <button
                aria-expanded={openThreadMenuId === thread.id}
                aria-label={t('workspace.threadActions')}
                className={styles.historyMenuButton}
                disabled={isDeleting}
                onClick={() => setOpenThreadMenuId(openThreadMenuId === thread.id ? null : thread.id)}
                type="button"
              >
                ...
              </button>
              {openThreadMenuId === thread.id ? (
                <div className={styles.historyMenuPanel}>
                  <button disabled type="button">
                    {t('workspace.threadSave')}
                  </button>
                  <button
                    className={styles.historyMenuDanger}
                    disabled={isDeleting}
                    onClick={() => {
                      setOpenThreadMenuId(null)
                      onThreadDelete(thread)
                    }}
                    type="button"
                  >
                    {t('workspace.threadDelete')}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function MessageTimeline({
  messageListStatus,
  messageListErrorMessage,
  messages,
  selectedThreadId,
  t,
}: {
  messageListStatus: ChatFlowStatus
  messageListErrorMessage: string | null
  messages: ChatMessage[]
  selectedThreadId: number | null
  t: Translator
}) {
  if (selectedThreadId && messageListStatus === 'loading') {
    return (
      <div className={styles.stream}>
        <StateMessage body={t('workspace.messagesLoading')} title={t('workspace.assistantResult')} />
      </div>
    )
  }

  if (selectedThreadId && messageListStatus === 'error') {
    return (
      <div className={styles.stream}>
        <StateMessage body={t('workspace.messagesError')} title={t('state.errorTitle')} />
        {messageListErrorMessage ? <p className={styles.composerError}>{messageListErrorMessage}</p> : null}
      </div>
    )
  }

  if (messages.length === 0) {
    return (
      <div className={styles.stream}>
        <StateMessage body={t('workspace.readyDescription')} title={t('workspace.readyTitle')} />
      </div>
    )
  }

  return (
    <div className={styles.stream}>
      {messages.map((message) => (
        <article
          className={
            message.role === 'USER'
              ? `${styles.message} ${styles.userMessage}`
              : `${styles.message} ${styles.assistantMessage}`
          }
          key={message.id}
        >
          <span>
            {message.role === 'USER' ? t('workspace.userRequest') : t('workspace.assistantResult')}
          </span>
          {message.content ? <p>{message.content}</p> : null}
          {message.role === 'ASSISTANT' && message.contentJson ? (
            <AssistantSearchContent contentJson={message.contentJson} t={t} />
          ) : null}
          {message.attachments.length > 0 ? (
            <div className={styles.messageAttachments}>
              {message.attachments.map((attachment) => (
                <img
                  alt={attachment.originalFilename ?? ''}
                  key={attachment.id}
                  src={chatAttachmentUrl(attachment.contentUrl)}
                />
              ))}
            </div>
          ) : null}
          <small>{formatTimestamp(message.createdAt)}</small>
        </article>
      ))}
    </div>
  )
}

type ChartSearchResultSet = {
  chartPreviewLimit: number
  resultCount: number
  results: ChartSearchResult[]
}

type ChartSearchResult = {
  chartTarget: ChartTarget
  market: {
    displayName: string
    listingId: string
    symbol: string
    timeframe: string
  }
  rank: number
  similarityScore: number
  window: {
    endTime: number
    startTime: number
  }
}

type ChartTarget = {
  endTime: number
  highlightEndTime?: number
  highlightStartTime?: number
  listingId: string
  startTime: number
  timeframe: string
}

function usePreviewCandles(result: ChartSearchResult) {
  const [candles, setCandles] = useState<MarketCandle[]>([])
  const {
    endTime,
    listingId,
    startTime,
    timeframe,
  } = result.chartTarget

  useEffect(() => {
    let isMounted = true

    fetchMarketCandles({
      endTime,
      listingId,
      startTime,
      timeframe: timeframe as MarketTimeframe,
    })
      .then((response) => {
        if (isMounted) {
          setCandles(response.candles)
        }
      })
      .catch(() => {
        if (isMounted) {
          setCandles([])
        }
      })

    return () => {
      isMounted = false
    }
  }, [
    endTime,
    listingId,
    startTime,
    timeframe,
  ])

  return candles
}

function MiniCandlestickChart({ candles, resetKey }: { candles: MarketCandle[]; resetKey: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)

  useEffect(() => {
    const container = containerRef.current

    if (!container) {
      return
    }

    const chart = createChart(container, {
      autoSize: true,
      crosshair: {
        mode: 1,
      },
      grid: {
        horzLines: { visible: false },
        vertLines: { visible: false },
      },
      layout: {
        attributionLogo: false,
        background: { color: '#0f1724', type: ColorType.Solid },
        textColor: 'rgba(230, 240, 255, 0.58)',
      },
      rightPriceScale: {
        visible: false,
      },
      timeScale: {
        visible: false,
      },
    })
    const series = chart.addSeries(CandlestickSeries, {
      borderDownColor: '#ef5350',
      borderUpColor: '#16c79a',
      downColor: '#ef5350',
      wickDownColor: '#ef5350',
      wickUpColor: '#16c79a',
      upColor: '#16c79a',
    })

    chartRef.current = chart
    seriesRef.current = series

    return () => {
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
    }
  }, [resetKey])

  useEffect(() => {
    if (!chartRef.current || !seriesRef.current) {
      return
    }

    seriesRef.current.setData(
      candles.map((candle) => ({
        close: candle.close,
        high: candle.high,
        low: candle.low,
        open: candle.open,
        time: candle.time as UTCTimestamp,
      })),
    )
    chartRef.current.timeScale().fitContent()
  }, [candles])

  return (
    <div
      className={candles.length === 0 ? `${styles.miniChart} ${styles.miniChartEmpty}` : styles.miniChart}
      ref={containerRef}
    />
  )
}

function readResultSet(contentJson: Record<string, unknown>): ChartSearchResultSet | null {
  const resultSet = asRecord(contentJson.resultSet) ?? asRecord(contentJson.searchResults)
  const rawResults = Array.isArray(resultSet?.results) ? resultSet.results : null

  if (!resultSet || !rawResults) {
    return null
  }

  const results = rawResults.flatMap((item): ChartSearchResult[] => {
    const record = asRecord(item)
    const market = asRecord(record?.market)
    const window = asRecord(record?.window)
    const chartTarget = asRecord(record?.chartTarget)

    if (!record || !market || !window || !chartTarget) {
      return []
    }

    const listingId = readString(chartTarget.listingId)
    const timeframe = readString(chartTarget.timeframe)
    const startTime = readNumber(chartTarget.startTime)
    const endTime = readNumber(chartTarget.endTime)

    if (!listingId || !timeframe || startTime === null || endTime === null) {
      return []
    }

    return [{
      chartTarget: {
        endTime,
        highlightEndTime: readOptionalNumber(chartTarget.highlightEndTime),
        highlightStartTime: readOptionalNumber(chartTarget.highlightStartTime),
        listingId,
        startTime,
        timeframe,
      },
      market: {
        displayName: readString(market.displayName) ?? readString(market.symbol) ?? listingId,
        listingId: readString(market.listingId) ?? listingId,
        symbol: readString(market.symbol) ?? listingId,
        timeframe: readString(market.timeframe) ?? timeframe,
      },
      rank: readNumber(record.rank) ?? 0,
      similarityScore: readNumber(record.similarityScore) ?? 0,
      window: {
        endTime: readNumber(window.endTime) ?? endTime,
        startTime: readNumber(window.startTime) ?? startTime,
      },
    }]
  })

  return {
    chartPreviewLimit: readNumber(resultSet.chartPreviewLimit) ?? 4,
    resultCount: readNumber(resultSet.resultCount) ?? results.length,
    results,
  }
}

function chartTargetPath(target: ChartTarget) {
  const params = new URLSearchParams({
    endTime: String(target.endTime),
    listingId: target.listingId,
    startTime: String(target.startTime),
    timeframe: target.timeframe,
  })

  if (target.highlightStartTime) {
    params.set('highlightStartTime', String(target.highlightStartTime))
  }

  if (target.highlightEndTime) {
    params.set('highlightEndTime', String(target.highlightEndTime))
  }

  return `/charts?${params.toString()}`
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function readString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value : null
}

function readNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function readOptionalNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function formatScore(value: number) {
  return `${Math.round(value * 100)}%`
}

function StateMessage({ body, title }: { body: string; title: string }) {
  return (
    <article className={`${styles.message} ${styles.assistantMessage}`}>
      <span>{title}</span>
      <p>{body}</p>
    </article>
  )
}

function formatTimestamp(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
  }).format(new Date(timestamp * 1000))
}
