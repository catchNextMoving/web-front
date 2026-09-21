import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { AuthUser } from '../../auth/api'
import { AppHeader, BusinessFooter } from '../../shell/ui'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import { useTradingJournalOverview } from '../model/useTradingJournalOverview.ts'
import type {
  JournalConnection, JournalPage, JournalEpisode, JournalEpisodeFilters,
  JournalEpisodePositionSide, JournalLedgerEvent, JournalLedgerEventType, JournalLedgerFilters,
  JournalResult, JournalSummary, JournalSync, JournalWalletDirection, JournalWalletFilters,
  JournalWalletTransaction,
} from '../api/tradingJournal.ts'
import { JournalSummaryChart } from '../components/JournalSummaryChart.tsx'
import { JournalPeriodControls } from '../components/JournalPeriodControls.tsx'
import { JournalPagination } from '../components/JournalPagination.tsx'
import {
  createPresetJournalSummaryPeriod,
  journalSummaryPeriodToEpochRange,
  readJournalSummaryPeriod,
  type JournalSummaryPeriod,
} from '../model/journalPeriod.ts'
import { historyDateToEpochRange, isValidHistoryDate } from '../model/historyDate.ts'
import { getLastValidJournalPage, journalPageSize, readJournalPage } from '../model/journalPagination.ts'
import styles from '../components/TradingJournal.module.css'

type TradingJournalPageProps = {
  locale: Locale; onGoogleLogin: () => void; onLocaleChange: (locale: Locale) => void
  onLogout: () => void; onWorkspaceClick: () => void; t: Translator; user: AuthUser | null
}

