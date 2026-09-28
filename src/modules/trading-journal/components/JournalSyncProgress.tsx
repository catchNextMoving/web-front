import type { Translator } from '../../../shared/types'
import type { Locale } from '../../../shared/i18n/schema'
import type { JournalSync, JournalSyncWindow } from '../api/tradingJournal.ts'
import { journalPermissionIssueFromSync } from '../model/journalPermissionIssue.ts'
import { isJournalSyncActive } from '../model/journalSyncStatus.ts'
import { formatJournalDateTime, resolveJournalGroupTimeZone } from '../model/journalTimeZone.ts'
import { JournalPermissionNotice } from './JournalPermissionNotice.tsx'
import styles from './TradingJournal.module.css'

const activeStatuses = new Set<JournalSyncWindow['status']>(['REQUESTING', 'POLLING', 'READY'])
const issueStatuses = new Set<JournalSyncWindow['status']>(['REQUEST_UNCERTAIN', 'FAILED'])

export function JournalSyncProgress({ locale = 'ko', sync, t }: { locale?: Locale; sync: JournalSync | null; t: Translator }) {
  if (!sync || sync.status === 'COMPLETED') return null

  const active = isJournalSyncActive(sync.status)
  const waitingRateLimit = sync.status === 'WAITING_RATE_LIMIT'
  const retryAt = sync.retryAt && Number.isFinite(Date.parse(sync.retryAt)) ? sync.retryAt : null
  const waitingQuota = sync.status === 'WAITING_QUOTA'
  const current = sync.windows.find((window) => activeStatuses.has(window.status))
    ?? sync.windows.find((window) => window.status === 'REQUESTED')
  const issues = sync.windows.filter((window) => issueStatuses.has(window.status))
  const firstIssue = issues[0]
  const total = Math.max(0, sync.totalWindows)
  const completed = Math.min(Math.max(0, sync.completedWindows), total)
  const progress = total ? completed / total * 100 : 0
  const permissionIssue = journalPermissionIssueFromSync(sync)
  if (!active && !waitingQuota && !firstIssue && !sync.errorCode && !permissionIssue) return null

  return <div className={styles.syncProgress}>
    {active || waitingQuota ? <>
      <div className={styles.progressLabel}><span>{t('journal.connection.syncProgressLabel')}</span><strong>{completed} / {total}</strong></div>
      <div aria-label={t('journal.connection.progress')} aria-valuemax={total || undefined} aria-valuemin={0}
        aria-valuenow={total ? completed : undefined} className={styles.progressTrack} role="progressbar">
        <span className={styles.progressFill} style={{ width: `${progress}%` }} />
      </div>
      {active && !waitingRateLimit ? <p className={styles.syncCurrent} role="status">{current
        ? <>{t('journal.connection.currentWindow')}: {t(`journal.syncWindow.${current.kind}`)} · {t(`journal.syncWindow.status.${current.status}`)}</>
        : t('journal.connection.waitingWindow')}</p> : null}
      {waitingQuota ? <p className={styles.syncCurrent} role="status">{t('journal.connection.quotaResumeHint')}</p> : null}
      {waitingRateLimit ? <div className={styles.syncCurrent} role="status">
        <p>{t('journal.connection.rateLimitResumeHint')}</p>
        {retryAt ? <p>{t('journal.connection.nextAttemptAt')}: <time dateTime={retryAt}>
          {formatJournalDateTime(retryAt, locale, resolveJournalGroupTimeZone())}
        </time></p> : null}
        <p>{t('journal.connection.nextAttemptHint')}</p>
      </div> : null}
    </> : null}
    {active ? <p className={styles.syncCurrent}>{t('journal.connection.backgroundSync')}</p> : null}
    {permissionIssue ? <JournalPermissionNotice issue={permissionIssue} t={t} /> : firstIssue && !waitingRateLimit ? <p className={styles.syncIssue} role="alert">
      {t('journal.connection.windowIssues').replace('{count}', String(issues.length))} · {t(`journal.syncWindow.${firstIssue.kind}`)} · {t(`journal.syncWindow.status.${firstIssue.status}`)}
      {firstIssue.errorCode ? <> · <code>{firstIssue.errorCode}</code></> : null}
    </p> : !active && sync.errorCode ? <p className={styles.syncIssue} role="alert">
      {t('journal.connection.syncErrorCode')}: <code>{sync.errorCode}</code>
    </p> : null}
  </div>
}
