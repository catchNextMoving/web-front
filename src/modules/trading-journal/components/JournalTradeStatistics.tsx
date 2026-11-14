import type { Locale, Translator } from '../../../shared/i18n/schema'
import type { JournalTradeStatistics as TradeStatistics } from '../api/tradingJournal.ts'
import styles from './TradingJournal.module.css'

export function JournalTradeStatistics({ locale, refreshing, statistics, t }: {
  locale: Locale
  refreshing: boolean
  statistics: TradeStatistics
  t: Translator
}) {
  const numberFormat = new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { maximumFractionDigits: 2 })
  const groups = [
    { key: 'total', count: 'journal.statistics.totalCount', rate: 'journal.statistics.totalWinRate' },
    { key: 'longTrades', count: 'journal.statistics.longCount', rate: 'journal.statistics.longWinRate' },
    { key: 'shortTrades', count: 'journal.statistics.shortCount', rate: 'journal.statistics.shortWinRate' },
  ] as const
  const notes = [
    t('journal.statistics.description'),
    ...(!refreshing && statistics.total.tradeCount === 0 ? [t('journal.statistics.empty')] : []),
    ...(!refreshing && statistics.total.incompleteFinancialTradeCount > 0 ? [
      t('journal.statistics.incomplete').replace('{count}', numberFormat.format(statistics.total.incompleteFinancialTradeCount)),
    ] : []),
  ].join('\n')

  return <section aria-label={t('journal.statistics.title')} className={styles.tradeStatistics}>
    <header className={styles.statisticsHeading}><h3>
      <button aria-label={t('journal.statistics.info')} aria-describedby="journal-statistics-description"
        className={styles.statisticsInfo} type="button">
        {t('journal.statistics.compactTitle')}
        <span className={styles.statisticsTooltip} id="journal-statistics-description" role="tooltip">{notes}</span>
      </button>
    </h3>
    </header>
    <dl className={styles.tradeStatisticsGrid}>{groups.map((group) => {
      const performance = statistics[group.key]
      const winRate = refreshing ? null : performance.winRate
      return <div className={`${styles.summaryMetric} ${styles.tradeStatisticsPair}`} data-direction={group.key} key={group.key}>
        <div className={styles.tradeCountMetric}><dt>{t(group.count)}</dt><dd>
          <strong>{refreshing ? '—' : numberFormat.format(performance.tradeCount)}</strong>
          {!refreshing ? <span className={styles.tradeOutcomeCounts}>{t('journal.statistics.record')
            .replace('{wins}', numberFormat.format(performance.winningTradeCount))
            .replace('{losses}', numberFormat.format(performance.losingTradeCount))}</span> : null}
        </dd></div>
        <div className={styles.winRateMetric}><dt>{t(group.rate)}</dt><dd>
          <span aria-hidden="true" className={styles.winRatePie} data-empty={winRate === null || undefined}
            style={winRate === null ? undefined : { background: `conic-gradient(var(--win-color) ${winRate}%, var(--pie-remainder) 0)` }} />
          <span>{winRate === null ? '—' : `${numberFormat.format(winRate)}%`}</span>
        </dd></div>
      </div>
    })}</dl>
  </section>
}
