import { useState, type FormEvent } from 'react'
import type {
  AdminHistoricalRecoverySnapshot,
  AdminHistoricalRecoveryTaskSummary,
} from '../../../../lib/api/adminBatch'
import {
  adminBatchManualMarketTypes,
  adminHistoricalRecoveryTaskStatuses,
} from '../../../../lib/api/adminBatch'
import type { Translator } from '../../../../types'
import { historicalRecoveryStatusDescription } from '../adminBatchPresentation'
import type { AdminBatchViewFormatters } from '../adminBatchViewTypes'
import type { AdminHistoricalRecoveryTasksController } from '../useAdminHistoricalRecoveryTasks'
import { Pagination, RemoteState, StatusBadge } from './AdminBatchUi'
import { CompactMetric, DetailGroup, MetricGrid } from './AdminBatchJobMetrics'
import styles from './AdminBatchJobExecutionView.module.css'

export function AdminBatchHistoricalRecovery({
  controller,
  ...props
}: {
  controller: AdminHistoricalRecoveryTasksController
  formatters: AdminBatchViewFormatters
  snapshot?: AdminHistoricalRecoverySnapshot
  t: Translator
}) {
  return (
    <HistoricalRecoveryContent
      {...props}
      controller={controller}
      key={`${controller.historicalRecoveryTargetMonth}:${controller.historicalRecoveryQuery}`}
    />
  )
}

