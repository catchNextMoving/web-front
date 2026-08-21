import type { ReactNode } from 'react'
import type { AdminMetricsErrorCode } from '../../../lib/api/adminBatch'
import type { Translator } from '../../../types'
import styles from './AdminBatchJobExecutionView.module.css'

export function DetailGroup({ children, title }: { children: ReactNode; title: string }) {
  return <section className={styles.detailGroup}><h4>{title}</h4>{children}</section>
}

export function MetricGrid({ metrics }: { metrics: Array<readonly [string, unknown]> }) {
  return (
    <dl className={styles.metricGrid}>
      {metrics.map(([label, value]) => <Metric key={label} label={label} value={value} />)}
    </dl>
  )
}

export function Metric({ label, value }: { label: string; value: unknown }) {
  return <div><dt>{label}</dt><dd>{formatMetricValue(value)}</dd></div>
}

export function CompactMetric({ label, value }: { label: string; value: string }) {
  return (
    <span className={styles.compactMetric}>
      <small>{label}</small>
      <strong>{value}</strong>
    </span>
  )
}

export function MetricsAvailabilityWarning({
  available,
  errorCode,
  t,
}: {
  available: boolean
  errorCode: AdminMetricsErrorCode | null
  t: Translator
}) {
  if (available) return null
  return (
    <span className={styles.metricsWarning} role="status">
      <strong>{t('adminBatch.metricsUnavailableTitle')}</strong>
      <span>{t('adminBatch.metricsUnavailableDescription')}</span>
      {errorCode ? <code>{errorCode}</code> : null}
    </span>
  )
}

export function KeyValueList({
  emptyLabel,
  values,
}: {
  emptyLabel: string
  values: Record<string, unknown>
}) {
  const entries = Object.entries(values)
  if (entries.length === 0) return <p className={styles.emptyInline}>{emptyLabel}</p>
  return (
    <dl className={styles.keyValueList}>
      {entries.map(([key, value]) => <Metric key={key} label={key} value={value} />)}
    </dl>
  )
}

function formatMetricValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }
  try {
    return JSON.stringify(value) ?? String(value)
  } catch {
    return String(value)
  }
}