export function TradingJournalPage(props: TradingJournalPageProps) {
  const { locale, t } = props
  const [searchParams, setSearchParams] = useSearchParams()
  const defaultPeriod = useMemo(() => createPresetJournalSummaryPeriod('1m'), [])
  const period = readJournalSummaryPeriod(searchParams, defaultPeriod)
  useEffect(() => {
    if (searchParams.get('summaryFrom') === period.from
      && searchParams.get('summaryTo') === period.to
      && searchParams.get('summaryRange') === period.preset) return
    const params = new URLSearchParams(searchParams)
    params.set('summaryFrom', period.from)
    params.set('summaryTo', period.to)
    params.set('summaryRange', period.preset)
    setSearchParams(params, { replace: true })
  }, [period.from, period.preset, period.to, searchParams, setSearchParams])
  const symbol = searchParams.get('symbol')?.trim().toUpperCase() || undefined
  const positionSide = readPositionSide(searchParams.get('positionSide'))
  const outcome = readOutcome(searchParams.get('outcome'))
  const eventType = readLedgerEventType(searchParams.get('eventType'))
  const walletDirection = readWalletDirection(searchParams.get('walletDirection'))
  const historyDateParam = searchParams.get('historyDate') ?? ''
  const historyDate = isValidHistoryDate(historyDateParam) ? historyDateParam : ''
  const historyRange = useMemo(() => historyDateToEpochRange(historyDate), [historyDate])
  const episodePage = readJournalPage(searchParams.get('page'))
  const ledgerPage = readJournalPage(searchParams.get('ledgerPage'))
  const walletPage = readJournalPage(searchParams.get('walletPage'))
  const summaryRange = useMemo(() => journalSummaryPeriodToEpochRange({
    from: period.from,
    to: period.to,
  }), [period.from, period.to])
  const episodeFilters = useMemo<JournalEpisodeFilters>(() => ({
    page: episodePage,
    size: journalPageSize,
    ...(historyRange ?? {}),
    outcome,
    positionSide,
    symbol,
  }), [episodePage, historyRange, outcome, positionSide, symbol])
  const ledgerFilters = useMemo<JournalLedgerFilters>(() => ({
    page: ledgerPage,
    size: journalPageSize,
    ...(historyRange ?? {}),
    eventType,
  }), [eventType, historyRange, ledgerPage])
  const walletFilters = useMemo<JournalWalletFilters>(() => ({
    page: walletPage,
    size: journalPageSize,
    ...(historyRange ?? {}),
    direction: walletDirection,
  }), [historyRange, walletDirection, walletPage])
  const groupBy = searchParams.get('group') === 'week' ? 'week' : 'day'
  const activeTab = searchParams.get('tab') === 'ledger' ? 'ledger'
    : searchParams.get('tab') === 'wallet' ? 'wallet' : 'episodes'
  const flow = useTradingJournalOverview(episodeFilters, ledgerFilters, walletFilters, summaryRange)

  const updateParams = useCallback((next: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams)
    Object.entries(next).forEach(([key, value]) => value ? params.set(key, value) : params.delete(key))
    setSearchParams(params)
  }, [searchParams, setSearchParams])

  function applyPeriod(nextPeriod: JournalSummaryPeriod) {
    updateParams({
      summaryFrom: nextPeriod.from,
      summaryRange: nextPeriod.preset,
      summaryTo: nextPeriod.to,
    })
  }

  useEffect(() => {
    if (!flow.episodes || episodePage <= getLastValidJournalPage(flow.episodes.totalPages)) return
    updateParams({ page: String(getLastValidJournalPage(flow.episodes.totalPages)) })
  }, [episodePage, flow.episodes, updateParams])

  useEffect(() => {
    if (!flow.ledger || ledgerPage <= getLastValidJournalPage(flow.ledger.totalPages)) return
    updateParams({ ledgerPage: String(getLastValidJournalPage(flow.ledger.totalPages)) })
  }, [flow.ledger, ledgerPage, updateParams])

  useEffect(() => {
    if (!flow.walletTransactions || walletPage <= getLastValidJournalPage(flow.walletTransactions.totalPages)) return
    updateParams({ walletPage: String(getLastValidJournalPage(flow.walletTransactions.totalPages)) })
  }, [flow.walletTransactions, updateParams, walletPage])

  return (
    <section className={styles.page}>
      <div className={styles.shell}>
        <AppHeader {...props} />
        <main className={styles.main}>
          <header className={styles.hero}><div>
            <p className={styles.eyebrow}>{t('journal.badge')}</p><h1>{t('journal.title')}</h1><p>{t('journal.description')}</p>
          </div></header>
          <ConnectionCard connection={flow.connection} locale={locale} mutationStatus={flow.connectionMutationStatus}
            onConnect={flow.connect} onDisconnect={flow.disconnect} onStartSync={flow.startSync}
            status={flow.connectionStatus} sync={flow.sync} t={t} />
          <JournalPeriodControls key={`${period.from}|${period.to}`} onApply={applyPeriod} period={period} t={t} />
          <SummaryPanel locale={locale} status={flow.summaryStatus} summary={flow.summary} t={t} />
          <section className={styles.contentPanel}>
            <nav aria-label={t('journal.title')} className={styles.tabs}>
              <button aria-current={activeTab === 'episodes' ? 'page' : undefined} className={activeTab === 'episodes' ? styles.activeTab : undefined} onClick={() => updateParams({ page: undefined, tab: undefined })} type="button">{t('journal.tab.episodes')}</button>
              <button aria-current={activeTab === 'ledger' ? 'page' : undefined} className={activeTab === 'ledger' ? styles.activeTab : undefined} onClick={() => updateParams({ ledgerPage: undefined, tab: 'ledger' })} type="button">{t('journal.tab.ledger')}</button>
              <button aria-current={activeTab === 'wallet' ? 'page' : undefined} className={activeTab === 'wallet' ? styles.activeTab : undefined} onClick={() => updateParams({ tab: 'wallet', walletPage: undefined })} type="button">{t('journal.tab.wallet')}</button>
            </nav>
            <JournalFilters activeTab={activeTab} eventType={eventType} groupBy={groupBy} historyDate={historyDate}
              key={[activeTab, eventType, groupBy, historyDate, outcome, positionSide, symbol, walletDirection].join('|')}
              onApply={(values) => {
                const historyDateChanged = (values.historyDate ?? '') !== historyDate
                updateParams({
                  ...values,
                  ...(historyDateChanged
                    ? { ledgerPage: undefined, page: undefined, walletPage: undefined }
                    : { [activeTab === 'episodes' ? 'page' : activeTab === 'ledger' ? 'ledgerPage' : 'walletPage']: undefined }),
                })
              }}
              outcome={outcome} positionSide={positionSide} symbol={symbol ?? ''} t={t} walletDirection={walletDirection} />
            {activeTab === 'episodes' ? (
              <EpisodesContent currentPage={episodePage} groupBy={groupBy} locale={locale}
                onPageChange={(page) => updateParams({ page: page === 1 ? undefined : String(page) })}
                onRetry={flow.reload} page={flow.episodes} status={flow.contentStatus} t={t} />
            ) : activeTab === 'ledger' ? (
              <LedgerContent currentPage={ledgerPage} locale={locale}
                onPageChange={(page) => updateParams({ ledgerPage: page === 1 ? undefined : String(page) })}
                onRetry={flow.reload} page={flow.ledger} status={flow.ledgerStatus} t={t} />
            ) : (
              <WalletContent currentPage={walletPage} locale={locale}
                onPageChange={(page) => updateParams({ walletPage: page === 1 ? undefined : String(page) })}
                onRetry={flow.reload} page={flow.walletTransactions} status={flow.walletStatus} t={t} />
            )}
          </section>
        </main>
        <BusinessFooter t={t} />
      </div>
    </section>
  )
}

