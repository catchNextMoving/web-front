import type { ReactNode } from 'react'
import type { AdminMetricsErrorCode } from '../../../../lib/api/adminBatch'
import type { Translator } from '../../../../types'
import styles from './AdminBatchJobExecutionView.module.css'

const operationalMetricLabelKeys = {
  plannedRunCount: 'adminBatch.metric.plannedRunCount',
  completedRunCount: 'adminBatch.metric.completedRunCount',
  waitingRunCount: 'adminBatch.metric.waitingRunCount',
  staleRunCount: 'adminBatch.metric.staleRunCount',
  failedRunCount: 'adminBatch.metric.failedRunCount',
  retryExhaustedRunCount: 'adminBatch.metric.retryExhaustedRunCount',
  expectedSymbolCount: 'adminBatch.metric.expectedSymbolCount',
  completedSymbolCount: 'adminBatch.metric.completedSymbolCount',
  pendingSymbolCount: 'adminBatch.metric.pendingSymbolCount',
  staleSymbolCount: 'adminBatch.metric.staleSymbolCount',
  failedSymbolCount: 'adminBatch.metric.failedSymbolCount',
  retryExhaustedSymbolCount: 'adminBatch.metric.retryExhaustedSymbolCount',
  expectedFileCount: 'adminBatch.metric.expectedFileCount',
  readyFileCount: 'adminBatch.metric.readyFileCount',
  missingFileCount: 'adminBatch.metric.missingFileCount',
  checkErrorFileCount: 'adminBatch.metric.checkErrorFileCount',
  importedFileCount: 'adminBatch.metric.importedFileCount',
  failedFileCount: 'adminBatch.metric.failedFileCount',
  sourceCandleRowCount: 'adminBatch.metric.sourceCandleRowCount',
  aggregatedRowCount: 'adminBatch.metric.aggregatedRowCount',
  generatedFeatureCount: 'adminBatch.metric.generatedFeatureCount',
  affectedFeatureCount: 'adminBatch.metric.affectedFeatureCount',
  skippedFeatureCount: 'adminBatch.metric.skippedFeatureCount',
  scannedFileCount: 'adminBatch.metric.scannedFileCount',
  createdFileCount: 'adminBatch.metric.createdFileCount',
  existingFileCount: 'adminBatch.metric.existingFileCount',
  selectedFileCount: 'adminBatch.metric.selectedFileCount',
  parsedRowCount: 'adminBatch.metric.parsedRowCount',
  ensuredMonthCount: 'adminBatch.metric.ensuredMonthCount',
  affectedRowCount: 'adminBatch.metric.affectedRowCount',
  totalProcessedRowCount: 'adminBatch.totalProcessedRows',
  selectedSymbolCount: 'adminBatch.metric.selectedSymbolCount',
  generatedWindowCount: 'adminBatch.metric.generatedWindowCount',
  skippedWindowCount: 'adminBatch.metric.skippedWindowCount',
  observedSymbolCount: 'adminBatch.metric.observedSymbolCount',
  createdSymbolCount: 'adminBatch.metric.createdSymbolCount',
  updatedSymbolCount: 'adminBatch.metric.updatedSymbolCount',
  statusChangedSymbolCount: 'adminBatch.metric.statusChangedSymbolCount',
  delistedByAbsenceCount: 'adminBatch.metric.delistedByAbsenceCount',
  archiveCatalogSymbolCount: 'adminBatch.metric.archiveCatalogSymbolCount',
  archiveAvailableSymbolCount: 'adminBatch.metric.archiveAvailableSymbolCount',
  databasePresentSymbolCount: 'adminBatch.metric.databasePresentSymbolCount',
  missingSymbolCount: 'adminBatch.metric.missingSymbolCount',
  catalogSymbolCount: 'adminBatch.metric.catalogSymbolCount',
  monthSourceSymbolCount: 'adminBatch.metric.monthSourceSymbolCount',
  taskCount: 'adminBatch.metric.taskCount',
  completedTaskCount: 'adminBatch.metric.completedTaskCount',
  failedTaskCount: 'adminBatch.metric.failedTaskCount',
  sourceIncompleteTaskCount: 'adminBatch.metric.sourceIncompleteTaskCount',
} as const satisfies Record<string, Parameters<Translator>[0]>

