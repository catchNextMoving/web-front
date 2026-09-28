import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import type { JournalSymbolSummary as SymbolSummary } from '../api/tradingJournal.ts'
import type { JournalLoadStatus } from '../model/journalOverviewTypes.ts'
import styles from './TradingJournal.module.css'

export function JournalSymbolSummary({ locale, onRetry, status, summary, t }: {
  locale: Locale
  onRetry: () => void
  status: JournalLoadStatus
  summary: SymbolSummary | null
  t: Translator
}) {
  return <section aria-labelledby="journal-symbol-summary-title">
    <header className={styles.contentHeading}><div>
      <h2 id="journal-symbol-summary-title">{t('journal.symbols.title')}</h2>
      <p>{t('journal.symbols.description')}</p>
    </div></header>
    {status === 'loading' ? <div aria-live="polite" className={styles.skeletonList} role="status">{t('journal.symbols.loading')}</div> : null}
    {status === 'error' ? <div className={styles.state} role="alert"><strong>{t('journal.symbols.errorTitle')}</strong>
      <p>{t('journal.symbols.errorDescription')}</p>
      <button className={styles.secondaryButton} onClick={onRetry} type="button">{t('journal.episodes.retry')}</button>
    </div> : null}
    {(status === 'empty' || status === 'success' && !summary?.items.length) ? <div className={styles.state} role="status">
      <strong>{t('journal.symbols.emptyTitle')}</strong><p>{t('journal.symbols.emptyDescription')}</p>
    </div> : null}
    {status === 'success' && summary?.items.length ? <div className={styles.symbolSummaryTableWrap}>
      <table aria-label={t('journal.symbols.title')} className={styles.symbolSummaryTable}>
        <thead><tr>
          <th scope="col">{t('journal.symbols.symbol')}</th>
          <th scope="col">{t('journal.symbols.pnlAsset')}</th>
          <th scope="col">{t('journal.symbols.closedCount')}</th>
          <th scope="col">{t('journal.symbols.grossProfit')}</th>
          <th scope="col">{t('journal.symbols.grossLoss')}</th>
          <th scope="col">{t('journal.symbols.netPnl')}</th>
        </tr></thead>
        <tbody>{summary.items.map((item) => <tr key={`${item.symbol}:${item.pnlAsset}`}>
          <th scope="row"><strong>{item.symbol}</strong>
            {item.incompleteFinancialEpisodeCount > 0 ? <small className={styles.symbolSummaryWarning}>
              {t('journal.symbols.incomplete')} {formatCount(item.incompleteFinancialEpisodeCount, locale)}
            </small> : null}
          </th>
          <td>{item.pnlAsset}</td>
          <td>{formatCount(item.closedEpisodeCount, locale)}</td>
          <td className={styles.positive}>{formatAmount(item.grossProfit, locale)} {item.pnlAsset}</td>
          <td className={styles.negative}>{formatAmount(-item.grossLoss, locale)} {item.pnlAsset}</td>
          <td className={item.netPnl > 0 ? styles.positive : item.netPnl < 0 ? styles.negative : undefined}>
            <strong>{formatAmount(item.netPnl, locale)} {item.pnlAsset}</strong>
          </td>
        </tr>)}</tbody>
      </table>
    </div> : null}
  </section>
}

function formatCount(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US').format(value)
}

function formatAmount(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    maximumFractionDigits: Math.abs(value) > 0 && Math.abs(value) < 1 ? 8 : 2,
    signDisplay: 'always',
  }).format(value)
}