function ConnectionCard({ connection, locale, mutationStatus, onConnect, onDisconnect, onStartSync, status, sync, t }: {
  connection: JournalConnection | null; locale: Locale; mutationStatus: 'idle' | 'loading' | 'error'
  onConnect: (input: { apiKey: string; apiSecret: string }) => Promise<boolean>; onDisconnect: () => Promise<void>
  onStartSync: () => Promise<void>; status: 'loading' | 'success' | 'empty' | 'error'; sync: JournalSync | null; t: Translator
}) {
  const [apiKey, setApiKey] = useState('')
  const [apiSecret, setApiSecret] = useState('')
  const [validationError, setValidationError] = useState(false)
  async function handleConnect(event: FormEvent) {
    event.preventDefault()
    if (!apiKey.trim() || !apiSecret.trim()) { setValidationError(true); return }
    setValidationError(false)
    if (await onConnect({ apiKey: apiKey.trim(), apiSecret })) { setApiKey(''); setApiSecret('') }
  }
  const syncActive = sync?.status === 'QUEUED' || sync?.status === 'RUNNING'
  const syncProgress = sync?.totalWindows ? Math.round((sync.completedWindows / sync.totalWindows) * 100) : 0
  const policy = connection ? {
    tier: connection.journalTier,
    ...connection.limits,
  } : null
  return <section className={styles.connectionCard}>
    <header className={styles.cardHeader}>
      <div><h2>{t('journal.connection.title')}</h2></div>
      <p className={styles.securityNote}><strong>{t('journal.connection.readOnly')}</strong>{t('journal.connection.secure')}</p>
    </header>
    {status === 'loading' ? <Skeleton count={1} label={t('journal.connection.loading')} /> : null}
    {status === 'error' ? <div className={styles.state} role="alert"><strong>{t('journal.connection.connectError')}</strong></div> : null}
    {status === 'success' && connection ? <div className={styles.connectionBody}>
      <div className={styles.connectionStatus}>
        <div className={styles.statusIdentity}><span aria-hidden="true" className={styles.statusDot} data-state={sync?.status ?? connection.status} /><div>
          <strong>{syncActive ? t('journal.connection.syncing') : sync?.status === 'FAILED' ? t('journal.connection.error') : t('journal.connection.ready')}</strong>
          <span>{t('journal.connection.connectedKey')}: {connection.apiKeyFingerprint}</span>
        </div></div>
        {sync ? <div className={styles.progressArea}>
          <div className={styles.progressLabel}><span>{t('journal.connection.archiveWindows')}</span><strong>{sync.completedWindows} / {sync.totalWindows}</strong></div>
          <div aria-label={t('journal.connection.progress')} aria-valuemax={sync.totalWindows} aria-valuemin={0}
            aria-valuenow={sync.completedWindows} className={styles.progressTrack} role="progressbar">
            <span className={styles.progressFill} style={{ width: `${syncProgress}%` }} />
          </div>
        </div> : null}
      </div>
      <dl className={styles.statusMeta}>
        <div><dt>{t('journal.connection.importFrom')}</dt><dd>{formatDateTime(sync?.from, locale)}</dd></div>
        <div><dt>{t('journal.connection.lastSynced')}</dt><dd>{formatDateTime(connection.lastSyncedAt, locale)}</dd></div>
        {sync ? <><div><dt>{t('journal.connection.importedFills')}</dt><dd>{sync.importedFills.toLocaleString()}</dd></div><div><dt>{t('journal.connection.importedLedger')}</dt><dd>{sync.importedLedgerEvents.toLocaleString()}</dd></div>
          {sync.importedDeposits !== undefined ? <div><dt>{t('journal.connection.importedDeposits')}</dt><dd>{sync.importedDeposits.toLocaleString()}</dd></div> : null}
          {sync.importedWithdrawals !== undefined ? <div><dt>{t('journal.connection.importedWithdrawals')}</dt><dd>{sync.importedWithdrawals.toLocaleString()}</dd></div> : null}</> : null}
      </dl>
      {policy ? <section className={styles.retentionPolicy} aria-labelledby="journal-retention-policy-title">
        <header><div><span>{t('journal.connection.policyTitle')}</span><strong id="journal-retention-policy-title">{t(policy.tier === 'FREE' ? 'journal.connection.policyFREE' : 'journal.connection.policyPAID')}</strong></div>
          <p>{t(policy.tier === 'FREE' ? 'journal.connection.freePolicyNote' : 'journal.connection.paidPolicyNote')}</p></header>
        <dl>
          <div><dt>{t('journal.connection.historyPolicy')}</dt><dd>{formatMessage(t('journal.connection.historyYears'), { years: policy.historyYears })}</dd></div>
          <div><dt>{t('journal.connection.fillPolicy')}</dt><dd>{formatNumber(policy.maxFills, locale)}</dd></div>
          <div><dt>{t('journal.connection.ledgerPolicy')}</dt><dd>{formatNumber(policy.maxLedgerEvents, locale)}</dd></div>
        </dl>
      </section> : null}
      {sync?.windows.length ? <ol className={styles.syncWindows}>
        {sync.windows.map((window, index) => <li data-status={window.status} key={`${window.kind}-${window.from}`}>
          <div><strong>{t(`journal.syncWindow.${window.kind}`)} {index + 1}</strong><span>{formatDateTime(window.from, locale)} – {formatDateTime(window.to, locale)}</span></div>
          <div className={styles.windowStatus}><strong>{t(`journal.syncWindow.status.${window.status}`)}</strong><span>{t('journal.syncWindow.attempts')}: {window.attemptCount}</span>{window.errorCode ? <code>{window.errorCode}</code> : null}</div>
        </li>)}
      </ol> : null}
      <div className={styles.connectionActions}>
        {!syncActive ? <button className={styles.secondaryButton} disabled={mutationStatus === 'loading'} onClick={() => void onStartSync()} type="button">{sync?.status === 'FAILED' ? t('journal.connection.retry') : t('journal.connection.syncNow')}</button> : null}
        <button className={styles.textButton} disabled={mutationStatus === 'loading'} onClick={() => void onDisconnect()} type="button">{t('journal.connection.disconnect')}</button>
      </div>
      {mutationStatus === 'error' ? <p className={styles.errorText} role="alert">{t('journal.connection.connectError')}</p> : null}
    </div> : null}
    {status === 'success' && !connection ? <form className={styles.connectionForm} onSubmit={handleConnect}>
      <label className={styles.field}><span>{t('journal.connection.apiKey')}</span><input autoComplete="off" onChange={(event) => setApiKey(event.target.value)} value={apiKey} /></label>
      <label className={styles.field}><span>{t('journal.connection.apiSecret')}</span><input autoComplete="new-password" onChange={(event) => setApiSecret(event.target.value)} type="password" value={apiSecret} /></label>
      <button className={styles.primaryButton} disabled={mutationStatus === 'loading'} type="submit">{t(mutationStatus === 'loading' ? 'journal.connection.connecting' : 'journal.connection.connect')}</button>
      {validationError ? <p className={styles.errorText} role="alert">{t('journal.connection.secretRequired')}</p> : null}
      {mutationStatus === 'error' ? <p className={styles.errorText} role="alert">{t('journal.connection.connectError')}</p> : null}
    </form> : null}
  </section>
}

