import type { Translator } from '../../../shared/types'
import type { JournalPermissionIssue } from '../model/journalPermissionIssue.ts'
import styles from './TradingJournal.module.css'

export function JournalPermissionNotice({ issue, t }: { issue: JournalPermissionIssue; t: Translator }) {
  return <div className={styles.permissionNotice} role="alert">
    <strong>{t(issue.kind === 'unsafe' ? 'journal.connection.unsafePermissions' : 'journal.connection.permissionsUnverified')}</strong>
    <p>{t(issue.kind === 'unsafe' ? 'journal.connection.disableWritePermissions' : 'journal.connection.retryPermissionCheck')}</p>
    {issue.kind === 'unsafe' && issue.enabledPermissions.length > 0 ? <div className={styles.enabledPermissions}>
      <span>{t('journal.connection.enabledPermissions')}</span>
      <ul>{issue.enabledPermissions.map((permission) => <li key={permission}><code>{permission}</code></li>)}</ul>
    </div> : null}
  </div>
}
