import { useState, type KeyboardEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import type {
  JournalEpisode,
  JournalEpisodeUpdate,
  JournalHiddenEpisodeCounts,
  JournalPage,
} from '../api/tradingJournal.ts'
import {
  groupsWithHiddenCounts,
  journalEpisodeGroupRange,
  type JournalEpisodeGroupBy,
  type JournalHiddenGroupScope,
} from '../model/journalEpisodeGroups.ts'
import { formatJournalPrice } from '../model/formatJournalPrice.ts'
import { formatJournalHoldingDuration } from '../model/formatJournalHoldingDuration.ts'
import { formatJournalDateTime } from '../model/journalTimeZone.ts'
import type {
  JournalEpisodeMutationFeedback,
  JournalHiddenGroupResult,
  JournalLoadStatus,
} from '../model/journalOverviewTypes.ts'
import { JournalPagination } from './JournalPagination.tsx'
import { JournalEpisodeFlagActions } from './JournalEpisodeFlagActions.tsx'
import { JournalEpisodePreview } from './JournalEpisodePreview.tsx'
import styles from './TradingJournal.module.css'

export type JournalEpisodeMode = 'visible' | 'important' | 'hidden'
export type EpisodeViewMode = 'compact' | 'detailed'

type JournalEpisodeListProps = {
  currentPage: number
  episodeMode: JournalEpisodeMode
  feedback: JournalEpisodeMutationFeedback
  groupBy: JournalEpisodeGroupBy
  hiddenCounts: JournalHiddenEpisodeCounts | null
  hiddenCountsStatus: JournalLoadStatus
  hiddenGroupScopeKey: string
  hiddenGroups: Record<string, JournalHiddenGroupResult>
  groupTimeZone: string
  hasDateFilter: boolean
  locale: Locale
  onLoadHiddenGroup: (key: string, range: { fromEpochMs: number; toEpochMs: number }, cursor?: string) => Promise<void>
  onPageChange: (page: number) => void
  onRetry: () => void
  onShowHidden: () => void
  onUpdate: (id: string, input: JournalEpisodeUpdate) => Promise<boolean>
  page: JournalPage<JournalEpisode> | null
  pendingEpisodeIds: Set<string>
  previousEpisodes: JournalEpisode[] | null
  previousEpisodesStatus: JournalLoadStatus
  status: JournalLoadStatus
  t: Translator
  viewMode: EpisodeViewMode
}

export function JournalEpisodeList({ currentPage, episodeMode, feedback, groupBy, hiddenCounts, hiddenCountsStatus,
  hiddenGroupScopeKey, hiddenGroups, groupTimeZone, hasDateFilter, locale, onLoadHiddenGroup, onPageChange, onRetry,
  onShowHidden, onUpdate, page,
  pendingEpisodeIds, previousEpisodes, previousEpisodesStatus, status, t, viewMode }: JournalEpisodeListProps) {
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set())
  if (status === 'loading') return <EpisodeSkeleton label={t('journal.episodes.loading')} />
  if (status === 'error') return <EpisodeState title={t('journal.episodes.errorTitle')}
    description={t('journal.episodes.errorDescription')} onRetry={onRetry} t={t} />
  const episodes = page?.items ?? []
  if (episodeMode === 'hidden' && !episodes.length) return <EpisodeState
    title={t('journal.hidden.emptyTitle')} description={t('journal.hidden.emptyDescription')} t={t} />
  const counts = episodeMode === 'hidden' ? [] : hiddenCounts?.counts ?? []
  const hiddenGroupScope = resolveHiddenGroupScope(
    currentPage, hasDateFilter, page?.totalPages ?? 0, episodes.length, previousEpisodesStatus,
  )
  const groups = groupsWithHiddenCounts(
    episodes, counts, groupBy, locale, groupTimeZone, hiddenGroupScope, previousEpisodes ?? [],
  )
  const totalHidden = counts.reduce((sum, item) => sum + item.count, 0)
  if (!groups.length && totalHidden > 0) return <EpisodeState actionLabel={t('journal.hidden.showAll')}
    description={formatMessage(t('journal.hidden.recoveryDescription'), { count: totalHidden })}
    onAction={onShowHidden} t={t} title={t('journal.hidden.recoveryTitle')} />
  if (!groups.length) return <EpisodeState title={t('journal.episodes.emptyTitle')}
    description={t('journal.episodes.emptyDescription')} t={t} />
  return <>
    {feedback ? <p aria-live="polite" className={styles.episodeFeedback} data-error={feedback !== 'success'} role={feedback === 'success' ? 'status' : 'alert'}>
      {t(feedback === 'limit' ? 'journal.flags.limitError' : feedback === 'error' ? 'journal.flags.error' : 'journal.flags.saved')}
    </p> : null}
    {hiddenCountsStatus === 'error' && episodeMode !== 'hidden' ? <p className={styles.episodeFeedback} data-error="true" role="alert">
      {t('journal.hidden.countError')} <button className={styles.textButton} onClick={onRetry} type="button">{t('journal.episodes.retry')}</button>
    </p> : null}
    <div className={styles.episodeGroups}>{groups.map((group) => {
      const hiddenCount = group.hiddenCount
      const stateKey = `${hiddenGroupScopeKey}:${groupBy}:${group.key}`
      const expanded = expandedGroups.has(stateKey)
      const hiddenGroup = hiddenGroups[stateKey]
      const panelId = `journal-hidden-${groupBy}-${group.key}`
      return <section className={styles.episodeGroup} key={group.key}>
        {viewMode === 'compact' ? <div className={styles.compactGroupHeading}><h3 className={styles.groupLabel}>{group.label}</h3>
          <span>{t('journal.episodes.entryNotional')}</span>
          <span>{t('journal.episodes.timeRange')}</span><span>{t('journal.episodes.holding')}</span><span>{t('journal.episodes.priceRange')}</span>
          <span>{t('journal.episodes.netPnl')}</span><span aria-hidden="true" />
        </div> : <h3 className={styles.groupLabel}>{group.label}</h3>}
        <div className={viewMode === 'compact' ? styles.compactRows : styles.episodeRows}>
          {group.episodes.map((episode) => <EpisodeCard episode={episode} groupTimeZone={groupTimeZone} key={episode.id} locale={locale}
            onUpdate={onUpdate} pending={pendingEpisodeIds.has(episode.id)} t={t} viewMode={viewMode} />)}
        </div>
        {episodeMode !== 'hidden' && hiddenCount > 0 ? <div className={styles.hiddenGroup}>
          <button
            aria-controls={panelId}
            aria-expanded={expanded}
            className={styles.hiddenExpander}
            onClick={() => {
              setExpandedGroups((current) => {
                const next = new Set(current)
                if (expanded) next.delete(stateKey)
                else next.add(stateKey)
                return next
              })
              if (!expanded && !hiddenGroup) void onLoadHiddenGroup(stateKey, journalEpisodeGroupRange(group.key, groupBy, groupTimeZone))
            }}
            type="button"
          >{formatMessage(t(expanded ? 'journal.hidden.collapse' : 'journal.hidden.expand'), { count: hiddenCount })}</button>
          {expanded ? <div className={styles.hiddenGroupPanel} id={panelId}>
            {hiddenGroup?.status === 'loading' ? <p role="status">{t('journal.hidden.loading')}</p> : null}
            {hiddenGroup?.status === 'error' ? <p role="alert">{t('journal.hidden.error')} <button className={styles.textButton}
              onClick={() => void onLoadHiddenGroup(
                stateKey,
                hiddenGroup.range ?? journalEpisodeGroupRange(group.key, groupBy, groupTimeZone),
                hiddenGroup.collection?.nextCursor ?? undefined,
              )} type="button">{t('journal.episodes.retry')}</button></p> : null}
            {hiddenGroup?.collection?.items.map((episode) => <EpisodeCard episode={episode} groupTimeZone={groupTimeZone} key={episode.id} locale={locale}
              onUpdate={onUpdate} pending={pendingEpisodeIds.has(episode.id)} t={t} viewMode={viewMode} />)}
            {hiddenGroup?.collection?.hasMore && hiddenGroup.collection.nextCursor ? <button className={styles.secondaryButton} disabled={hiddenGroup.status === 'loading'}
              onClick={() => void onLoadHiddenGroup(stateKey, hiddenGroup.range, hiddenGroup.collection?.nextCursor ?? undefined)} type="button">
              {t('journal.hidden.more')}
            </button> : null}
          </div> : null}
        </div> : null}
      </section>
    })}</div>
    <JournalPagination ariaLabel={t('journal.pagination.label')} currentPage={currentPage} groupNavigation
      onPageChange={onPageChange} t={t} totalPages={page?.totalPages ?? 0} />
  </>
}