function SummaryPanel({ locale, status, summary, t }: {
  locale: Locale
  status: 'loading' | 'success' | 'empty' | 'error'
  summary: JournalSummary | null
  t: Translator
}) {
  if (status === 'loading') return <section className={styles.summaryPanel}><Skeleton count={2} label={t('journal.summary.loading')} /></section>
  if (status === 'error' || !summary) return <section className={styles.summaryPanel}><State title={t('journal.summary.errorTitle')} description={t('journal.summary.errorDescription')} t={t} /></section>
  const metrics: Array<[Parameters<Translator>[0], number]> = [
    ['journal.summary.realizedPnl', summary.realizedPnl], ['journal.summary.fee', -Math.abs(summary.fee)],
    ['journal.summary.funding', summary.funding], ['journal.summary.deposits', summary.deposits],
    ['journal.summary.withdrawals', -Math.abs(summary.withdrawals)], ['journal.summary.netChange', summary.netChange],
  ]
  return <section className={styles.summaryPanel}><div className={styles.summaryCopy}>
    <header className={styles.cardHeader}><div><h2>{t('journal.summary.title')}</h2><p>{t('journal.summary.description')}</p></div></header>
    <div className={styles.summaryGrid}>{metrics.map(([label, value]) => <div className={styles.summaryMetric} key={label}>
      <span>{t(label)}</span><strong className={value > 0 ? styles.positive : value < 0 ? styles.negative : undefined}>{formatSigned(value, locale)} USDT</strong>
    </div>)}</div>
  </div><JournalSummaryChart locale={locale} summary={summary} t={t} /></section>
}

