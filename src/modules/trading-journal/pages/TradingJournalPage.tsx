import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { AuthUser } from '../../auth/api'
import { AppHeader, BusinessFooter } from '../../shell/ui'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import { useTradingJournalOverview } from '../model/useTradingJournalOverview.ts'
import type {
  JournalConnection, JournalPage, JournalEpisodeFilters, JournalEpisodePositionSide,
  JournalLedgerEvent, JournalLedgerEventType, JournalLedgerFilters,
  JournalResult, JournalSummary, JournalSync, JournalWalletDirection, JournalWalletFilters,
  JournalWalletTransaction,
} from '../api/tradingJournal.ts'
import { JournalSummaryChart } from '../components/JournalSummaryChart.tsx'
import { JournalTradeStatistics } from '../components/JournalTradeStatistics.tsx'
import { JournalMarketTabs } from '../components/JournalMarketTabs.tsx'
import { JournalPermissionNotice } from '../components/JournalPermissionNotice.tsx'
import { JournalHistoryBackfillNotice } from '../components/JournalHistoryBackfillNotice.tsx'
import { JournalSyncProgress } from '../components/JournalSyncProgress.tsx'
import { hasActiveJournalSync } from '../model/journalSyncStatus.ts'
import { JournalSymbolSummary } from '../components/JournalSymbolSummary.tsx'
import { JournalPeriodControls } from '../components/JournalPeriodControls.tsx'
import { JournalPagination } from '../components/JournalPagination.tsx'
import { JournalEpisodeList, type EpisodeViewMode, type JournalEpisodeMode } from '../components/JournalEpisodeList.tsx'
import { JournalYearCalendar } from '../components/JournalYearCalendar.tsx'
import { JournalMonthCalendar } from '../components/JournalMonthCalendar.tsx'
import {
  createPresetJournalSummaryPeriod,
  journalSummaryPeriodToEpochRange,
  readJournalSummaryPeriod,
  type JournalSummaryPeriod,
} from '../model/journalPeriod.ts'
import { historyDateToEpochRange, isValidHistoryDate } from '../model/historyDate.ts'
import { getLastValidJournalPage, journalPageSize, readJournalPage } from '../model/journalPagination.ts'
import type { JournalEpisodeGroupBy } from '../model/journalEpisodeGroups.ts'
import { calendarDateKeyInTimeZone, resolveJournalGroupTimeZone } from '../model/journalTimeZone.ts'
import type { JournalPermissionIssue } from '../model/journalPermissionIssue.ts'
import styles from '../components/TradingJournal.module.css'

type TradingJournalPageProps = {
  locale: Locale; onGoogleLogin: () => void; onLocaleChange: (locale: Locale) => void
  onLogout: () => void; onWorkspaceClick: () => void; t: Translator; user: AuthUser | null
}

