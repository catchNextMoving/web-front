import { useState, type KeyboardEvent, type PointerEvent } from 'react'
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
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  if (!summary.cumulativeChanges.length) {
    return <div className={styles.chartEmpty}>{t('journal.summary.chartEmpty')}</div>
  }
  const values = summary.cumulativeChanges.map((point) => point.value)
  const axis = createSummaryAxis(values)
  const range = axis.max - axis.min
  const viewBoxWidth = 1200
  const plot = { bottom: 232, left: 12, right: 1074, top: 8 }
  const zeroY = plot.bottom - ((0 - axis.min) / range) * (plot.bottom - plot.top)
  const chartPoints = summary.cumulativeChanges.map((point, index) => {
    const x = summary.cumulativeChanges.length === 1
      ? (plot.left + plot.right) / 2
      : plot.left + index * ((plot.right - plot.left) / (summary.cumulativeChanges.length - 1))
    const y = plot.bottom - ((point.value - axis.min) / range) * (plot.bottom - plot.top)
    return { point, x, y }
  })
  const points = chartPoints.map(({ x, y }) => `${x},${y}`).join(' ')
  const activePoint = activeIndex === null ? null : chartPoints[activeIndex] ?? null
  const activeTransfers = activePoint ? [
    ...(activePoint.point.deposits > 0 ? [{ direction: 'deposit', label: t('journal.summary.deposits'), amount: activePoint.point.deposits }] : []),
    ...(activePoint.point.withdrawals > 0 ? [{ direction: 'withdrawal', label: t('journal.summary.withdrawals'), amount: -activePoint.point.withdrawals }] : []),
  ] : []

  function selectNearestPoint(event: PointerEvent<SVGSVGElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    if (!bounds.width || chartPoints.length === 1) {
      setActiveIndex(0)
      return
    }
    const viewBoxX = ((event.clientX - bounds.left) / bounds.width) * viewBoxWidth
    const ratio = Math.max(0, Math.min(1, (viewBoxX - plot.left) / (plot.right - plot.left)))
    setActiveIndex(Math.round(ratio * (chartPoints.length - 1)))
  }

  function moveActivePoint(event: KeyboardEvent<SVGSVGElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const direction = event.key === 'ArrowLeft' ? -1 : 1
    setActiveIndex((current) => Math.max(0, Math.min(chartPoints.length - 1, (current ?? chartPoints.length - 1) + direction)))
  }

  const tooltipWidth = activeTransfers.length ? 300 : 220
  const tooltipHeight = 60 + activeTransfers.length * 22
  const tooltipX = activePoint
    ? activePoint.x > (plot.left + plot.right) / 2 ? activePoint.x - tooltipWidth - 14 : activePoint.x + 14
    : 0
  const tooltipY = activePoint
    ? Math.max(8, Math.min(activePoint.y - tooltipHeight - 12, plot.bottom - tooltipHeight - 8))
    : 0

  return (
    <figure className={styles.summaryChart}>
      <svg
        aria-label={t('journal.summary.chartAria')}
        aria-description={t('journal.summary.chartTransferLegend')}
        onBlur={() => setActiveIndex(null)}
        onFocus={() => setActiveIndex(chartPoints.length - 1)}
        onKeyDown={moveActivePoint}
        onPointerLeave={() => setActiveIndex(null)}
        onPointerMove={selectNearestPoint}
        role="img"
        tabIndex={0}
        viewBox="0 0 1200 260"
      >
        <defs>
          <linearGradient id="journal-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="1" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="journal-line" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#38bdf8" />
            <stop offset="1" stopColor="#5eead4" />
          </linearGradient>
        </defs>
        {axis.ticks.map((tick) => {
          const y = plot.bottom - ((tick - axis.min) / range) * (plot.bottom - plot.top)
          return <line className={tick === 0 ? styles.zeroLine : styles.summaryGridLine} key={`grid-${tick}`} x1={plot.left} x2={plot.right} y1={y} y2={y} />
        })}
        <polygon fill="url(#journal-area)" points={`${plot.left},${zeroY} ${points} ${plot.right},${zeroY}`} />
        <polyline className={styles.summaryLine} points={points} />
        {chartPoints.map(({ point, x, y }, index) => {
          const hasDeposit = point.deposits > 0
          const hasWithdrawal = point.withdrawals > 0
          if (!hasDeposit && !hasWithdrawal) return null
          const both = hasDeposit && hasWithdrawal
          const pairOffset = x <= plot.left + 22 ? 0 : x >= plot.right - 22 ? -18 : -9
          const depositX = both ? x + pairOffset : x
          const withdrawalX = both ? x + pairOffset + 18 : x
          return <g key={`transfer-${index}`} onPointerEnter={() => setActiveIndex(index)}
            onPointerMove={(event) => { event.stopPropagation(); setActiveIndex(index) }}>
            {hasDeposit ? <g className={styles.summaryTransferDeposit} data-transfer="deposit" transform={`translate(${depositX} ${y})`}>
              <circle r="7.5" /><path d="M-3 0h6M0-3v6" />
            </g> : null}
            {hasWithdrawal ? <g className={styles.summaryTransferWithdrawal} data-transfer="withdrawal" transform={`translate(${withdrawalX} ${y})`}>
              <circle r="7.5" /><path d="M-3 0h6" />
            </g> : null}
          </g>
        })}
        <rect className={styles.summaryChartTitleBackground} height="27" rx="5" width="94" x={plot.left + 6} y="7" />
        <text className={styles.summaryChartTitle} x={plot.left + 14} y="26">{t('journal.summary.chart')}</text>
        <line className={styles.summaryXAxisLine} x1={plot.left} x2={plot.right} y1={plot.bottom} y2={plot.bottom} />
        <line className={styles.summaryAxisLine} x1="1092" x2="1092" y1={plot.top} y2={plot.bottom} />
        {axis.ticks.map((tick) => {
          const y = plot.bottom - ((tick - axis.min) / range) * (plot.bottom - plot.top)
          return <g key={tick}>
            <line className={styles.summaryAxisTick} x1="1086" x2="1098" y1={y} y2={y} />
            <text className={styles.summaryAxisLabel} x="1108" y={y + 4}>{formatSummaryAxisAmount(tick, locale)}</text>
          </g>
        })}
        {activePoint ? (
          <g className={styles.summaryTooltip} pointerEvents="none">
            <line className={styles.summaryCrosshair} x1={activePoint.x} x2={activePoint.x} y1={plot.top} y2={plot.bottom} />
            <circle className={styles.summaryPoint} cx={activePoint.x} cy={activePoint.y} r="5" />
            <g transform={`translate(${tooltipX} ${tooltipY})`}>
              <rect height={tooltipHeight} rx="10" width={tooltipWidth} />
              <text className={styles.summaryTooltipDate} x="12" y="22">{formatDate(activePoint.point.at, locale)}</text>
              <text className={styles.summaryTooltipValue} x="12" y="45">{formatSigned(activePoint.point.value, locale)} USDT</text>
              {activeTransfers.map((transfer, index) => <g className={transfer.direction === 'deposit' ? styles.summaryTooltipDeposit : styles.summaryTooltipWithdrawal} key={transfer.direction}>
                <text x="12" y={69 + index * 22}>{transfer.label}</text>
                <text textAnchor="end" x={tooltipWidth - 12} y={69 + index * 22}>{formatSigned(transfer.amount, locale)} USDT</text>
              </g>)}
            </g>
          </g>
        ) : null}
        <line className={styles.summaryAxisTick} x1={plot.left} x2={plot.left} y1={plot.bottom} y2={plot.bottom + 6} />
        <line className={styles.summaryAxisTick} x1={plot.right} x2={plot.right} y1={plot.bottom} y2={plot.bottom + 6} />
        <text className={styles.summaryDateLabel} x={plot.left} y={plot.bottom + 20}>{formatDate(summary.from, locale)}</text>
        <text className={styles.summaryDateLabel} textAnchor="end" x={plot.right} y={plot.bottom + 20}>{formatDate(new Date(summary.to).getTime() - 1, locale)}</text>
      </svg>
    </figure>
  )
}

function formatSigned(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    maximumFractionDigits: Math.abs(value) > 0 && Math.abs(value) < 1 ? 8 : 2,
    signDisplay: 'always',
  }).format(value)
}

function formatDate(value: string | number, locale: Locale) {
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(value))
}