function JournalFilters({ activeTab, eventType, groupBy, historyDate, onApply, outcome, positionSide, symbol, t, walletDirection }: {
  activeTab: 'episodes' | 'ledger' | 'wallet'; eventType?: JournalLedgerEventType; groupBy: 'day' | 'week'
  historyDate: string
  onApply: (values: Record<string, string | undefined>) => void; outcome?: JournalResult
  positionSide?: JournalEpisodePositionSide; symbol: string; t: Translator; walletDirection?: JournalWalletDirection
}) {
  const [draft, setDraft] = useState({
    eventType: eventType ?? '', group: groupBy, historyDate,
    outcome: outcome ?? '', positionSide: positionSide ?? '', symbol, walletDirection: walletDirection ?? '',
  })
  const [dateInvalid, setDateInvalid] = useState(false)
  const dateInput = useRef<HTMLInputElement>(null)
  function values(nextHistoryDate = draft.historyDate) {
    return activeTab === 'episodes' ? {
      group: draft.group,
      historyDate: nextHistoryDate || undefined,
      outcome: draft.outcome || undefined,
      positionSide: draft.positionSide || undefined,
      symbol: draft.symbol.trim().toUpperCase() || undefined,
    } : activeTab === 'ledger' ? {
      eventType: draft.eventType || undefined,
      historyDate: nextHistoryDate || undefined,
    } : {
      historyDate: nextHistoryDate || undefined,
      walletDirection: draft.walletDirection || undefined,
    }
  }
  return <form className={styles.filters} noValidate onSubmit={(event) => {
    event.preventDefault()
    const invalid = Boolean(dateInput.current?.validity.badInput)
      || (draft.historyDate !== '' && !isValidHistoryDate(draft.historyDate))
    setDateInvalid(invalid)
    if (!invalid) onApply(values())
  }}>
    <label className={styles.field}><span>{t('journal.filters.historyDate')}</span><input
      aria-describedby={dateInvalid ? 'journal-history-date-error' : undefined}
      aria-invalid={dateInvalid || undefined}
      onInput={(event) => setDateInvalid(event.currentTarget.validity.badInput)}
      onChange={(event) => setDraft((value) => ({ ...value, historyDate: event.target.value }))}
      ref={dateInput}
      type="date"
      value={draft.historyDate}
    /></label>
    {activeTab === 'episodes' ? <>
      <label className={styles.field}><span>{t('journal.filters.symbol')}</span><input onChange={(event) => setDraft((value) => ({ ...value, symbol: event.target.value }))} placeholder="BTCUSDT" value={draft.symbol} /></label>
      <label className={styles.field}><span>{t('journal.filters.side')}</span><select onChange={(event) => setDraft((value) => ({ ...value, positionSide: event.target.value }))} value={draft.positionSide}>
        <option value="">{t('journal.filters.all')}</option><option value="BOTH">{t('journal.positionSide.BOTH')}</option><option value="LONG">{t('journal.side.LONG')}</option><option value="SHORT">{t('journal.side.SHORT')}</option>
      </select></label>
      <label className={styles.field}><span>{t('journal.filters.result')}</span><select onChange={(event) => setDraft((value) => ({ ...value, outcome: event.target.value }))} value={draft.outcome}>
        <option value="">{t('journal.filters.all')}</option><option value="PROFIT">{t('journal.result.PROFIT')}</option><option value="LOSS">{t('journal.result.LOSS')}</option><option value="BREAKEVEN">{t('journal.result.BREAKEVEN')}</option>
      </select></label>
      <label className={styles.field}><span>{t('journal.filters.group')}</span><select onChange={(event) => setDraft((value) => ({ ...value, group: event.target.value as 'day' | 'week' }))} value={draft.group}>
        <option value="day">{t('journal.filters.day')}</option><option value="week">{t('journal.filters.week')}</option>
      </select></label>
    </> : activeTab === 'ledger' ? <label className={styles.field}><span>{t('journal.filters.eventType')}</span><select onChange={(event) => setDraft((value) => ({ ...value, eventType: event.target.value }))} value={draft.eventType}>
      <option value="">{t('journal.filters.all')}</option><option value="FUNDING_FEE">{t('journal.ledger.FUNDING_FEE')}</option><option value="FUTURES_WALLET_TRANSFER">{t('journal.ledger.FUTURES_WALLET_TRANSFER')}</option><option value="OTHER">{t('journal.ledger.OTHER')}</option>
    </select></label> : <label className={styles.field}><span>{t('journal.wallet.direction')}</span><select onChange={(event) => setDraft((value) => ({ ...value, walletDirection: event.target.value }))} value={draft.walletDirection}>
      <option value="">{t('journal.filters.all')}</option><option value="DEPOSIT">{t('journal.wallet.DEPOSIT')}</option><option value="WITHDRAWAL">{t('journal.wallet.WITHDRAWAL')}</option>
    </select></label>}
    <div className={styles.filterActions}>
      {draft.historyDate ? <button className={styles.textButton} onClick={() => {
        setDraft((value) => ({ ...value, historyDate: '' }))
        setDateInvalid(false)
        onApply(values(''))
      }} type="button">{t('journal.filters.clearDate')}</button> : null}
      <button className={styles.primaryButton} type="submit">{t('journal.filters.apply')}</button>
    </div>
    {dateInvalid ? <p className={styles.filterError} id="journal-history-date-error" role="alert">{t('journal.filters.invalidDate')}</p> : null}
  </form>
}

