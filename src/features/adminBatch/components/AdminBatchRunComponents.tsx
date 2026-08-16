import type {
  AdminBatchDataFile,
  AdminBatchRunDetail,
  AdminBatchSymbolRunDetail,
  AdminBatchSymbolRunPage,
} from '../../../lib/api/adminBatch'
import type { Translator } from '../../../types'
import styles from '../../../pages/AdminBinanceBatchPage.module.css'
import { StatusBadge } from './AdminBatchUi'

type NumberFormatter = (value: number | null | undefined) => string
type DateTimeFormatter = (value: string | null | undefined) => string

export function RunSummary({
  detail,
  formatNumber,
  t,
}: {
  detail: AdminBatchRunDetail
  formatNumber: NumberFormatter
  t: Translator
}) {
  const counts = detail.symbolStatusCounts
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)
  const terminal = (counts.COMPLETED ?? 0)
    + (counts.FAILED ?? 0)
    + (counts.RETRY_EXHAUSTED ?? 0)
    + (counts.STALE ?? 0)
  const metrics = [
    [t('adminBatch.symbolTotal'), total],
    [t('adminBatch.completed'), counts.COMPLETED ?? 0],
    [t('adminBatch.failed'), counts.FAILED ?? 0],
    [t('adminBatch.retryExhausted'), counts.RETRY_EXHAUSTED ?? 0],
    [t('adminBatch.stale'), counts.STALE ?? 0],
    [t('adminBatch.inProgress'), Math.max(0, total - terminal)],
    [t('adminBatch.expectedFiles'), detail.run.expectedFileCount],
    [t('adminBatch.readyFiles'), detail.run.readyFileCount],
    [t('adminBatch.missingFiles'), detail.run.missingFileCount],
    [t('adminBatch.importedFiles'), detail.run.importedFileCount],
    [t('adminBatch.failedFiles'), detail.run.failedFileCount],
    [t('adminBatch.aggregatedRows'), detail.run.aggregatedRowCount],
    [t('adminBatch.generatedFeatures'), detail.run.generatedFeatureCount],
    [t('adminBatch.affectedFeatures'), detail.run.affectedFeatureCount],
    [t('adminBatch.skippedFeatures'), detail.run.skippedFeatureCount],
  ] as const

  return (
    <>
      <div className={styles.summaryTitle}>
        <strong>{detail.run.targetDay}</strong>
        <StatusBadge status={detail.run.status} t={t} />
      </div>
      <div className={styles.metricGrid}>
        {metrics.map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <strong>{formatNumber(value)}</strong>
          </div>
        ))}
      </div>
      {detail.run.failureStage || detail.run.errorMessage ? (
        <div className={styles.errorBox}>
          {detail.run.failureStage ? <strong>{detail.run.failureStage}</strong> : null}
          {detail.run.errorMessage ? <p>{detail.run.errorMessage}</p> : null}
        </div>
      ) : null}
    </>
  )
}

