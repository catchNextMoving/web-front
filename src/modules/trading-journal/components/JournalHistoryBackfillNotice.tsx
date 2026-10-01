import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import type { JournalHistoryBackfill } from '../api/tradingJournal.ts'
import { formatJournalDateTime, resolveJournalGroupTimeZone } from '../model/journalTimeZone.ts'
import styles from './TradingJournal.module.css'

export function JournalHistoryBackfillNotice({ history, locale, t }: {
  history: JournalHistoryBackfill | null | undefined; locale: Locale; t: Translator
}) {
  if (!history || (history.status !== 'WAITING_QUOTA' && history.status !== 'FAILED')) return null
  const retryAt = history.retryAt && Number.isFinite(Date.parse(history.retryAt)) ? history.retryAt : null
  const timeZone = resolveJournalGroupTimeZone()
  return <section className={styles.historyBackfillNotice} role="status">
    <strong>{t(history.status === 'WAITING_QUOTA' ? 'journal.connection.historyWaiting' : 'journal.connection.historyFailed')}</strong>
    <p>{t('journal.connection.remainingHistory').replace('{count}', history.remainingWindows.toLocaleString(locale))}</p>
    {history.status === 'WAITING_QUOTA' ? <>
      {retryAt ? <p>{t('journal.connection.historyResumeAt')}: <time dateTime={retryAt}>
        {formatJournalDateTime(retryAt, locale, timeZone)} ({timeZone})
      </time></p> : null}
      <p>{t('journal.connection.historyResumeHint')}</p>
    </> : <p>{t('journal.connection.historyRetryHint')}</p>}
  </section>
}