export function TradingJournalPage(props: TradingJournalPageProps) {
  const { locale, t } = props
  const [searchParams, setSearchParams] = useSearchParams()
  const [groupTimeZone] = useState(() => resolveJournalGroupTimeZone())
  const defaultPeriod = useMemo(() => createPresetJournalSummaryPeriod('1m'), [])
  const period = readJournalSummaryPeriod(searchParams, defaultPeriod)
  useEffect(() => {
    if (period.preset === 'all'
      ? searchParams.get('summaryRange') === 'all' && !searchParams.has('summaryFrom') && !searchParams.has('summaryTo')
      : searchParams.get('summaryFrom') === period.from
        && searchParams.get('summaryTo') === period.to
        && searchParams.get('summaryRange') === period.preset) return
    const params = new URLSearchParams(searchParams)
    if (period.preset === 'all') {
      params.delete('summaryFrom')
      params.delete('summaryTo')
    } else {
      params.set('summaryFrom', period.from)
      params.set('summaryTo', period.to)
    }
    params.set('summaryRange', period.preset)
    setSearchParams(params, { preventScrollReset: true, replace: true })
  }, [period.from, period.preset, period.to, searchParams, setSearchParams])
  const symbol = searchParams.get('symbol')?.trim().toUpperCase() || undefined
  const positionSide = readPositionSide(searchParams.get('positionSide'))
  const outcome = readOutcome(searchParams.get('outcome'))
  const episodeMode = readEpisodeMode(searchParams.get('episodeMode'))
  const eventType = readLedgerEventType(searchParams.get('eventType'))
  const walletDirection = readWalletDirection(searchParams.get('walletDirection'))
  const historyDateParam = searchParams.get('historyDate') ?? ''
  const historyDate = isValidHistoryDate(historyDateParam) ? historyDateParam : ''
  const historyRange = useMemo(() => historyDateToEpochRange(historyDate, groupTimeZone), [groupTimeZone, historyDate])
  const episodeViewMode: EpisodeViewMode = searchParams.get('episodeView') === 'detailed' ? 'detailed' : 'compact'
  const [calendarYear, setCalendarYear] = useState(() => Number(historyDate.slice(0, 4)) || new Date().getFullYear())
  const today = calendarDateKeyInTimeZone(new Date(), groupTimeZone)
  const [monthExpanded, setMonthExpanded] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState(() => today.slice(0, 7))
  const monthYear = Number(calendarMonth.slice(0, 4))
  const monthCalendarFilters = useMemo(() => ({
    year: monthYear, groupTimeZone, symbol, positionSide,
    important: episodeMode === 'important' ? true : undefined,
    visibility: episodeMode === 'hidden' ? 'HIDDEN' as const : 'VISIBLE' as const,
  }), [monthYear, groupTimeZone, symbol, positionSide, episodeMode])
  const activeTab = searchParams.get('tab') === 'symbols' ? 'symbols'
    : searchParams.get('tab') === 'ledger' ? 'ledger'
    : searchParams.get('tab') === 'wallet' ? 'wallet' : 'episodes'
  const calendarFilters = useMemo(() => ({
    year: calendarYear,
    groupTimeZone,
    important: episodeMode === 'important' ? true : undefined,
    outcome,
    positionSide,
    symbol,
    visibility: episodeMode === 'hidden' ? 'HIDDEN' as const : 'VISIBLE' as const,
  }), [calendarYear, episodeMode, groupTimeZone, outcome, positionSide, symbol])
  const episodePage = readJournalPage(searchParams.get('page'))
  const ledgerPage = readJournalPage(searchParams.get('ledgerPage'))
  const walletPage = readJournalPage(searchParams.get('walletPage'))
  const summaryRange = useMemo(() => period.preset === 'all' ? null : journalSummaryPeriodToEpochRange({ from: period.from, to: period.to }),
    [period.from, period.preset, period.to])
  const episodeFilters = useMemo<JournalEpisodeFilters>(() => ({
    page: episodePage,
    size: journalPageSize,
    includePreview: episodeViewMode === 'detailed',
    outcome,
    important: episodeMode === 'important' ? true : undefined,
    positionSide,
    symbol,
    visibility: episodeMode === 'hidden' ? 'HIDDEN' : 'VISIBLE',
  }), [episodeMode, episodePage, episodeViewMode, outcome, positionSide, symbol])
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
  const flow = useTradingJournalOverview(episodeFilters, ledgerFilters, walletFilters, summaryRange, groupTimeZone, activeTab,
    calendarFilters, historyDate, { enabled: monthExpanded, filters: monthCalendarFilters })
  const { calendar, calendarStatus, reloadCalendar, calendarRange, dateCalendarStatus, reloadDateCalendar, historyEnabled } = flow

  const updateParams = useCallback((next: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams)
    Object.entries(next).forEach(([key, value]) => value ? params.set(key, value) : params.delete(key))
    setSearchParams(params, { preventScrollReset: true })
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
          <JournalMarketTabs t={t}>
          <ConnectionCard connection={flow.connection} locale={locale} mutationIssue={flow.connectionMutationIssue}
            mutationStatus={flow.connectionMutationStatus}
            onConnect={flow.connect} onDisconnect={flow.disconnect} onReload={flow.reloadConnection}
            onRetrySyncStatus={flow.retrySyncStatus} onStartSync={flow.startSync} onStartHistorySync={flow.startHistorySync}
            status={flow.connectionStatus} sync={flow.sync} syncPollStatus={flow.syncPollStatus} t={t} />
          <div className={styles.historyArea}>
          {!historyEnabled ? <p className={styles.historyLockNotice} id="journal-history-lock" role="status">{t(flow.connectionStatus === 'loading'
            ? 'journal.connection.loading' : flow.connectionStatus === 'error' ? 'journal.connection.historyConnectionError' : 'journal.connection.historyLocked')}</p> : null}
          <fieldset aria-label={t('journal.connection.historyRegion')} aria-describedby={!historyEnabled ? 'journal-history-lock' : undefined}
            className={styles.historyCards} disabled={!historyEnabled} inert={!historyEnabled}>
          <section className={styles.summaryWorkspace}>
            <JournalPeriodControls key={`${period.preset}|${period.from}|${period.to}`} onApply={applyPeriod} period={period} t={t} />
            {historyEnabled ? <SummaryPanel locale={locale} onRetry={flow.reloadSummary} status={flow.summaryStatus} summary={flow.summary} t={t} />
              : <div className={styles.summaryPanel}><p className={styles.state}>{t('journal.connection.historyLocked')}</p></div>}
          </section>
          <section className={styles.contentPanel}>
            <JournalYearCalendar calendar={historyEnabled ? calendar : null} historyYears={flow.connection?.limits.historyYears ?? 3} locale={locale}
              onRetry={reloadCalendar} onYearChange={setCalendarYear} status={historyEnabled ? calendarStatus : 'empty'} year={calendarFilters.year} onSelectDate={(date) => updateParams({
                historyDate: date, page: undefined, tab: undefined,
              })} selectedDate={historyDate} t={t} />
            <JournalMonthCalendar days={historyEnabled ? flow.monthCalendarDays : []} expanded={monthExpanded} locale={locale}
              month={calendarMonth} today={today} onExpandedChange={setMonthExpanded} onMonthChange={setCalendarMonth}
              onRetry={flow.reloadMonthCalendar} status={flow.monthCalendarStatus} t={t} />
            <nav aria-label={t('journal.title')} className={styles.tabs}>
              <button aria-current={activeTab === 'episodes' ? 'page' : undefined} className={activeTab === 'episodes' ? styles.activeTab : undefined} onClick={() => updateParams({ page: undefined, tab: undefined })} type="button">{t('journal.tab.episodes')}</button>
              <button aria-current={activeTab === 'symbols' ? 'page' : undefined} className={activeTab === 'symbols' ? styles.activeTab : undefined} onClick={() => updateParams({ historyDate: undefined, tab: 'symbols' })} type="button">{t('journal.tab.symbols')}</button>
              <button aria-current={activeTab === 'ledger' ? 'page' : undefined} className={activeTab === 'ledger' ? styles.activeTab : undefined} onClick={() => updateParams({ historyDate: undefined, ledgerPage: undefined, tab: 'ledger' })} type="button">{t('journal.tab.ledger')}</button>
              <button aria-current={activeTab === 'wallet' ? 'page' : undefined} className={activeTab === 'wallet' ? styles.activeTab : undefined} onClick={() => updateParams({ historyDate: undefined, tab: 'wallet', walletPage: undefined })} type="button">{t('journal.tab.wallet')}</button>
            </nav>
            {activeTab !== 'symbols' ? <JournalFilters activeTab={activeTab} episodeMode={episodeMode} eventType={eventType} groupBy={groupBy} historyDate={historyDate}
              key={[activeTab, episodeMode, eventType, groupBy, historyDate, outcome, positionSide, symbol, walletDirection].join('|')}
              onApply={(values) => {
                const historyDateChanged = (values.historyDate ?? '') !== historyDate
                updateParams({
                  ...values,
                  ...(historyDateChanged
                    ? { ledgerPage: undefined, page: undefined, walletPage: undefined }
                    : { [activeTab === 'episodes' ? 'page' : activeTab === 'ledger' ? 'ledgerPage' : 'walletPage']: undefined }),
                })
              }}
              outcome={outcome} positionSide={positionSide} symbol={symbol ?? ''} t={t} walletDirection={walletDirection} /> : null}
            {!historyEnabled ? <p className={styles.state}>{t('journal.connection.historyLocked')}</p> : activeTab === 'episodes' ? (<>
              <header className={styles.contentHeading}><h2>{t(episodeMode === 'hidden' ? 'journal.hidden.title' : 'journal.episodes.title')}</h2>
                <div aria-label={t('journal.episodes.viewMode')} className={styles.episodeViewSwitch} role="group">
                  <button aria-pressed={episodeViewMode === 'compact'} onClick={() => updateParams({ episodeView: undefined })} type="button">{t('journal.episodes.compactView')}</button>
                  <button aria-pressed={episodeViewMode === 'detailed'} onClick={() => updateParams({ episodeView: 'detailed' })} type="button">{t('journal.episodes.detailedView')}</button>
                </div>
              </header>
              {historyDate && !calendarRange ? <p className={styles.state} role="status">{t(dateCalendarStatus === 'loading' ? 'journal.calendar.loading' : 'journal.calendar.unavailable')}
                {dateCalendarStatus === 'error' ? <> <button className={styles.textButton} onClick={reloadDateCalendar} type="button">{t('journal.episodes.retry')}</button></> : null}</p> :
              <JournalEpisodeList currentPage={episodePage} episodeMode={episodeMode}
                feedback={flow.episodeMutationFeedback} groupBy={groupBy}
                groupTimeZone={groupTimeZone} hasDateFilter={Boolean(calendarRange)}
                hiddenCounts={flow.hiddenCounts} hiddenCountsStatus={flow.hiddenCountsStatus}
                hiddenGroupScopeKey={flow.hiddenGroupScopeKey} hiddenGroups={flow.hiddenGroups} locale={locale}
                onLoadHiddenGroup={flow.loadHiddenGroup}
                onPageChange={(page) => updateParams({ page: page === 1 ? undefined : String(page) })}
                onRetry={flow.reloadEpisodes} onUpdate={flow.updateEpisode} page={flow.episodes}
                onShowHidden={() => updateParams({ episodeMode: 'hidden', page: undefined })}
                pendingEpisodeIds={flow.pendingEpisodeIds} previousEpisodes={flow.previousEpisodes}
                previousEpisodesStatus={flow.previousEpisodesStatus} status={flow.contentStatus} t={t} viewMode={episodeViewMode} />}
            </>
            ) : activeTab === 'symbols' ? (
              <JournalSymbolSummary locale={locale} onRetry={flow.reloadSymbolSummary}
                status={flow.symbolSummaryStatus} summary={flow.symbolSummary} t={t} />
            ) : activeTab === 'ledger' ? (
              <LedgerContent currentPage={ledgerPage} locale={locale}
                onPageChange={(page) => updateParams({ ledgerPage: page === 1 ? undefined : String(page) })}
                onRetry={flow.reloadLedger} page={flow.ledger} status={flow.ledgerStatus} t={t} />
            ) : (
              <WalletContent currentPage={walletPage} locale={locale}
                onPageChange={(page) => updateParams({ walletPage: page === 1 ? undefined : String(page) })}
                onRetry={flow.reloadWallet} page={flow.walletTransactions} status={flow.walletStatus} t={t} />
            )}
          </section>
          </fieldset>
          </div>
          </JournalMarketTabs>
        </main>
        <BusinessFooter t={t} />
      </div>
    </section>
  )
}

