import { useId } from 'react'
import {
  getAssetClassLabel,
  getInstrumentTypeLabel,
} from '../../market/model'
import type {
  ChartInputPattern,
  ChartSourceDateRange,
  ExtractionMethod,
  PatternPoint,
} from '../../search/model'
import type { Translator } from '../../../shared/types'
import styles from './Workspace.module.css'

export function InputPatternCard({ pattern, t }: { pattern: ChartInputPattern; t: Translator }) {
  const sourceChart = pattern.sourceChart
  const confidenceValue = normalizePercent(sourceChart?.confidence ?? pattern.confidence)
  const dateRange = formatDateRange(sourceChart?.dateRange ?? null)
  const displayProfile = getInputPatternDisplayProfile(pattern, t)
  const items = [
    {
      label: displayProfile.identityLabel,
      value: displayProfile.identityValue,
    },
    {
      label: t('marketChart.timeframe'),
      value: (sourceChart?.interval ?? pattern.timeframe)?.toUpperCase()
        ?? t('workspace.inputPattern.unknown'),
    },
    {
      label: t('marketChart.assetClass'),
      value: formatAssetClass(sourceChart?.assetClass ?? pattern.assetClass, t),
    },
    {
      label: displayProfile.instrumentTypeLabel,
      value: formatInstrumentType(sourceChart?.instrumentType ?? pattern.instrumentType, t),
    },
    {
      label: t('workspace.inputPattern.pointCount'),
      value: formatPointCount(pattern.pointCount, t),
      repeatedInHeader: Boolean(pattern.pointCount),
    },
  ]

  return (
    <details className={styles.inputPatternCard} data-timeline-detail="input-pattern" open>
      <summary className={styles.inputPatternHeader}>
        <span className={styles.inputPatternTitle}>
          <span aria-hidden="true" className={styles.inputPatternIcon} />
          <strong>{t('workspace.inputPattern.title')}</strong>
          {pattern.extractionMethod ? (
            <small className={styles.inputPatternMethod}>
              {formatExtractionMethod(pattern.extractionMethod, t)}
            </small>
          ) : null}
          {pattern.pointCount ? <small>{formatPointCount(pattern.pointCount, t)}</small> : null}
        </span>
        <span className={styles.inputPatternToggle}>{t('workspace.inputPattern.details')}</span>
      </summary>
      <div className={styles.inputPatternBody}>
        <InputPatternGraph dateRange={dateRange} points={pattern.points} t={t} />
        <dl className={styles.inputPatternMetrics}>
          {items.map((item) => (
            <div className={item.repeatedInHeader ? styles.inputPatternRepeatedMetric : undefined} key={item.label}>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
          <div className={styles.inputPatternConfidence}>
            <dt>{t('workspace.inputPattern.confidence')}</dt>
            <dd>
              <span>{confidenceValue === null ? t('workspace.inputPattern.unknown') : `${confidenceValue}%`}</span>
              <span className={styles.confidenceTrack} aria-hidden="true">
                <span style={{ width: `${confidenceValue ?? 0}%` }} />
              </span>
            </dd>
          </div>
        </dl>
      </div>
    </details>
  )
}

function getInputPatternDisplayProfile(pattern: ChartInputPattern, t: Translator) {
  const sourceChart = pattern.sourceChart
  const assetClass = sourceChart?.assetClass ?? pattern.assetClass
  const unknown = t('workspace.inputPattern.unknown')

  if (assetClass === 'equity') {
    return {
      identityLabel: t('workspace.inputPattern.instrument'),
      identityValue: sourceChart?.instrumentName ?? sourceChart?.symbol ?? pattern.symbol ?? unknown,
      instrumentTypeLabel: t('workspace.inputPattern.equityInstrumentType'),
    }
  }

  return {
    identityLabel: t('marketChart.symbol'),
    identityValue: sourceChart?.symbol ?? pattern.symbol ?? unknown,
    instrumentTypeLabel: t('marketChart.instrumentType'),
  }
}

function InputPatternGraph({
  dateRange,
  points,
  t,
}: {
  dateRange: string | null
  points: PatternPoint[]
  t: Translator
}) {
  const gradientId = useId()
  const chartPoints = points.length > 1 ? points : []

  if (chartPoints.length === 0) {
    return (
      <div className={`${styles.inputPatternGraph} ${styles.inputPatternGraphEmpty}`}>
        <InputPatternDateRange dateRange={dateRange} t={t} />
      </div>
    )
  }

  const width = 640
  const height = 210
  const padding = 14
  const minY = Math.min(...chartPoints.map((point) => point.y))
  const maxY = Math.max(...chartPoints.map((point) => point.y))
  const rangeY = maxY - minY || 1
  const minX = Math.min(...chartPoints.map((point) => point.x))
  const maxX = Math.max(...chartPoints.map((point) => point.x))
  const rangeX = maxX - minX || 1
  const svgPoints = chartPoints.map((point, index) => {
    const normalizedX = maxX === minX ? index / (chartPoints.length - 1 || 1) : (point.x - minX) / rangeX
    const x = padding + normalizedX * (width - padding * 2)
    const y = padding + (1 - ((point.y - minY) / rangeY)) * (height - padding * 2)

    return { x, y }
  })
  const linePath = svgPoints.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')
  const areaPath = `${linePath} L ${width - padding} ${height - padding} L ${padding} ${height - padding} Z`
  const middleY = height / 2

  return (
    <div className={styles.inputPatternGraph}>
      <InputPatternDateRange dateRange={dateRange} t={t} />
      <svg aria-hidden="true" preserveAspectRatio="none" viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#2f87ff" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#2f87ff" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <line className={styles.inputPatternGridLine} x1={padding} x2={width - padding} y1={middleY} y2={middleY} />
        <path className={styles.inputPatternArea} d={areaPath} style={{ fill: `url(#${gradientId})` }} />
        <path className={styles.inputPatternLine} d={linePath} />
      </svg>
    </div>
  )
}

function InputPatternDateRange({ dateRange, t }: { dateRange: string | null; t: Translator }) {
  return dateRange ? (
    <span
      aria-label={`${t('workspace.inputPattern.dateRange')}: ${dateRange}`}
      className={styles.inputPatternDateRange}
    >
      {dateRange}
    </span>
  ) : null
}

function formatExtractionMethod(value: ExtractionMethod, t: Translator) {
  const messageKey = {
    database: 'workspace.inputPattern.extractionMethod.database',
    database_with_image_tail: 'workspace.inputPattern.extractionMethod.databaseWithImageTail',
    image_fallback: 'workspace.inputPattern.extractionMethod.imageFallback',
  } as const

  return t(messageKey[value])
}

function formatAssetClass(value: string | null, t: Translator) {
  return value ? getAssetClassLabel(value, t) : t('workspace.inputPattern.unknown')
}

function formatInstrumentType(value: string | null, t: Translator) {
  return value ? getInstrumentTypeLabel(value, t) : t('workspace.inputPattern.unknown')
}

function formatPointCount(value: number | null, t: Translator) {
  return value === null
    ? t('workspace.inputPattern.unknown')
    : `${Math.round(value)} ${t('workspace.inputPattern.pointUnit')}`
}

function formatDateRange(dateRange: ChartSourceDateRange | null) {
  if (!dateRange) {
    return null
  }

  const start = formatSourceDate(dateRange.startTime)
  const end = formatSourceDate(dateRange.endTime)

  if (!start && !end) {
    return null
  }

  return [start ?? '?', end ?? '?'].join(' – ')
}

function formatSourceDate(value: string | null) {
  if (!value) {
    return null
  }

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toISOString().slice(0, 10)
}

function normalizePercent(value: number | null) {
  if (value === null) {
    return null
  }

  const percent = value <= 1 ? value * 100 : value
  return Math.max(0, Math.min(100, Math.round(percent)))
}