function EpisodesContent({ currentPage, groupBy, locale, onPageChange, onRetry, page, status, t }: {
  currentPage: number; groupBy: 'day' | 'week'; locale: Locale; onPageChange: (page: number) => void; onRetry: () => void
  page: JournalPage<JournalEpisode> | null; status: 'loading' | 'success' | 'empty' | 'error'; t: Translator
}) {
  if (status === 'loading') return <Skeleton count={3} label={t('journal.episodes.loading')} />
  if (status === 'error') return <State title={t('journal.episodes.errorTitle')} description={t('journal.episodes.errorDescription')} onRetry={onRetry} t={t} />
  if (status === 'empty' || !page?.items.length) return <State title={t('journal.episodes.emptyTitle')} description={t('journal.episodes.emptyDescription')} t={t} />
  return <><header className={styles.contentHeading}><div><h2>{t('journal.episodes.title')}</h2></div></header>
    <div className={styles.episodeGroups}>{groupEpisodes(page.items, groupBy, locale).map(([label, episodes]) => <section className={styles.episodeGroup} key={label}>
      <h3 className={styles.groupLabel}>{label}</h3>{episodes.map((episode) => <EpisodeCard episode={episode} key={episode.id} locale={locale} t={t} />)}
    </section>)}</div>
    <JournalPagination ariaLabel={t('journal.pagination.label')} currentPage={currentPage}
      onPageChange={onPageChange} t={t} totalPages={page.totalPages} />
  </>
}