function ConnectionCard({ connection, locale, mutationIssue, mutationStatus, onConnect, onDisconnect, onReload, onRetrySyncStatus,
  onStartSync, onStartHistorySync, status, sync, syncPollStatus, t }: {
  connection: JournalConnection | null; locale: Locale; mutationIssue: JournalPermissionIssue | null
  mutationStatus: 'idle' | 'loading' | 'error'
  onConnect: (input: { apiKey: string; apiSecret: string }) => Promise<boolean>; onDisconnect: () => Promise<void>
  onReload: () => void; onRetrySyncStatus: () => void; onStartSync: () => Promise<void>; onStartHistorySync: () => Promise<void>
  status: 'loading' | 'success' | 'empty' | 'error'; sync: JournalSync | null
  syncPollStatus: 'idle' | 'retrying' | 'error'; t: Translator
}) {
  const [apiKey, setApiKey] = useState('')
  const [apiSecret, setApiSecret] = useState('')
  const [validationError, setValidationError] = useState(false)
  const mutationError = mutationStatus === 'error' ? mutationIssue
    ? <JournalPermissionNotice issue={mutationIssue} t={t} />
    : <p className={styles.errorText} role="alert">{t('journal.connection.connectError')}</p>
    : null
  async function handleConnect(event: FormEvent) {
    event.preventDefault()
    if (!apiKey.trim() || !apiSecret.trim()) { setValidationError(true); return }
    setValidationError(false)
    if (await onConnect({ apiKey: apiKey.trim(), apiSecret })) { setApiKey(''); setApiSecret('') }
  }
  const syncActive = hasActiveJournalSync(sync, connection?.activeSyncId, connection?.historyBackfill?.status)
  const policy = connection ? {
    tier: connection.journalTier,
    ...connection.limits,
  } : null
  return <section className={styles.connectionCard}>
    <header className={styles.cardHeader}>
      <div><h2>{t('journal.connection.title')}</h2><Link className={styles.setupGuideLink} to="/trading-journal/setup-guide">{t('journal.connection.guide')} <span aria-hidden="true">↗</span></Link></div>
      <p className={styles.securityNote}><strong>{t('journal.connection.readOnly')}</strong>{t('journal.connection.secure')}<span className={styles.encryptionNote}>{t('journal.connection.encrypted')}</span></p>
    </header>
    {status === 'loading' ? <Skeleton count={1} label={t('journal.connection.loading')} /> : null}
    {status === 'error' ? <div className={styles.state} role="alert"><strong>{t('journal.connection.connectError')}</strong>
      <button className={styles.secondaryButton} onClick={onReload} type="button">{t('journal.episodes.retry')}</button></div> : null}
    {status === 'success' && connection ? <div className={styles.connectionBody}>
      <div className={styles.connectionStatus}>
        <div className={styles.statusIdentity}><span aria-hidden="true" className={styles.statusDot} data-state={sync?.status ?? connection.status} /><div>
          <strong>{sync?.status === 'WAITING_RATE_LIMIT' ? t('journal.connection.waitingRateLimit') : syncActive ? t('journal.connection.syncing') : sync?.status === 'PARTIALLY_COMPLETED' || sync?.status === 'WAITING_QUOTA' ? t('journal.connection.partiallyCompleted') : sync?.status === 'FAILED' ? t('journal.connection.error') : t('journal.connection.ready')}</strong>
          <span>{t('journal.connection.connectedKey')}: {connection.apiKeyFingerprint}</span>
        </div></div>
        <dl className={styles.statusMeta}>
          <div><dt>{t('journal.connection.importFrom')}</dt><dd>{formatDateTime(sync?.from, locale)}</dd></div>
          <div><dt>{t('journal.connection.lastSynced')}</dt><dd>{formatDateTime(connection.lastSyncedAt, locale)}</dd></div>
          {sync ? <><div><dt>{t('journal.connection.importedFills')}</dt><dd>{sync.importedFills.toLocaleString()}</dd></div><div><dt>{t('journal.connection.importedLedger')}</dt><dd>{sync.importedLedgerEvents.toLocaleString()}</dd></div>
            {sync.importedDeposits !== undefined ? <div><dt>{t('journal.connection.importedDeposits')}</dt><dd>{sync.importedDeposits.toLocaleString()}</dd></div> : null}
            {sync.importedWithdrawals !== undefined ? <div><dt>{t('journal.connection.importedWithdrawals')}</dt><dd>{sync.importedWithdrawals.toLocaleString()}</dd></div> : null}</> : null}
        </dl>
      </div>
      <JournalSyncProgress locale={locale} sync={sync} t={t} />
      <JournalHistoryBackfillNotice history={connection.historyBackfill} locale={locale} t={t} />
      {policy?.tier === 'PAID' && policy.historyYears > 5 ? <p className={styles.syncGuidance}>{t('journal.connection.paidArchiveGuide')}</p> : null}
      {policy ? <section className={styles.retentionPolicy} aria-labelledby="journal-retention-policy-title">
        <header><div><span>{t('journal.connection.policyTitle')}</span><strong id="journal-retention-policy-title">{t(policy.tier === 'FREE' ? 'journal.connection.policyFREE' : 'journal.connection.policyPAID')}</strong></div>
          <p>{t(policy.tier === 'FREE' ? 'journal.connection.freePolicyNote' : 'journal.connection.paidPolicyNote')}</p></header>
        <dl>
          <div><dt>{t('journal.connection.historyPolicy')}</dt><dd>{formatMessage(t('journal.connection.historyYears'), { years: policy.historyYears })}</dd></div>
          <div><dt>{t('journal.connection.fillPolicy')}</dt><dd>
            {connection.storedFills !== undefined ? <><span className={styles.retainedCount}>{formatNumber(connection.storedFills, locale)}</span><span className={styles.retentionLimit}> / {formatNumber(policy.maxFills, locale)}</span></> : formatNumber(policy.maxFills, locale)}
          </dd></div>
          <div title={t('journal.connection.storageDescription')}><dt>{t('journal.connection.ledgerPolicy')}</dt><dd>
            {connection.storedFinancialEvents !== undefined ? <><span className={styles.retainedCount}>{formatNumber(connection.storedFinancialEvents, locale)}</span><span className={styles.retentionLimit}> / {formatNumber(policy.maxLedgerEvents, locale)}</span></> : formatNumber(policy.maxLedgerEvents, locale)}
          </dd></div>
        </dl>
      </section> : null}
      <div className={styles.connectionActions}>
        {!syncActive ? <button className={`${styles.secondaryButton} ${styles.syncButton}`} disabled={mutationStatus === 'loading'} onClick={() => void onStartSync()} type="button">{t('journal.connection.syncNow')}</button> : null}
        {connection.historyBackfill?.status === 'FAILED' ? <button className={styles.secondaryButton}
          disabled={mutationStatus === 'loading' || syncActive} onClick={() => void onStartHistorySync()} type="button">
          {t('journal.connection.retryHistory')}</button> : null}
        <button className={`${styles.textButton} ${styles.disconnectButton}`} disabled={mutationStatus === 'loading' || syncActive} onClick={() => void onDisconnect()} type="button">{t('journal.connection.disconnect')}</button>
      </div>
      {syncPollStatus !== 'idle' ? <p className={styles.errorText} role={syncPollStatus === 'error' ? 'alert' : 'status'}>
        {t(syncPollStatus === 'retrying' ? 'journal.connection.statusRetrying' : 'journal.connection.statusError')}
        {syncPollStatus === 'error' ? <> <button className={styles.textButton} onClick={onRetrySyncStatus} type="button">
          {t('journal.connection.retryStatus')}
        </button></> : null}
      </p> : null}
      {mutationError}
    </div> : null}
    {status === 'success' && !connection ? <form className={styles.connectionForm} onSubmit={handleConnect}>
      <label className={styles.field}><span>{t('journal.connection.apiKey')}</span><input autoComplete="off" onChange={(event) => setApiKey(event.target.value)} value={apiKey} /></label>
      <label className={styles.field}><span>{t('journal.connection.apiSecret')}</span><input autoComplete="new-password" onChange={(event) => setApiSecret(event.target.value)} type="password" value={apiSecret} /></label>
      <button className={`${styles.primaryButton} ${styles.connectButton}`} disabled={mutationStatus === 'loading'} type="submit">{t(mutationStatus === 'loading' ? 'journal.connection.connecting' : 'journal.connection.connect')}</button>
      {validationError ? <p className={styles.errorText} role="alert">{t('journal.connection.secretRequired')}</p> : null}
      {mutationError}
    </form> : null}
  </section>
}