const operationalMetricGroups = [
  {
    labelKey: 'adminBatch.metricGroup.runs',
    keys: [
      'plannedRunCount', 'completedRunCount', 'waitingRunCount', 'staleRunCount',
      'failedRunCount', 'retryExhaustedRunCount',
    ],
  },
  {
    labelKey: 'adminBatch.metricGroup.symbols',
    keys: [
      'expectedSymbolCount', 'completedSymbolCount', 'pendingSymbolCount', 'staleSymbolCount',
      'failedSymbolCount', 'retryExhaustedSymbolCount', 'selectedSymbolCount',
      'observedSymbolCount', 'createdSymbolCount', 'updatedSymbolCount',
      'statusChangedSymbolCount', 'delistedByAbsenceCount', 'archiveCatalogSymbolCount',
      'archiveAvailableSymbolCount', 'databasePresentSymbolCount', 'missingSymbolCount',
      'catalogSymbolCount', 'monthSourceSymbolCount',
    ],
  },
  {
    labelKey: 'adminBatch.metricGroup.files',
    keys: [
      'expectedFileCount', 'readyFileCount', 'missingFileCount', 'checkErrorFileCount',
      'importedFileCount', 'failedFileCount', 'scannedFileCount', 'createdFileCount',
      'existingFileCount', 'selectedFileCount',
    ],
  },
  {
    labelKey: 'adminBatch.metricGroup.rows',
    keys: [
      'sourceCandleRowCount', 'parsedRowCount', 'aggregatedRowCount', 'affectedRowCount',
      'generatedFeatureCount', 'affectedFeatureCount', 'skippedFeatureCount',
      'generatedWindowCount', 'skippedWindowCount', 'totalProcessedRowCount',
    ],
  },
  {
    labelKey: 'adminBatch.metricGroup.tasks',
    keys: [
      'taskCount', 'completedTaskCount', 'failedTaskCount',
      'sourceIncompleteTaskCount', 'ensuredMonthCount',
    ],
  },
] as const satisfies ReadonlyArray<{
  labelKey: Parameters<Translator>[0]
  keys: readonly (keyof typeof operationalMetricLabelKeys)[]
}>

const overviewMetricGroups = [
  [
    'plannedRunCount', 'taskCount', 'scannedFileCount', 'observedSymbolCount',
    'selectedFileCount', 'selectedSymbolCount', 'ensuredMonthCount', 'catalogSymbolCount',
  ],
  [
    'completedRunCount', 'completedTaskCount', 'importedFileCount', 'createdFileCount',
    'generatedWindowCount', 'affectedRowCount', 'createdSymbolCount',
  ],
  [
    'failedRunCount', 'failedTaskCount', 'failedSymbolCount', 'failedFileCount',
    'missingFileCount', 'sourceIncompleteTaskCount', 'skippedFeatureCount', 'skippedWindowCount',
  ],
  [
    'completedSymbolCount', 'expectedSymbolCount', 'archiveAvailableSymbolCount',
    'monthSourceSymbolCount', 'databasePresentSymbolCount',
  ],
  ['sourceCandleRowCount', 'parsedRowCount'],
  ['aggregatedRowCount'],
  ['generatedFeatureCount', 'affectedFeatureCount'],
] as const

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

export function StackedDateTimeMetric({
  label,
  value: [date, time],
}: {
  label: string
  value: readonly [string, string | null]
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className={styles.stackedDateTime}>
        <span>{date}</span>
        {time ? <span>{time}</span> : null}
      </dd>
    </div>
  )
}

