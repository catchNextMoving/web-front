import type { JournalSummary } from '../api/tradingJournal.ts'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import styles from './TradingJournal.module.css'

export function JournalSummaryChart({ locale, summary, t }: {
  locale: Locale
  summary: JournalSummary
  t: Translator
}) {
  if (!summary.cumulativeChanges.length) {
    return <div className={styles.chartEmpty}>{t('journal.summary.chartEmpty')}</div>
  }
  const values = summary.cumulativeChanges.map((point) => point.value)
  const min = Math.min(...values, 0)
  const max = Math.max(...values, 0)
  const range = max - min || 1
  const points = summary.cumulativeChanges.map((point, index) => {
    const x = summary.cumulativeChanges.length === 1 ? 50 : 4 + index * (92 / (summary.cumulativeChanges.length - 1))
    const y = 86 - ((point.value - min) / range) * 72
    return `${x},${y}`
  }).join(' ')
  const last = summary.cumulativeChanges.at(-1)

  return (
    <figure className={styles.summaryChart}>
      <figcaption>
        <span>{t('journal.summary.chart')}</span>
        <strong>{formatSigned(last?.value ?? 0, locale)} USDT</strong>
      </figcaption>
      <svg aria-label={t('journal.summary.chart')} preserveAspectRatio="none" role="img" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="journal-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#38bdf8" stopOpacity="0.34" />
            <stop offset="1" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line className={styles.zeroLine} x1="4" x2="96" y1={86 - ((0 - min) / range) * 72} y2={86 - ((0 - min) / range) * 72} />
        <polygon fill="url(#journal-area)" points={`4,90 ${points} 96,90`} />
        <polyline className={styles.summaryLine} points={points} />
      </svg>
      <div className={styles.summaryChartDates}>
        <time>{formatDate(summary.from, locale)}</time>
        <time>{formatDate(new Date(summary.to).getTime() - 1, locale)}</time>
      </div>
    </figure>
  )
}

function formatSigned(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    maximumFractionDigits: 2,
    signDisplay: 'always',
  }).format(value)
}

function formatDate(value: string | number, locale: Locale) {
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(value))
}