function EpisodeCard({ episode, groupTimeZone, locale, onUpdate, pending, t, viewMode }: {
  episode: JournalEpisode
  groupTimeZone: string
  locale: Locale
  onUpdate: (id: string, input: JournalEpisodeUpdate) => Promise<boolean>
  pending: boolean
  t: Translator
  viewMode: EpisodeViewMode
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const openEpisode = () => navigate(`/trading-journal/${episode.id}`, {
    state: { returnTo: `${location.pathname}${location.search}` },
  })
  const handleCardKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.currentTarget !== event.target || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    openEpisode()
  }
  if (viewMode === 'compact') return <article aria-label={`${episode.symbol} · ${t('journal.episodes.open')}`}
    className={`${styles.episodeCard} ${styles.compactCard}`} onClick={openEpisode} onKeyDown={handleCardKeyDown} role="link" tabIndex={0}>
    <div className={styles.compactIdentity}>
      <div className={styles.compactSymbol}><h3>{episode.symbol}</h3>
        <span className={styles.badge} data-side={episode.direction}>{t(`journal.side.${episode.direction}`)}</span>
        <span className={styles.badge} data-result={episode.closedAt === null ? 'UNREALIZED' : episode.result}>
          {episode.closedAt === null ? t('journal.episodes.unrealized') : episode.result ? t(`journal.result.${episode.result}`) : '-'}
        </span>
      </div>
    </div>
    <div className={styles.compactNotional}><span className={styles.compactNotionalLabel}>{t('journal.episodes.entryNotional')}</span>
      <strong>{formatEntryNotional(episode, locale)}</strong></div>
    <div className={styles.compactRange}><time dateTime={episode.openedAt}>{formatCompactTimestamp(episode.openedAt, locale, groupTimeZone)}</time>
      <span aria-hidden="true">→</span>{episode.closedAt ? <time dateTime={episode.closedAt}>{formatCompactTimestamp(episode.closedAt, locale, groupTimeZone)}</time> : <span>-</span>}</div>
    <div className={styles.holdingDuration}>{formatJournalHoldingDuration(episode.openedAt, episode.closedAt, t)}</div>
    <div className={styles.compactRange}><span>{formatJournalPrice(episode.averageEntryPrice, locale)}</span><span aria-hidden="true">→</span><span>{episode.closedAt ? formatJournalPrice(episode.averageExitPrice, locale) : '-'}</span></div>
    <strong className={`${styles.compactPnl} ${episode.closedAt && episode.netPnl > 0 ? styles.positive : episode.closedAt && episode.netPnl < 0 ? styles.negative : ''}`}>
      {episode.closedAt ? `${formatSigned(episode.netPnl, locale)} ${episode.pnlAsset}` : '-'}
    </strong>
    <JournalEpisodeFlagActions hidden={episode.hidden} important={episode.important}
      onUpdate={(input) => onUpdate(episode.id, input)} pending={pending} t={t} />
  </article>
  return <article aria-label={`${episode.symbol} · ${t('journal.episodes.open')}`} className={styles.episodeCard}
    onClick={openEpisode} onKeyDown={handleCardKeyDown} role="link" tabIndex={0}>
    <div className={styles.episodeIdentity}>
      <div className={styles.episodeSymbolRow}><span aria-hidden="true" className={styles.symbolAvatar}>{episode.symbol.slice(0, 1)}</span>
        <h3>{episode.symbol}</h3><span className={styles.badge} data-side={episode.direction}>{t(`journal.side.${episode.direction}`)}</span>
        {episode.closedAt === null
          ? <span className={styles.badge} data-result="UNREALIZED">{t('journal.episodes.unrealized')}</span>
          : <span className={styles.badge} data-result={episode.result}>{episode.result ? t(`journal.result.${episode.result}`) : '-'}</span>}
      </div>
      <div className={styles.episodeStateBadges}>
        {episode.hidden ? <span className={styles.hiddenBadge}>{t('journal.flags.hidden')}</span> : null}
      </div>
      <dl className={styles.episodePriceGrid}>
        <div><dt>{t('journal.episodes.openedAt')}</dt><dd title={formatJournalDateTime(episode.openedAt, locale, groupTimeZone)}>{formatClock(episode.openedAt, locale, groupTimeZone)}</dd></div>
        <div><dt>{t('journal.episodes.closedAt')}</dt><dd title={formatJournalDateTime(episode.closedAt, locale, groupTimeZone)}>{episode.closedAt ? formatClock(episode.closedAt, locale, groupTimeZone, episode.openedAt) : '-'}</dd></div>
        <div><dt>{t('journal.episodes.holding')}</dt><dd>{formatJournalHoldingDuration(episode.openedAt, episode.closedAt, t)}</dd></div>
        <div><dt>{t('journal.episodes.entryPrice')}</dt><dd>{formatJournalPrice(episode.averageEntryPrice, locale)}</dd></div>
        <div><dt>{t('journal.episodes.exitPrice')}</dt><dd>{episode.closedAt ? formatJournalPrice(episode.averageExitPrice, locale) : '-'}</dd></div>
      </dl>
      <dl className={styles.episodeMinorMetrics}>
        <div><dt>{t('journal.episodes.realizedPnl')}</dt><dd>{formatSigned(episode.realizedPnl, locale)}</dd></div>
        <div><dt>{t('journal.episodes.fee')}</dt><dd>{formatSigned(-Math.abs(episode.fee), locale)}</dd></div>
        <div><dt>{t('journal.episodes.entryNotional')}</dt><dd>{formatEntryNotional(episode, locale)}</dd></div>
      </dl>
    </div>
    <JournalEpisodePreview groupTimeZone={groupTimeZone} locale={locale} preview={episode.preview} t={t} />
    <div className={styles.episodeResult}>
      <JournalEpisodeFlagActions hidden={episode.hidden} important={episode.important}
        onUpdate={(input) => onUpdate(episode.id, input)} pending={pending} t={t} />
      <div className={styles.episodeAction}><span>{t('journal.episodes.netPnl')}</span><strong className={episode.closedAt && episode.netPnl > 0 ? styles.positive : episode.closedAt && episode.netPnl < 0 ? styles.negative : undefined}>{episode.closedAt ? `${formatSigned(episode.netPnl, locale)} ${episode.pnlAsset}` : '-'}</strong></div>
      <div className={styles.episodeResultFoot}><span>{t('journal.episodes.fills')} {episode.fillCount}</span><span>{t('journal.episodes.funding')} {formatSigned(episode.funding, locale)}</span></div>
    </div>
    {episode.notePreview ? <p className={styles.notePreview}>{episode.notePreview}</p> : null}
  </article>
}

