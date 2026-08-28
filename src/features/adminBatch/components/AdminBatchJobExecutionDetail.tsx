import type {
  AdminBatchExecutionSummary,
  AdminJobExecutionDetail,
  AdminJobStepExecutionSummary,
} from '../../../lib/api/adminBatch'
import type { Translator } from '../../../types'
import type { AdminBatchViewFormatters } from '../adminBatchViewTypes'
import type { AdminHistoricalRecoveryTasksController } from '../useAdminHistoricalRecoveryTasks'
import { AdminBatchHistoricalRecovery } from './AdminBatchHistoricalRecovery'
import { StatusBadge } from './AdminBatchUi'
import {
  DetailGroup,
  KeyValueList,
  Metric,
  MetricGrid,
  MetricsAvailabilityWarning,
  OperationalMetricGrid,
  StackedDateTimeMetric,
} from './AdminBatchJobMetrics'
import styles from './AdminBatchJobExecutionView.module.css'

export function AdminBatchJobExecutionDetail({
  detail,
  formatters,
  historical,
  onOpenTargetDay,
  t,
}: {
  detail: AdminJobExecutionDetail
  formatters: AdminBatchViewFormatters
  historical: AdminHistoricalRecoveryTasksController
  onOpenTargetDay: (targetDay: string) => void
  t: Translator
}) {
  const execution = detail.execution
  return (
    <div className={styles.detailContent}>
      <h3>{t('adminBatch.executionDetail')} #{execution.executionId}</h3>
      <MetricsAvailabilityWarning
        available={execution.metricsAvailable}
        errorCode={execution.metricsErrorCode}
        t={t}
      />
      <div className={styles.detailGroups}>
        <DetailGroup title={t('adminBatch.duration')}>
          <dl className={styles.metricGrid}>
            <StackedDateTimeMetric
              label={t('adminBatch.jobCreatedAt')}
              value={formatters.formatDetailDateTime(execution.createdAt)}
            />
            <StackedDateTimeMetric
              label={t('adminBatch.startedAt')}
              value={formatters.formatDetailDateTime(execution.startedAt)}
            />
            <StackedDateTimeMetric
              label={t('adminBatch.completedAt')}
              value={formatters.formatDetailDateTime(execution.completedAt)}
            />
            <StackedDateTimeMetric
              label={t('adminBatch.lastUpdatedAt')}
              value={formatters.formatDetailDateTime(execution.lastUpdatedAt)}
            />
            <Metric label={t('adminBatch.duration')} value={formatters.formatDuration(execution.durationMs)} />
          </dl>
        </DetailGroup>
        <DetailGroup title={t('adminBatch.stepProgress')}>
          <MetricGrid metrics={[
            [t('adminBatch.rawStatus'), execution.status],
            [t('adminBatch.effectiveStatus'), execution.effectiveStatus],
            [t('adminBatch.currentStep'), execution.currentStepName],
            [t('adminBatch.stepCount'), execution.stepCount],
            [t('adminBatch.completedStepCount'), execution.completedStepCount],
          ]} />
        </DetailGroup>
        <DetailGroup title={t('adminBatch.operationalMetrics')}>
          <OperationalMetricGrid
            emptyLabel={t('adminBatch.noOperationalMetrics')}
            formatNumber={formatters.formatNumber}
            metrics={execution.metrics}
            t={t}
          />
        </DetailGroup>
        <DetailGroup title={t('adminBatch.parameters')}>
          <KeyValueList emptyLabel={t('adminBatch.noParameters')} values={execution.parameters} />
        </DetailGroup>
        <DetailGroup title={t('adminBatch.exitResult')}>
          <MetricGrid metrics={[
            [t('adminBatch.exitCode'), execution.exitCode],
            [t('adminBatch.exitMessage'), execution.exitMessage],
          ]} />
        </DetailGroup>
      </div>

      {detail.historicalRecovery ? (
        <p className={styles.snapshotNotice}>{t('adminBatch.executionSnapshotNotice')}</p>
      ) : null}
      <StepResults formatters={formatters} steps={detail.steps} t={t} />

      {detail.dailyExecution ? (
        <DailyExecutionDetail
          execution={detail.dailyExecution}
          formatters={formatters}
          onOpenTargetDay={onOpenTargetDay}
          t={t}
        />
      ) : null}

      {detail.historicalRecovery ? (
        <AdminBatchHistoricalRecovery
          controller={historical}
          formatters={formatters}
          snapshot={detail.historicalRecovery}
          t={t}
        />
      ) : null}
    </div>
  )
}

