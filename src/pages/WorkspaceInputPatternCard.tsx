import { useId } from 'react'
import type { AssetClass, MarketInstrumentType } from '../lib/api/marketData'
import { getAssetClassLabel, getInstrumentTypeLabel } from '../features/market/marketLabels'
import type { ChartInputPattern, ExtractionMethod, PatternPoint } from '../features/search/chartSearchResponse'
import type { Translator } from '../types'
import styles from './WorkspacePage.module.css'

export function InputPatternCard({ pattern, t }: { pattern: ChartInputPattern; t: Translator }) {
  const confidenceValue = normalizePercent(pattern.confidence)
  const items = [
    { label: t('marketChart.assetClass'), value: formatAssetClass(pattern.assetClass, t) },
    { label: t('marketChart.symbol'), value: pattern.symbol ?? t('workspace.inputPattern.unknown') },
    { label: t('marketChart.timeframe'), value: pattern.timeframe?.toUpperCase() ?? t('workspace.inputPattern.unknown') },
    { label: t('workspace.inputPattern.pointCount'), value: formatPointCount(pattern.pointCount, t) },
    { label: t('marketChart.instrumentType'), value: formatInstrumentType(pattern.instrumentType, t) },
  ]

  return (
    <details className={styles.inputPatternCard} open>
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
        <InputPatternGraph points={pattern.points} />
        <dl className={styles.inputPatternMetrics}>
          {items.map((item) => (
            <div key={item.label}>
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

function InputPatternGraph({ points }: { points: PatternPoint[] }) {
  const gradientId = useId()
  const chartPoints = points.length > 1 ? points : []

  if (chartPoints.length === 0) {
    return <div className={`${styles.inputPatternGraph} ${styles.inputPatternGraphEmpty}`} />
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

function formatExtractionMethod(value: ExtractionMethod, t: Translator) {
  const messageKey = {
    database: 'workspace.inputPattern.extractionMethod.database',
    database_with_image_tail: 'workspace.inputPattern.extractionMethod.databaseWithImageTail',
    image_fallback: 'workspace.inputPattern.extractionMethod.imageFallback',
  } as const

  return t(messageKey[value])
}

function formatAssetClass(value: string | null, t: Translator) {
  const assetClass = normalizeAssetClass(value)
  return assetClass ? getAssetClassLabel(assetClass, t) : value ?? t('workspace.inputPattern.unknown')
}

function formatInstrumentType(value: string | null, t: Translator) {
  const instrumentType = normalizeInstrumentType(value)
  return instrumentType ? getInstrumentTypeLabel(instrumentType, t) : value ?? t('workspace.inputPattern.unknown')
}

function formatPointCount(value: number | null, t: Translator) {
  return value === null
    ? t('workspace.inputPattern.unknown')
    : `${Math.round(value)} ${t('workspace.inputPattern.pointUnit')}`
}

function normalizeAssetClass(value: string | null): AssetClass | null {
  if (
    value === 'crypto'
    || value === 'equity'
    || value === 'etf'
    || value === 'forex'
    || value === 'index'
  ) {
    return value
  }

  return null
}

function normalizeInstrumentType(value: string | null): MarketInstrumentType | null {
  if (
    value === 'coinm_perpetual'
    || value === 'common_stock'
    || value === 'perpetual'
    || value === 'spot'
  ) {
    return value
  }

  return null
}

function normalizePercent(value: number | null) {
  if (value === null) {
    return null
  }

  const percent = value <= 1 ? value * 100 : value
  return Math.max(0, Math.min(100, Math.round(percent)))
}