export function CompactMetric({ label, value }: { label: string; value: string }) {
  return (
    <span className={styles.compactMetric}>
      <small>{label}</small>
      <strong>{value}</strong>
    </span>
  )
}

export function CompactStackedDateTimeMetric({
  label,
  value: [date, time],
}: {
  label: string
  value: readonly [string, string | null]
}) {
  return (
    <span className={styles.compactMetric}>
      <small>{label}</small>
      <strong className={styles.stackedDateTime}>
        <span>{date}</span>
        {time ? <span>{time}</span> : null}
      </strong>
    </span>
  )
}

export function OperationalMetricGrid({
  emptyLabel,
  formatNumber,
  metrics,
  t,
}: {
  emptyLabel: string
  formatNumber: (value: number | null | undefined) => string
  metrics: Record<string, unknown>
  t: Translator
}) {
  const groups = operationalMetricGroupPairs(metrics, t, formatNumber)
  if (groups.length === 0) return <p className={styles.emptyInline}>{emptyLabel}</p>
  return (
    <div className={styles.operationalMetricGroups}>
      {groups.map((group) => (
        <section className={styles.operationalMetricGroup} key={group.key}>
          <h5>{group.label}</h5>
          <MetricGrid metrics={group.metrics} />
        </section>
      ))}
    </div>
  )
}

export function OperationalMetricSummary({
  formatNumber,
  metrics,
  t,
}: {
  formatNumber: (value: number | null | undefined) => string
  metrics: Record<string, unknown>
  t: Translator
}) {
  const keys: string[] = []
  for (const group of overviewMetricGroups) {
    const key = group.find((candidate) => Object.hasOwn(metrics, candidate))
    if (key) keys.push(key)
  }
  return metricPairsForKeys(keys, metrics, t, formatNumber).map(([label, value]) => (
    <Metric key={label} label={label} value={value} />
  ))
}

function operationalMetricGroupPairs(
  metrics: Record<string, unknown>,
  t: Translator,
  formatNumber: (value: number | null | undefined) => string,
) {
  const displayMetrics = withTotalProcessedRows(metrics)
  const groups: Array<{
    key: string
    label: string
    metrics: Array<readonly [string, unknown]>
  }> = operationalMetricGroups.flatMap((group) => {
    const keys = group.keys.filter((key) => Object.hasOwn(displayMetrics, key))
    return keys.length > 0
      ? [{
        key: group.labelKey,
        label: t(group.labelKey),
        metrics: metricPairsForKeys(keys, displayMetrics, t, formatNumber),
      }]
      : []
  })
  const unknownKeys = Object.keys(displayMetrics)
    .filter((key) => !(key in operationalMetricLabelKeys))
    .sort((left, right) => left.localeCompare(right))
  if (unknownKeys.length > 0) {
    groups.push({
      key: 'other',
      label: t('adminBatch.metricGroup.other'),
      metrics: metricPairsForKeys(unknownKeys, displayMetrics, t, formatNumber),
    })
  }
  return groups
}

function withTotalProcessedRows(metrics: Record<string, unknown>) {
  if (typeof metrics.totalProcessedRowCount === 'number') return metrics

  const rowCounts = [
    metrics.sourceCandleRowCount,
    metrics.aggregatedRowCount,
    metrics.affectedFeatureCount,
  ]
  if (!rowCounts.every((value): value is number => typeof value === 'number')) return metrics

  return {
    ...metrics,
    totalProcessedRowCount: rowCounts.reduce((total, value) => total + value, 0),
  }
}

function metricPairsForKeys(
  keys: readonly string[],
  metrics: Record<string, unknown>,
  t: Translator,
  formatNumber: (value: number | null | undefined) => string,
) {
  return keys.map((key) => [
    key in operationalMetricLabelKeys
      ? t(operationalMetricLabelKeys[key as keyof typeof operationalMetricLabelKeys])
      : key,
    typeof metrics[key] === 'number' ? formatNumber(metrics[key]) : metrics[key],
  ] as const)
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