function EpisodeSkeleton({ label }: { label: string }) {
  return <div aria-label={label} aria-live="polite" className={styles.skeletonList}>{Array.from({ length: 3 }, (_, index) => <div className={styles.skeleton} key={index} />)}</div>
}

function EpisodeState({ actionLabel, description, onAction, onRetry, t, title }: {
  actionLabel?: string
  description: string
  onAction?: () => void
  onRetry?: () => void
  t: Translator
  title: string
}) {
  return <div className={styles.state} role="status"><strong>{title}</strong><p>{description}</p>{onAction && actionLabel
    ? <button className={styles.secondaryButton} onClick={onAction} type="button">{actionLabel}</button>
    : null}{onRetry
    ? <button className={styles.secondaryButton} onClick={onRetry} type="button">{t('journal.episodes.retry')}</button>
    : null}</div>
}

function formatSigned(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { maximumFractionDigits: 2, signDisplay: 'always' }).format(value)
}
function formatClock(value: string | null, locale: Locale, timeZone: string, compareWith?: string) {
  if (!value) return '—'
  const otherDay = compareWith && new Intl.DateTimeFormat('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone,
  }).format(new Date(value)) !== new Intl.DateTimeFormat('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone,
  }).format(new Date(compareWith))
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    ...(otherDay ? { month: 'numeric', day: 'numeric' } : {}),
    hour: '2-digit', minute: '2-digit', hour12: false, timeZone,
  }).format(new Date(value))
}
function formatCompactTimestamp(value: string, locale: Locale, timeZone: string) {
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone,
  }).format(new Date(value))
}
function formatEntryNotional(episode: JournalEpisode, locale: Locale) {
  if (episode.entryNotional === null || !Number.isFinite(episode.entryNotional)) return '—'
  return `${formatJournalPrice(episode.entryNotional, locale)} ${episode.pnlAsset}`
}
function formatMessage(message: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce((result, [key, value]) => result.replace(`{${key}}`, String(value)), message)
}

function resolveHiddenGroupScope(
  currentPage: number,
  hasDateFilter: boolean,
  totalPages: number,
  visibleEpisodeCount: number,
  previousEpisodesStatus: JournalLoadStatus,
): JournalHiddenGroupScope {
  if (hasDateFilter && visibleEpisodeCount === 0) return 'all'
  if (totalPages <= 1 && visibleEpisodeCount > 0) return 'all'
  if (visibleEpisodeCount === 0) return 'none'
  if (currentPage === 1) return 'newest'
  if (previousEpisodesStatus !== 'success' && previousEpisodesStatus !== 'empty') return 'none'
  if (currentPage >= totalPages) return 'oldest'
  return 'between'
}