function HistoricalRecoveryContent({
  controller,
  formatters,
  snapshot,
  t,
}: {
  controller: AdminHistoricalRecoveryTasksController
  formatters: AdminBatchViewFormatters
  snapshot?: AdminHistoricalRecoverySnapshot
  t: Translator
}) {
  const [queryDraft, setQueryDraft] = useState(controller.historicalRecoveryQuery)

  function applyQuery(event: FormEvent) {
    event.preventDefault()
    controller.setHistoricalRecoveryQuery(queryDraft)
  }

  return (
    <section className={styles.domainSection}>
      <h3>{t('adminBatch.historicalRecovery')}</h3>
      <p>{t('adminBatch.historicalRecoveryCurrentDescription')}</p>
      {snapshot ? <div className={styles.snapshotGrid}>
        <DetailGroup title={t('adminBatch.recoveryStatus')}>
          <MetricGrid metrics={[
            [t('adminBatch.targetMonth'), snapshot.targetMonth],
            [t('adminBatch.taskCount'), snapshot.taskCount],
            ...Object.entries(snapshot.statusCounts),
            [t('adminBatch.lastUpdatedAt'), formatters.formatDateTime(snapshot.lastUpdatedAt)],
          ]} />
        </DetailGroup>
        <DetailGroup title={t('adminBatch.sourceFileGroup')}>
          <MetricGrid metrics={[
            [t('adminBatch.expectedFiles'), snapshot.expectedFileCount],
            [t('adminBatch.availableFiles'), snapshot.availableFileCount],
            [t('adminBatch.sourceFilesImported'), snapshot.importedFileCount],
            [t('adminBatch.failedFiles'), snapshot.failedFileCount],
          ]} />
        </DetailGroup>
        <DetailGroup title={t('adminBatch.processingVolumeGroup')}>
          <MetricGrid metrics={[
            [t('adminBatch.sourceCandleRows'), snapshot.sourceCandleRowCount],
            [t('adminBatch.derivedCandleRows'), snapshot.aggregatedRowCount],
            [t('adminBatch.generatedFeatures'), snapshot.generatedFeatureCount],
            [t('adminBatch.affectedFeatures'), snapshot.affectedFeatureCount],
            [t('adminBatch.skippedFeatures'), snapshot.skippedFeatureCount],
          ]} />
        </DetailGroup>
      </div> : null}

      <div className={styles.taskHeading}>
        <div><h4>{t('adminBatch.recoveryTasks')}</h4><p>{t('adminBatch.recoveryTaskDescription')}</p></div>
      </div>
      <form className={styles.taskFilters} onSubmit={applyQuery}>
        <label>
          <span>{t('adminBatch.targetMonth')}</span>
          <input
            onChange={(event) => controller.setHistoricalRecoveryTargetMonth(event.target.value)}
            type="month"
            value={controller.historicalRecoveryTargetMonth}
          />
        </label>
        <label>
          <span>{t('adminBatch.recoveryStatus')}</span>
          <select
            onChange={(event) => controller.setHistoricalRecoveryStatus(
              event.target.value as typeof controller.historicalRecoveryStatus,
            )}
            value={controller.historicalRecoveryStatus}
          >
            <option value="">{t('adminBatch.allJobStatuses')}</option>
            {adminHistoricalRecoveryTaskStatuses.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </label>
        <label>
          <span>{t('adminBatch.marketType')}</span>
          <select
            onChange={(event) => controller.setHistoricalRecoveryMarketType(
              event.target.value as typeof controller.historicalRecoveryMarketType,
            )}
            value={controller.historicalRecoveryMarketType}
          >
            <option value="">{t('adminBatch.allMarkets')}</option>
            {adminBatchManualMarketTypes.map((marketType) => (
              <option key={marketType} value={marketType}>{marketType}</option>
            ))}
          </select>
        </label>
        <label className={styles.queryField}>
          <span>{t('adminBatch.symbolQuery')}</span>
          <input
            onChange={(event) => setQueryDraft(event.target.value)}
            placeholder={t('adminBatch.symbolQueryPlaceholder')}
            type="search"
            value={queryDraft}
          />
        </label>
        <button type="submit">{t('adminBatch.applyFilters')}</button>
      </form>

      <RemoteState
        empty={controller.historicalRecoveryTasks.data?.items.length === 0}
        emptyDescription={t('adminBatch.emptyRecoveryTasksDescription')}
        emptyTitle={t('adminBatch.emptyRecoveryTasksTitle')}
        onRetry={controller.retryHistoricalRecoveryTasks}
        state={controller.historicalRecoveryTasks}
        t={t}
      >
        <div className={styles.taskList}>
          {controller.historicalRecoveryTasks.data?.items.map((task) => {
            const selected = controller.selectedHistoricalRecoveryTaskId === task.taskId
            return (
              <article data-selected={selected} key={task.taskId}>
                <button
                  aria-expanded={selected}
                  onClick={() => controller.selectHistoricalRecoveryTask(task.taskId)}
                  type="button"
                >
                  <span><small>#{task.taskId} · {task.marketType}</small><strong>{task.symbol}</strong></span>
                  <StatusBadge
                    description={historicalRecoveryStatusDescription(task.status, t)}
                    status={task.status}
                    t={t}
                  />
                  <CompactMetric
                    label={t('adminBatch.sourceFilesImported')}
                    value={`${formatters.formatNumber(task.importedFileCount)} / ${formatters.formatNumber(task.expectedFileCount)}`}
                  />
                  <CompactMetric
                    label={t('adminBatch.pipelineAttemptCount')}
                    value={formatters.formatNumber(task.pipelineAttemptCount)}
                  />
                  <span aria-hidden="true">{selected ? '−' : '+'}</span>
                </button>
                {selected ? (
                  <div className={styles.taskDetail}>
                    <RemoteState
                      onRetry={controller.retryHistoricalRecoveryTaskDetail}
                      state={controller.historicalRecoveryTaskDetail}
                      t={t}
                    >
                      {controller.historicalRecoveryTaskDetail.data ? (
                        <RecoveryTaskDetail
                          formatters={formatters}
                          t={t}
                          task={controller.historicalRecoveryTaskDetail.data}
                        />
                      ) : null}
                    </RemoteState>
                  </div>
                ) : null}
              </article>
            )
          })}
        </div>
        {controller.historicalRecoveryTasks.data ? (
          <Pagination
            onPageChange={controller.setHistoricalRecoveryPage}
            pagination={controller.historicalRecoveryTasks.data.pagination}
            t={t}
          />
        ) : null}
      </RemoteState>
    </section>
  )
}

function RecoveryTaskDetail({
  formatters,
  t,
  task,
}: {
  formatters: AdminBatchViewFormatters
  t: Translator
  task: AdminHistoricalRecoveryTaskSummary
}) {
  return (
    <div>
      <h4>{t('adminBatch.recoveryTaskDetail')} #{task.taskId}</h4>
      <div className={styles.detailGroups}>
        <DetailGroup title={t('adminBatch.sourceFileGroup')}>
          <MetricGrid metrics={[
            [t('adminBatch.expectedFiles'), task.expectedFileCount],
            [t('adminBatch.availableFiles'), task.availableFileCount],
            [t('adminBatch.sourceFilesImported'), task.importedFileCount],
            [t('adminBatch.failedFiles'), task.failedFileCount],
          ]} />
        </DetailGroup>
        <DetailGroup title={t('adminBatch.processingVolumeGroup')}>
          <MetricGrid metrics={[
            [t('adminBatch.sourceCandleRows'), task.sourceCandleRowCount],
            [t('adminBatch.derivedCandleRows'), task.aggregatedRowCount],
            [t('adminBatch.generatedFeatures'), task.generatedFeatureCount],
            [t('adminBatch.affectedFeatures'), task.affectedFeatureCount],
            [t('adminBatch.skippedFeatures'), task.skippedFeatureCount],
          ]} />
        </DetailGroup>
        <DetailGroup title={t('adminBatch.timeline')}>
          <MetricGrid metrics={[
            [t('adminBatch.pipelineAttemptCount'), task.pipelineAttemptCount],
            [t('adminBatch.pipelineLeaseUntil'), formatters.formatDateTime(task.pipelineLeaseUntil)],
            [t('adminBatch.ingestionCompletedAt'), formatters.formatDateTime(task.ingestionCompletedAt)],
            [t('adminBatch.aggregationCompletedAt'), formatters.formatDateTime(task.aggregationCompletedAt)],
            [t('adminBatch.featureCompletedAt'), formatters.formatDateTime(task.featureCompletedAt)],
            [t('adminBatch.completedAt'), formatters.formatDateTime(task.completedAt)],
            [t('adminBatch.failedAt'), formatters.formatDateTime(task.failedAt)],
          ]} />
        </DetailGroup>
      </div>
      {task.failureStage || task.errorMessage ? (
        <div className={styles.errorBox}>
          {task.failureStage ? <strong>{task.failureStage}</strong> : null}
          {task.errorMessage ? <p>{task.errorMessage}</p> : null}
        </div>
      ) : null}
    </div>
  )
}