function SummaryPanel({ locale, onRetry, status, summary, t }: {
  locale: Locale
  onRetry: () => void
  status: 'loading' | 'success' | 'empty' | 'error'
  summary: JournalSummary | null
  t: Translator
}) {
  if (status === 'loading' && !summary) return <section className={styles.summaryPanel}><Skeleton count={2} label={t('journal.summary.loading')} /></section>
  if (status === 'error' || !summary) return <section className={styles.summaryPanel}><State title={t('journal.summary.errorTitle')} description={t('journal.summary.errorDescription')} onRetry={onRetry} t={t} /></section>
  const metrics: Array<[Parameters<Translator>[0], number]> = [
    ['journal.summary.realizedPnl', summary.realizedPnl], ['journal.summary.fee', -Math.abs(summary.fee)],
    ['journal.summary.funding', summary.funding], ['journal.summary.deposits', summary.deposits],
    ['journal.summary.withdrawals', -Math.abs(summary.withdrawals)], ['journal.summary.netChange', summary.netChange],
  ]
  return <section aria-busy={status === 'loading'} className={styles.summaryPanel}><div className={styles.summaryCopy}>
    <header className={styles.cardHeader}><h2>{t('journal.summary.title')}</h2>
      {status === 'loading' ? <span className={styles.summaryRefreshing} role="status">{t('journal.summary.loading')}</span> : null}
    </header>
    <div className={styles.summaryGrid}>{metrics.map(([label, value]) => <div className={styles.summaryMetric} key={label}>
      <span>{t(label)}</span><strong className={value > 0 ? styles.positive : value < 0 ? styles.negative : undefined}>{formatSigned(value, locale)} USDT</strong>
    </div>)}</div>
  </div>{summary.tradeStatistics ? <JournalTradeStatistics locale={locale} refreshing={status === 'loading'} statistics={summary.tradeStatistics} t={t} /> : null}
    <JournalSummaryChart locale={locale} summary={summary} t={t} /></section>
}