function EpisodeCard({ episode, locale, t }: { episode: JournalEpisode; locale: Locale; t: Translator }) {
  return <article className={styles.episodeCard}>
    <div className={styles.episodeIdentity}><div><h3>{episode.symbol}</h3><span className={styles.badge} data-side={episode.direction}>{t(`journal.side.${episode.direction}`)}</span></div><span className={styles.badge} data-result={episode.result}>{t(`journal.result.${episode.result}`)}</span></div>
    <dl className={styles.episodeTimes}>
      <div><dt>{t('journal.episodes.openedAt')}</dt><dd>{formatDateTime(episode.openedAt, locale)}</dd></div><div><dt>{t('journal.episodes.closedAt')}</dt><dd>{formatDateTime(episode.closedAt, locale)}</dd></div>
      <div><dt>{t('journal.episodes.entryPrice')}</dt><dd>{formatOptionalNumber(episode.averageEntryPrice, locale)}</dd></div><div><dt>{t('journal.episodes.exitPrice')}</dt><dd>{formatOptionalNumber(episode.averageExitPrice, locale)}</dd></div>
    </dl>
    <dl className={styles.episodeNumbers}>
      <div><dt>{t('journal.episodes.realizedPnl')}</dt><dd>{formatSigned(episode.realizedPnl, locale)}</dd></div><div><dt>{t('journal.episodes.fee')}</dt><dd>{formatSigned(-Math.abs(episode.fee), locale)}</dd></div>
      <div><dt>{t('journal.episodes.funding')}</dt><dd>{formatSigned(episode.funding, locale)}</dd></div><div><dt>{t('journal.episodes.fills')}</dt><dd>{episode.fillCount}</dd></div>
    </dl>
    <div className={styles.episodeAction}><span>{t('journal.episodes.netPnl')}</span><strong className={episode.netPnl > 0 ? styles.positive : episode.netPnl < 0 ? styles.negative : undefined}>{formatSigned(episode.netPnl, locale)} {episode.pnlAsset}</strong><Link to={`/trading-journal/${episode.id}`}>{t('journal.episodes.detail')} →</Link></div>
    {episode.notePreview ? <p className={styles.notePreview}>{episode.notePreview}</p> : null}
  </article>
}

function LedgerContent({ currentPage, locale, onPageChange, onRetry, page, status, t }: {
  currentPage: number; locale: Locale; onPageChange: (page: number) => void; onRetry: () => void
  page: JournalPage<JournalLedgerEvent> | null; status: 'loading' | 'success' | 'empty' | 'error'; t: Translator
}) {
  if (status === 'loading') return <Skeleton count={3} label={t('journal.episodes.loading')} />
  if (status === 'error') return <State title={t('journal.ledger.errorTitle')} description={t('journal.ledger.errorDescription')} onRetry={onRetry} t={t} />
  return <><header className={styles.contentHeading}><div><h2>{t('journal.ledger.title')}</h2><p>{t('journal.ledger.description')}</p></div></header>
    <p className={styles.ledgerNotice}>{t('journal.ledger.transferNotice')}</p>
    {page?.items.length ? <div className={styles.ledgerList}>{page.items.map((event) => <article className={styles.ledgerItem} key={event.id}>
      <h3>{t(`journal.ledger.${event.eventType}`)}</h3>
      <strong className={`${styles.ledgerAmount} ${event.amount > 0 ? styles.positive : event.amount < 0 ? styles.negative : ''}`}>{formatSigned(event.amount, locale)} {event.asset}</strong>
      <time dateTime={event.occurredAt}>{formatDateTime(event.occurredAt, locale)}</time>
      <p>{event.symbol ?? t('journal.ledger.accountWide')} · {event.incomeType} · {t('journal.ledger.transactionId')} {event.transactionId}</p>
    </article>)}</div> : <div className={styles.state}><p>{t('journal.ledger.empty')}</p></div>}
    {page ? <JournalPagination ariaLabel={t('journal.ledger.paginationLabel')} currentPage={currentPage}
      onPageChange={onPageChange} t={t} totalPages={page.totalPages} /> : null}
  </>
}

