import type { Translator } from '../../../shared/types'
import type { JournalSync, JournalSyncWindow } from '../api/tradingJournal.ts'
import { journalPermissionIssueFromSync } from '../model/journalPermissionIssue.ts'
import { JournalPermissionNotice } from './JournalPermissionNotice.tsx'
import styles from './TradingJournal.module.css'

const activeStatuses = new Set<JournalSyncWindow['status']>(['REQUESTING', 'POLLING', 'READY'])
const issueStatuses = new Set<JournalSyncWindow['status']>(['REQUEST_UNCERTAIN', 'FAILED'])

export function JournalSyncProgress({ sync, t }: { sync: JournalSync | null; t: Translator }) {
  if (!sync || sync.status === 'COMPLETED') return null

  const active = sync.status === 'QUEUED' || sync.status === 'RUNNING'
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
      {active ? <p className={styles.syncCurrent} role="status">{current
        ? <>{t('journal.connection.currentWindow')}: {t(`journal.syncWindow.${current.kind}`)} · {t(`journal.syncWindow.status.${current.status}`)}</>
        : t('journal.connection.waitingWindow')}</p> : null}
      {waitingQuota ? <p className={styles.syncCurrent} role="status">{t('journal.connection.quotaResumeHint')}</p> : null}
    </> : null}
    {active ? <p className={styles.syncCurrent}>{t('journal.connection.backgroundSync')}</p> : null}
    {permissionIssue ? <JournalPermissionNotice issue={permissionIssue} t={t} /> : firstIssue ? <p className={styles.syncIssue} role="alert">
      {t('journal.connection.windowIssues').replace('{count}', String(issues.length))} · {t(`journal.syncWindow.${firstIssue.kind}`)} · {t(`journal.syncWindow.status.${firstIssue.status}`)}
      {firstIssue.errorCode ? <> · <code>{firstIssue.errorCode}</code></> : null}
    </p> : !active && sync.errorCode ? <p className={styles.syncIssue} role="alert">
      {t('journal.connection.syncErrorCode')}: <code>{sync.errorCode}</code>
    </p> : null}
  </div>
}
