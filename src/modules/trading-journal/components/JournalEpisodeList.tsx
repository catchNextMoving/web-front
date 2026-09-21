import { useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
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
import { formatJournalDateTime } from '../model/journalTimeZone.ts'
import type {
  JournalEpisodeMutationFeedback,
  JournalHiddenGroupResult,
  JournalLoadStatus,
} from '../model/useTradingJournalOverview.ts'
import { JournalPagination } from './JournalPagination.tsx'
import styles from './TradingJournal.module.css'

export type JournalEpisodeMode = 'visible' | 'important' | 'hidden'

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
}

export function JournalEpisodeList({ currentPage, episodeMode, feedback, groupBy, hiddenCounts, hiddenCountsStatus,
  hiddenGroupScopeKey, hiddenGroups, groupTimeZone, hasDateFilter, locale, onLoadHiddenGroup, onPageChange, onRetry,
  onShowHidden, onUpdate, page,
  pendingEpisodeIds, previousEpisodes, previousEpisodesStatus, status, t }: JournalEpisodeListProps) {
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
    <header className={styles.contentHeading}><div><h2>{t(episodeMode === 'hidden' ? 'journal.hidden.title' : 'journal.episodes.title')}</h2></div></header>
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
        <h3 className={styles.groupLabel}>{group.label}</h3>
        {group.episodes.map((episode) => <EpisodeCard episode={episode} groupTimeZone={groupTimeZone} key={episode.id} locale={locale}
          onUpdate={onUpdate} pending={pendingEpisodeIds.has(episode.id)} t={t} />)}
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
              onUpdate={onUpdate} pending={pendingEpisodeIds.has(episode.id)} t={t} />)}
            {hiddenGroup?.collection?.hasMore && hiddenGroup.collection.nextCursor ? <button className={styles.secondaryButton} disabled={hiddenGroup.status === 'loading'}
              onClick={() => void onLoadHiddenGroup(stateKey, hiddenGroup.range, hiddenGroup.collection?.nextCursor ?? undefined)} type="button">
              {t('journal.hidden.more')}
            </button> : null}
          </div> : null}
        </div> : null}
      </section>
    })}</div>
    <JournalPagination ariaLabel={t('journal.pagination.label')} currentPage={currentPage}
      onPageChange={onPageChange} t={t} totalPages={page?.totalPages ?? 0} />
  </>
}

function EpisodeCard({ episode, groupTimeZone, locale, onUpdate, pending, t }: {
  episode: JournalEpisode
  groupTimeZone: string
  locale: Locale
  onUpdate: (id: string, input: JournalEpisodeUpdate) => Promise<boolean>
  pending: boolean
  t: Translator
}) {
  const navigate = useNavigate()
  const importantLabel = t(episode.important ? 'journal.flags.unmarkImportant' : 'journal.flags.markImportant')
  const hiddenLabel = t(episode.hidden ? 'journal.flags.unhide' : 'journal.flags.hide')
  const openEpisode = () => navigate(`/trading-journal/${episode.id}`)
  const handleCardKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.currentTarget !== event.target || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    openEpisode()
  }
  return <article aria-label={`${episode.symbol} · ${t('journal.episodes.open')}`} className={styles.episodeCard}
    onClick={openEpisode} onKeyDown={handleCardKeyDown} role="link" tabIndex={0}>
    <div className={styles.episodeIdentity}>
      <div><h3>{episode.symbol}</h3><span className={styles.badge} data-side={episode.direction}>{t(`journal.side.${episode.direction}`)}</span></div>
      <div className={styles.episodeStateBadges}>
        {episode.closedAt === null
          ? <span className={styles.badge} data-result="UNREALIZED">{t('journal.episodes.unrealized')}</span>
          : <span className={styles.badge} data-result={episode.result}>{t(`journal.result.${episode.result}`)}</span>}
        {episode.important ? <span className={styles.importantBadge}>★ {t('journal.flags.important')}</span> : null}
        {episode.hidden ? <span className={styles.hiddenBadge}>{t('journal.flags.hidden')}</span> : null}
      </div>
      <div className={styles.episodeFlagActions}>
        <button aria-label={importantLabel} aria-pressed={episode.important} disabled={pending}
          onClick={(event) => { event.stopPropagation(); void onUpdate(episode.id, { important: !episode.important }) }} title={importantLabel} type="button">
          <span aria-hidden="true">{episode.important ? '★' : '☆'}</span>{importantLabel}
        </button>
        <button aria-label={hiddenLabel} aria-pressed={episode.hidden} disabled={pending}
          onClick={(event) => { event.stopPropagation(); void onUpdate(episode.id, { hidden: !episode.hidden }) }} title={hiddenLabel} type="button">
          <span aria-hidden="true">{episode.hidden ? '↩' : '⊘'}</span>{hiddenLabel}
        </button>
      </div>
    </div>
    <dl className={styles.episodeTimes}>
      <div><dt>{t('journal.episodes.openedAt')}</dt><dd>{formatJournalDateTime(episode.openedAt, locale, groupTimeZone)}</dd></div><div><dt>{t('journal.episodes.closedAt')}</dt><dd>{formatJournalDateTime(episode.closedAt, locale, groupTimeZone)}</dd></div>
      <div><dt>{t('journal.episodes.entryPrice')}</dt><dd>{formatJournalPrice(episode.averageEntryPrice, locale)}</dd></div><div><dt>{t('journal.episodes.exitPrice')}</dt><dd>{formatJournalPrice(episode.averageExitPrice, locale)}</dd></div>
    </dl>
    <dl className={styles.episodeNumbers}>
      <div><dt>{t('journal.episodes.realizedPnl')}</dt><dd>{formatSigned(episode.realizedPnl, locale)}</dd></div><div><dt>{t('journal.episodes.fee')}</dt><dd>{formatSigned(-Math.abs(episode.fee), locale)}</dd></div>
      <div><dt>{t('journal.episodes.funding')}</dt><dd>{formatSigned(episode.funding, locale)}</dd></div><div><dt>{t('journal.episodes.fills')}</dt><dd>{episode.fillCount}</dd></div>
    </dl>
    <div className={styles.episodeAction}><span>{t('journal.episodes.netPnl')}</span><strong className={episode.netPnl > 0 ? styles.positive : episode.netPnl < 0 ? styles.negative : undefined}>{formatSigned(episode.netPnl, locale)} {episode.pnlAsset}</strong></div>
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