function WalletContent({ currentPage, locale, onPageChange, onRetry, page, status, t }: {
  currentPage: number; locale: Locale; onPageChange: (page: number) => void; onRetry: () => void
  page: JournalPage<JournalWalletTransaction> | null; status: 'loading' | 'success' | 'empty' | 'error'; t: Translator
}) {
  if (status === 'loading') return <Skeleton count={3} label={t('journal.wallet.loading')} />
  if (status === 'error') return <State title={t('journal.wallet.errorTitle')} description={t('journal.wallet.errorDescription')} onRetry={onRetry} t={t} />
  return <>
    <header className={styles.contentHeading}><div><h2>{t('journal.wallet.title')}</h2><p>{t('journal.wallet.description')}</p></div></header>
    <p className={styles.walletPrivacyNote}>{t('journal.wallet.privacy')}</p>
    {page?.items.length ? <div className={styles.walletList}>{page.items.map((item) => <article className={styles.walletItem} key={item.id}>
      <header><span className={styles.badge} data-direction={item.direction}>{t(`journal.wallet.${item.direction}`)}</span><strong>{formatNumber(item.amount, locale)} {item.asset}</strong></header>
      <dl>
        <div><dt>{t('journal.wallet.fee')}</dt><dd>{item.withdrawalFee === null ? '—' : `${formatNumber(item.withdrawalFee, locale)} ${item.asset}`}</dd></div>
        <div><dt>{t('journal.wallet.network')}</dt><dd>{item.network ?? '—'}</dd></div>
        <div><dt>{t('journal.wallet.status')}</dt><dd>{t(`journal.wallet.status.${item.status}`)}</dd></div>
        <div><dt>{t('journal.wallet.occurredAt')}</dt><dd><time dateTime={item.occurredAt}>{formatDateTime(item.occurredAt, locale)}</time></dd></div>
        <div><dt>{t('journal.wallet.completedAt')}</dt><dd>{item.completedAt ? <time dateTime={item.completedAt}>{formatDateTime(item.completedAt, locale)}</time> : '—'}</dd></div>
      </dl>
    </article>)}</div> : <div className={styles.state}><p>{t('journal.wallet.empty')}</p></div>}
    {page ? <JournalPagination ariaLabel={t('journal.wallet.paginationLabel')} currentPage={currentPage}
      onPageChange={onPageChange} t={t} totalPages={page.totalPages} /> : null}
  </>
}

function Skeleton({ count, label }: { count: number; label: string }) { return <div aria-label={label} aria-live="polite" className={styles.skeletonList}>{Array.from({ length: count }, (_, index) => <div className={styles.skeleton} key={index} />)}</div> }
function State({ description, onRetry, t, title }: { description: string; onRetry?: () => void; t: Translator; title: string }) { return <div className={styles.state} role="status"><strong>{title}</strong><p>{description}</p>{onRetry ? <button className={styles.secondaryButton} onClick={onRetry} type="button">{t('journal.episodes.retry')}</button> : null}</div> }

function groupEpisodes(episodes: JournalEpisode[], groupBy: 'day' | 'week', locale: Locale) {
  const grouped = new Map<string, JournalEpisode[]>()
  episodes.forEach((episode) => {
    const date = new Date(episode.closedAt ?? episode.openedAt)
    if (groupBy === 'week') date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7))
    const key = date.toISOString().slice(0, 10); grouped.set(key, [...(grouped.get(key) ?? []), episode])
  })
  return Array.from(grouped, ([key, values]) => [new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${key}T00:00:00Z`)), values] as const)
}
function readPositionSide(value: string | null): JournalEpisodePositionSide | undefined { return value === 'BOTH' || value === 'LONG' || value === 'SHORT' ? value : undefined }
function readOutcome(value: string | null): JournalResult | undefined { return value === 'PROFIT' || value === 'LOSS' || value === 'BREAKEVEN' ? value : undefined }
function readLedgerEventType(value: string | null): JournalLedgerEventType | undefined { return value === 'FUNDING_FEE' || value === 'FUTURES_WALLET_TRANSFER' || value === 'OTHER' ? value : undefined }
function readWalletDirection(value: string | null): JournalWalletDirection | undefined { return value === 'DEPOSIT' || value === 'WITHDRAWAL' ? value : undefined }
function formatDateTime(value: string | null | undefined, locale: Locale) { return value ? new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—' }
function formatNumber(value: number, locale: Locale) { return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { maximumFractionDigits: 8 }).format(value) }
function formatOptionalNumber(value: number | null, locale: Locale) { return value === null ? '—' : formatNumber(value, locale) }
function formatSigned(value: number, locale: Locale) { return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { maximumFractionDigits: 2, signDisplay: 'always' }).format(value) }
function formatMessage(message: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce((result, [key, value]) => result.replace(`{${key}}`, String(value)), message)
}
