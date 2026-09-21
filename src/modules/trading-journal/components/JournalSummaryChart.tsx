import type { JournalSummary } from '../api/tradingJournal.ts'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import { createSummaryAxis, formatSummaryAxisAmount } from './summaryAxis.ts'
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
  const axis = createSummaryAxis(values)
  const range = axis.max - axis.min
  const points = summary.cumulativeChanges.map((point, index) => {
    const x = summary.cumulativeChanges.length === 1 ? 49 : 4 + index * (90 / (summary.cumulativeChanges.length - 1))
    const y = 86 - ((point.value - axis.min) / range) * 72
    return `${x},${y}`
  }).join(' ')
  const last = summary.cumulativeChanges.at(-1)

  return (
    <figure className={styles.summaryChart}>
      <figcaption>
        <span>{t('journal.summary.chart')}</span>
        <strong>{formatSigned(last?.value ?? 0, locale)} USDT</strong>
      </figcaption>
      <svg aria-label={t('journal.summary.chartAria')} role="img" viewBox="0 0 124 100">
        <defs>
          <linearGradient id="journal-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#38bdf8" stopOpacity="0.34" />
            <stop offset="1" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line className={styles.zeroLine} x1="4" x2="94" y1={86 - ((0 - axis.min) / range) * 72} y2={86 - ((0 - axis.min) / range) * 72} />
        <polygon fill="url(#journal-area)" points={`4,90 ${points} 94,90`} />
        <polyline className={styles.summaryLine} points={points} />
        <line className={styles.summaryAxisLine} x1="96" x2="96" y1="14" y2="86" />
        {axis.ticks.map((tick) => {
          const y = 86 - ((tick - axis.min) / range) * 72
          return <g key={tick}>
            <line className={styles.summaryAxisTick} x1="94" x2="97" y1={y} y2={y} />
            <text className={styles.summaryAxisLabel} x="99" y={y + 1.5}>{formatSummaryAxisAmount(tick, locale)}</text>
          </g>
        })}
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
