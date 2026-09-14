import { Fragment, type ReactNode } from 'react'
import type {
  AdminBatchDataFile,
  AdminBatchRunDetail,
  AdminBatchSymbolRunDetail,
  AdminBatchSymbolRunPage,
} from '../api/adminBatch'
import type { Translator } from '../../../../shared/types'
import styles from './AdminBatchDashboard.module.css'
import { durationBetween } from '../model/adminBatchPresentation'
import { StatusBadge } from './AdminBatchUi'

type NumberFormatter = (value: number | null | undefined) => string
type DateTimeFormatter = (value: string | null | undefined) => string
type DurationFormatter = (value: number | null | undefined) => string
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
  const metricGroups = [
    {
      metrics: [
        [t('adminBatch.symbolTotal'), total],
        [t('adminBatch.completed'), counts.COMPLETED ?? 0],
        [t('adminBatch.unfinished'), Math.max(0, total - (counts.COMPLETED ?? 0))],
        [t('adminBatch.failed'), counts.FAILED ?? 0],
        [t('adminBatch.retryExhausted'), counts.RETRY_EXHAUSTED ?? 0],
        [t('adminBatch.stale'), counts.STALE ?? 0],
      ],
      title: t('adminBatch.symbolStatusGroup'),
    },
    {
      metrics: [
        [t('adminBatch.expectedFiles'), detail.run.expectedFileCount],
        [t('adminBatch.readyFiles'), detail.run.readyFileCount],
        [t('adminBatch.missingFiles'), detail.run.missingFileCount],
        [t('adminBatch.checkErrorFiles'), detail.run.checkErrorFileCount],
        [t('adminBatch.sourceFilesImported'), detail.run.importedFileCount],
        [t('adminBatch.failedFiles'), detail.run.failedFileCount],
      ],
      title: t('adminBatch.sourceFileGroup'),
    },
    {
      metrics: [
        [t('adminBatch.sourceCandleRows'), detail.run.sourceCandleRowCount],
        [t('adminBatch.derivedCandleRows'), detail.run.aggregatedRowCount],
        [t('adminBatch.generatedFeatures'), detail.run.generatedFeatureCount],
        [t('adminBatch.skippedFeatures'), detail.run.skippedFeatureCount],
        [t('adminBatch.affectedFeatures'), detail.run.affectedFeatureCount],
        [t('adminBatch.totalProcessedRows'), detail.run.totalProcessedRowCount],
      ],
      title: t('adminBatch.processingVolumeGroup'),
    },
    {
      metrics: [
        [t('adminBatch.pipelineFailureLimit'), detail.run.pipelineFailureLimit],
      ],
      title: t('adminBatch.runRetryPolicy'),
    },
  ] as const

  return (
    <>
      <div className={styles.metricGroups}>
        {metricGroups.map((group) => (
          <section className={styles.metricGroup} key={group.title}>
            <h3>{group.title}</h3>
            <dl>
              {group.metrics.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{formatNumber(value)}</dd>
                </div>
              ))}
            </dl>
          </section>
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
  detailContent,
  formatDateTime,
  formatNumber,
  onSelect,
  selectedId,
  t,
}: {
  data: AdminBatchSymbolRunPage
  detailContent: ReactNode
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
          {data.items.map((item) => {
            const isSelected = selectedId === item.id

            return (
              <Fragment key={item.id}>
                <tr className={isSelected ? styles.selectedRow : ''}>
                  <td className={styles.marketCell}><small>{item.exchange}</small><span>{item.marketType}</span></td>
                  <td>
                    <button
                      aria-controls={`symbol-run-detail-${item.id}`}
                      aria-expanded={isSelected}
                      className={styles.tableLink}
                      onClick={() => onSelect(item.id)}
                      type="button"
                    >
                      <strong>{item.symbol}</strong>
                      <small>{item.displayName}</small>
                    </button>
                  </td>
                  <td><StatusBadge status={item.status} t={t} /></td>
                  <td>{formatNumber(item.readyFileCount)} / {formatNumber(item.expectedFileCount)}</td>
                  <td>{item.failureStage ?? t('adminBatch.noValue')}</td>
                  <td className={styles.errorCell} title={item.errorMessage ?? undefined}>
                    {item.errorMessage ?? t('adminBatch.noValue')}
                  </td>
                  <td>{formatNumber(item.sourceCheckAttemptCount)}</td>
                  <td>{formatNumber(item.pipelineAttemptCount)}</td>
                  <td>
                    {formatNumber(item.consecutivePipelineFailureCount)} / {formatNumber(item.pipelineFailureLimit)}
                  </td>
                  <td>{formatDateTime(item.retryExhaustedAt)}</td>
                </tr>
                {isSelected ? (
                  <tr className={styles.symbolDetailRow} id={`symbol-run-detail-${item.id}`}>
                    <td colSpan={10}>
                      <div className={styles.inlineSymbolDetail}>{detailContent}</div>
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function SymbolRunDetail({
  detail,
  formatDateTime,
  formatDuration,
  formatNumber,
  t,
}: {
  detail: AdminBatchSymbolRunDetail
  formatDateTime: DateTimeFormatter
  formatDuration: DurationFormatter
  formatNumber: NumberFormatter
  t: Translator
}) {
  const timelineStages: Array<{
    completedAt: string | null
    durationDetails?: Array<readonly [string, number | null]>
    label: string
    startedAt: string | null
  }> = [
    {
      completedAt: detail.timeline.ingestionCompletedAt,
      label: t('adminBatch.ingestion'),
      startedAt: detail.timeline.ingestionStartedAt,
    },
    {
      completedAt: detail.timeline.aggregationCompletedAt,
      label: t('adminBatch.aggregation'),
      startedAt: detail.timeline.aggregationStartedAt,
    },
    {
      completedAt: detail.timeline.featureCompletedAt,
      durationDetails: [
        [t('adminBatch.featurePreparationDuration'), detail.timeline.featurePreparationDurationMs],
        [t('adminBatch.featureQueueDuration'), detail.timeline.featureQueueDurationMs],
        [t('adminBatch.featureWriteDuration'), detail.timeline.featureWriteDurationMs],
      ],
      label: t('adminBatch.featureGeneration'),
      startedAt: detail.timeline.featureStartedAt,
    },
  ]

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
        <h3>{t('adminBatch.processingRows')}</h3>
        <div className={styles.compactMetrics}>
          <span>{t('adminBatch.sourceCandleRows')} <strong>{formatNumber(detail.symbolRun.sourceCandleRowCount)}</strong></span>
          <span>{t('adminBatch.derivedCandleRows')} <strong>{formatNumber(detail.symbolRun.aggregatedRowCount)}</strong></span>
          <span>{t('adminBatch.generatedFeatures')} <strong>{formatNumber(detail.symbolRun.generatedFeatureCount)}</strong></span>
          <span>{t('adminBatch.skippedFeatures')} <strong>{formatNumber(detail.symbolRun.skippedFeatureCount)}</strong></span>
          <span>{t('adminBatch.totalProcessedRows')} <strong>{formatNumber(detail.symbolRun.totalProcessedRowCount)}</strong></span>
        </div>
      </section>
      <section>
        <h3>{t('adminBatch.timeline')}</h3>
        <ol className={styles.timeline}>
          {timelineStages.map((stage) => (
            <li key={stage.label}>
              <strong>{stage.label}</strong>
              <span>{t('adminBatch.duration')}: {formatDuration(durationBetween(stage.startedAt, stage.completedAt))}</span>
              {stage.durationDetails?.map(([label, duration]) => (
                <span key={label}>
                  {label}: {duration === null
                    ? t('adminBatch.measurementUnavailable')
                    : formatDuration(duration)}
                </span>
              ))}
              {stage.durationDetails ? <span>{t('adminBatch.featureWriteDurationNotice')}</span> : null}
              <span>{t('adminBatch.startedAt')}: {formatDateTime(stage.startedAt)}</span>
              <span>{t('adminBatch.completedAt')}: {formatDateTime(stage.completedAt)}</span>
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
              {file.checkErrorMessage ? (
                <div className={styles.fileCheckError}>
                  <strong>{t('adminBatch.checkErrorMessage')}</strong>
                  <p>{file.checkErrorMessage}</p>
                </div>
              ) : null}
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
      <div><dt>{t('adminBatch.deduplicatedRowCount')}</dt><dd>{formatNumber(dataFile.deduplicatedRowCount)}</dd></div>
      <div><dt>{t('adminBatch.leaseUntil')}</dt><dd>{formatDateTime(dataFile.leaseUntil)}</dd></div>
      <div><dt>{t('adminBatch.nextAttemptAt')}</dt><dd>{formatDateTime(dataFile.nextAttemptAt)}</dd></div>
      {dataFile.ingestionWarningMessage ? (
        <div className={styles.fileWarning}>
          <dt>{t('adminBatch.ingestionWarning')}</dt><dd>{dataFile.ingestionWarningMessage}</dd>
        </div>
      ) : null}
      {dataFile.errorMessage ? (
        <div className={styles.fileError}>
          <dt>{t('adminBatch.errorReason')}</dt><dd>{dataFile.errorMessage}</dd>
        </div>
      ) : null}
    </dl>
  )
}