function JournalFilters({ activeTab, episodeMode, eventType, groupBy, historyDate, onApply, outcome, positionSide, symbol, t, walletDirection }: {
  activeTab: 'episodes' | 'ledger' | 'wallet'; episodeMode: JournalEpisodeMode
  eventType?: JournalLedgerEventType; groupBy: JournalEpisodeGroupBy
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
      historyDate: undefined,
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
  return <form className={styles.filters} data-tab={activeTab} noValidate onSubmit={(event) => {
    event.preventDefault()
    const invalid = Boolean(dateInput.current?.validity.badInput)
      || (draft.historyDate !== '' && !isValidHistoryDate(draft.historyDate))
    setDateInvalid(invalid)
    if (!invalid) onApply(values())
  }}>
    {activeTab === 'episodes' ? <fieldset className={styles.episodeModeControls}>
      <legend>{t('journal.filters.view')}</legend>
      {(['visible', 'important', 'hidden'] as const).map((mode) => <button
        aria-pressed={episodeMode === mode}
        key={mode}
        onClick={() => onApply({ episodeMode: mode === 'visible' ? undefined : mode, historyDate: undefined })}
        type="button"
      >{t(`journal.filters.view.${mode}`)}</button>)}
    </fieldset> : null}
    {activeTab !== 'episodes' ? <label className={styles.field}><span>{t('journal.filters.historyDate')}</span><input
      aria-describedby={dateInvalid ? 'journal-history-date-error' : undefined}
      aria-invalid={dateInvalid || undefined}
      onInput={(event) => setDateInvalid(event.currentTarget.validity.badInput)}
      onChange={(event) => setDraft((value) => ({ ...value, historyDate: event.target.value }))}
      ref={dateInput}
      type="date"
      value={draft.historyDate}
    /></label> : null}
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
      {activeTab !== 'episodes' && draft.historyDate ? <button className={styles.textButton} onClick={() => {
        setDraft((value) => ({ ...value, historyDate: '' }))
        setDateInvalid(false)
        onApply(values(''))
      }} type="button">{t('journal.filters.clearDate')}</button> : null}
      <button className={styles.primaryButton} type="submit">{t('journal.filters.apply')}</button>
    </div>
    {dateInvalid ? <p className={styles.filterError} id="journal-history-date-error" role="alert">{t('journal.filters.invalidDate')}</p> : null}
  </form>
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

function readEpisodeMode(value: string | null): JournalEpisodeMode {
  return value === 'important' || value === 'hidden' ? value : 'visible'
}
function readPositionSide(value: string | null): JournalEpisodePositionSide | undefined { return value === 'BOTH' || value === 'LONG' || value === 'SHORT' ? value : undefined }
function readOutcome(value: string | null): JournalResult | undefined { return value === 'PROFIT' || value === 'LOSS' || value === 'BREAKEVEN' ? value : undefined }
function readLedgerEventType(value: string | null): JournalLedgerEventType | undefined { return value === 'FUNDING_FEE' || value === 'FUTURES_WALLET_TRANSFER' || value === 'OTHER' ? value : undefined }
function readWalletDirection(value: string | null): JournalWalletDirection | undefined { return value === 'DEPOSIT' || value === 'WITHDRAWAL' ? value : undefined }
function formatDateTime(value: string | null | undefined, locale: Locale) { return value ? new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' }).format(new Date(value)) : '—' }
function formatNumber(value: number, locale: Locale) { return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { maximumFractionDigits: 8 }).format(value) }
function formatSigned(value: number, locale: Locale) { return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { maximumFractionDigits: 2, signDisplay: 'always' }).format(value) }
function formatMessage(message: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce((result, [key, value]) => result.replace(`{${key}}`, String(value)), message)
}