function StepResults({
  formatters,
  steps,
  t,
}: {
  formatters: AdminBatchViewFormatters
  steps: AdminJobStepExecutionSummary[]
  t: Translator
}) {
  return (
    <section className={styles.domainSection}>
      <h3>{t('adminBatch.stepResults')}</h3>
      <div className={styles.stepList}>
        {steps.map((step) => (
          <article className={styles.stepCard} key={step.stepExecutionId}>
            <div className={styles.stepHeader}>
              <div><small>#{step.stepExecutionId}</small><strong>{step.stepName}</strong></div>
              <StatusBadge status={step.status} t={t} />
            </div>
            <MetricsAvailabilityWarning
              available={step.metricsAvailable}
              errorCode={step.metricsErrorCode}
              t={t}
            />
            <MetricGrid metrics={[
              [t('adminBatch.duration'), formatters.formatDuration(step.durationMs)],
              [t('adminBatch.commitCount'), step.commitCount],
              [t('adminBatch.rollbackCount'), step.rollbackCount],
              [t('adminBatch.lastUpdatedAt'), formatters.formatDateTime(step.lastUpdatedAt)],
            ]} />
            <div className={styles.stepFooter}>
              <div>
                <strong>{t('adminBatch.stepMetrics')}</strong>
                <OperationalMetricGrid
                  emptyLabel={t('adminBatch.noStepMetrics')}
                  formatNumber={formatters.formatNumber}
                  metrics={step.metrics}
                  t={t}
                />
              </div>
              {step.exitCode || step.exitMessage ? (
                <div>
                  <strong>{t('adminBatch.exitResult')}</strong>
                  <p>{step.exitCode ?? '—'}{step.exitMessage ? ` · ${step.exitMessage}` : ''}</p>
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function DailyExecutionDetail({
  execution,
  formatters,
  onOpenTargetDay,
  t,
}: {
  execution: AdminBatchExecutionSummary
  formatters: AdminBatchViewFormatters
  onOpenTargetDay: (targetDay: string) => void
  t: Translator
}) {
  return (
    <section className={styles.domainSection}>
      <h3>{t('adminBatch.dailyJobDetail')}</h3>
      <p>{t('adminBatch.dailyJobDetailDescription')}</p>
      <div className={styles.dailyTargets}>
        {execution.targets.map((target) => (
          <article key={target.targetDay}>
            <div>
              <strong>{target.targetDay}</strong>
              {target.status
                ? <StatusBadge status={target.status} t={t} />
                : <span>{t('adminBatch.noValue')}</span>}
            </div>
            <small>{target.selectionReason === 'BACKLOG'
              ? t('adminBatch.backlogTarget')
              : t('adminBatch.requestedTarget')}</small>
            <dl>
              <Metric label={t('adminBatch.targetDuration')} value={formatters.formatDuration(target.durationMs)} />
              <Metric label={t('adminBatch.startedAt')} value={formatters.formatDateTime(target.startedAt)} />
              <Metric label={t('adminBatch.completedAt')} value={formatters.formatDateTime(target.completedAt)} />
            </dl>
            <button onClick={() => onOpenTargetDay(target.targetDay)} type="button">
              {t('adminBatch.openTargetDay')}
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}