export function SymbolRunTable({
  data,
  formatDateTime,
  formatNumber,
  onSelect,
  selectedId,
  t,
}: {
  data: AdminBatchSymbolRunPage
  formatDateTime: DateTimeFormatter
  formatNumber: NumberFormatter
  onSelect: (id: number) => void
  selectedId: number | null
  t: Translator
}) {
  return (
    <div className={styles.tableScroll}>
      <table>
        <thead>
          <tr>
            <th>{t('adminBatch.marketType')}</th>
            <th>{t('adminBatch.symbol')}</th>
            <th>{t('adminBatch.status')}</th>
            <th>{t('adminBatch.readyRatio')}</th>
            <th>{t('adminBatch.failureStage')}</th>
            <th>{t('adminBatch.errorReason')}</th>
            <th>{t('adminBatch.sourceAttempts')}</th>
            <th>{t('adminBatch.pipelineAttempts')}</th>
            <th>{t('adminBatch.consecutivePipelineFailures')}</th>
            <th>{t('adminBatch.retryExhaustedAt')}</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((item) => (
            <tr className={selectedId === item.id ? styles.selectedRow : ''} key={item.id}>
              <td><small>{item.exchange}</small><br />{item.marketType}</td>
              <td>
                <button className={styles.tableLink} onClick={() => onSelect(item.id)} type="button">
                  <strong>{item.symbol}</strong>
                  <small>{item.displayName}</small>
                </button>
              </td>
              <td><StatusBadge status={item.status} t={t} /></td>
              <td>{formatNumber(item.readyFileCount)} / {formatNumber(item.expectedFileCount)}</td>
              <td>{item.failureStage ?? t('adminBatch.noValue')}</td>
              <td className={styles.errorCell}>{item.errorMessage ?? t('adminBatch.noValue')}</td>
              <td>{formatNumber(item.sourceCheckAttemptCount)}</td>
              <td>{formatNumber(item.pipelineAttemptCount)}</td>
              <td>
                {formatNumber(item.consecutivePipelineFailureCount)} / {formatNumber(item.pipelineFailureLimit)}
              </td>
              <td>{formatDateTime(item.retryExhaustedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function SymbolRunDetail({
  detail,
  formatDateTime,
  formatNumber,
  t,
}: {
  detail: AdminBatchSymbolRunDetail
  formatDateTime: DateTimeFormatter
  formatNumber: NumberFormatter
  t: Translator
}) {
  const timelineStages = [
    [t('adminBatch.ingestion'), detail.timeline.ingestionStartedAt, detail.timeline.ingestionCompletedAt],
    [t('adminBatch.aggregation'), detail.timeline.aggregationStartedAt, detail.timeline.aggregationCompletedAt],
    [t('adminBatch.featureGeneration'), detail.timeline.featureStartedAt, detail.timeline.featureCompletedAt],
  ] as const

  return (
    <div className={styles.detailContent}>
      <div className={styles.detailIdentity}>
        <div>
          <small>{detail.symbolRun.exchange} / {detail.symbolRun.marketType}</small>
          <strong>{detail.symbolRun.symbol}</strong>
        </div>
        <StatusBadge status={detail.symbolRun.status} t={t} />
      </div>
      {detail.symbolRun.failureStage || detail.symbolRun.errorMessage ? (
        <div className={styles.errorBox}>
          {detail.symbolRun.failureStage ? <strong>{detail.symbolRun.failureStage}</strong> : null}
          {detail.symbolRun.errorMessage ? <p>{detail.symbolRun.errorMessage}</p> : null}
        </div>
      ) : null}
      <section>
        <h3>{t('adminBatch.attemptSummary')}</h3>
        <div className={styles.compactMetrics}>
          <span>{t('adminBatch.sourceAttempts')} <strong>{formatNumber(detail.symbolRun.sourceCheckAttemptCount)}</strong></span>
          <span>{t('adminBatch.pipelineAttempts')} <strong>{formatNumber(detail.symbolRun.pipelineAttemptCount)}</strong></span>
          <span>
            {t('adminBatch.consecutivePipelineFailures')}{' '}
            <strong>
              {formatNumber(detail.symbolRun.consecutivePipelineFailureCount)} / {formatNumber(detail.symbolRun.pipelineFailureLimit)}
            </strong>
          </span>
          {detail.symbolRun.retryExhaustedAt ? (
            <span>
              {t('adminBatch.retryExhaustedAt')}{' '}
              <strong>{formatDateTime(detail.symbolRun.retryExhaustedAt)}</strong>
            </span>
          ) : null}
        </div>
      </section>
      <section>
        <h3>{t('adminBatch.timeline')}</h3>
        <ol className={styles.timeline}>
          {timelineStages.map(([label, startedAt, completedAt]) => (
            <li key={label}>
              <strong>{label}</strong>
              <span>{t('adminBatch.startedAt')}: {formatDateTime(startedAt)}</span>
              <span>{t('adminBatch.completedAt')}: {formatDateTime(completedAt)}</span>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h3>{t('adminBatch.fileDetails')}</h3>
        <div className={styles.fileGrid}>
          {detail.expectedFiles.map((file) => (
            <article className={styles.fileCard} key={file.id}>
              <header>
                <strong>{file.interval}</strong>
                <StatusBadge status={file.status} t={t} />
              </header>
              {file.dataFile ? (
                <DataFileDetails
                  dataFile={file.dataFile}
                  formatDateTime={formatDateTime}
                  formatNumber={formatNumber}
                  t={t}
                />
              ) : <p>{t('adminBatch.noDataFile')}</p>}
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

function DataFileDetails({
  dataFile,
  formatDateTime,
  formatNumber,
  t,
}: {
  dataFile: AdminBatchDataFile
  formatDateTime: DateTimeFormatter
  formatNumber: NumberFormatter
  t: Translator
}) {
  return (
    <dl>
      <div><dt>{t('adminBatch.dataFileStatus')}</dt><dd><StatusBadge status={dataFile.status} t={t} /></dd></div>
      <div><dt>{t('adminBatch.dataFileAttempts')}</dt><dd>{formatNumber(dataFile.attemptCount)}</dd></div>
      <div><dt>{t('adminBatch.rowCount')}</dt><dd>{formatNumber(dataFile.rowCount)}</dd></div>
      <div><dt>{t('adminBatch.importedRowCount')}</dt><dd>{formatNumber(dataFile.importedRowCount)}</dd></div>
      <div><dt>{t('adminBatch.leaseUntil')}</dt><dd>{formatDateTime(dataFile.leaseUntil)}</dd></div>
      <div><dt>{t('adminBatch.nextAttemptAt')}</dt><dd>{formatDateTime(dataFile.nextAttemptAt)}</dd></div>
      {dataFile.errorMessage ? (
        <div className={styles.fileError}>
          <dt>{t('adminBatch.errorReason')}</dt><dd>{dataFile.errorMessage}</dd>
        </div>
      ) : null}
    </dl>
  )
}
