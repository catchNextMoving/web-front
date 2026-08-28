import { useState, type FormEvent, type ReactNode } from 'react'
import type { AdminJobExecutionSummary } from '../../../lib/api/adminBatch'
import { adminJobExecutionStatuses } from '../../../lib/api/adminBatch'
import type { Translator } from '../../../types'
import { formatUtcTargetDaySummary, jobEffectiveStatusDescription } from '../adminBatchPresentation'
import type { AdminBatchViewFormatters } from '../adminBatchViewTypes'
import type { AdminBatchJobExecutionsController } from '../useAdminBatchJobExecutions'
import type { AdminHistoricalRecoveryTasksController } from '../useAdminHistoricalRecoveryTasks'
import { AdminBatchJobExecutionDetail } from './AdminBatchJobExecutionDetail'
import {
  CompactMetric,
  CompactStackedDateTimeMetric,
  Metric,
  MetricsAvailabilityWarning,
  OperationalMetricSummary,
  StackedDateTimeMetric,
} from './AdminBatchJobMetrics'
import { Pagination, PanelHeader, RemoteState, StatusBadge } from './AdminBatchUi'
import styles from './AdminBatchJobExecutionView.module.css'

export function AdminBatchJobExecutionView({
  formatters,
  historical,
  jobs,
  onOpenTargetDay,
  t,
}: {
  formatters: AdminBatchViewFormatters
  historical: AdminHistoricalRecoveryTasksController
  jobs: AdminBatchJobExecutionsController
  onOpenTargetDay: (targetDay: string) => void
  t: Translator
}) {
  const [jobNameDraft, setJobNameDraft] = useState(jobs.jobName)

  function applyJobName(event: FormEvent) {
    event.preventDefault()
    jobs.setJobName(jobNameDraft)
  }

  return (
    <div
      aria-labelledby="admin-batch-jobs-tab"
      className={styles.jobView}
      id="admin-batch-jobs-view"
      role="tabpanel"
    >
      <section className={styles.panel}>
        <PanelHeader
          description={t('adminBatch.currentJobsDescription')}
          title={t('adminBatch.currentJobs')}
        />
        <RemoteState
          onRetry={jobs.retryCurrentJobExecutions}
          state={jobs.currentJobExecutions}
          t={t}
        >
          {jobs.currentJobExecutions.data?.items.length === 0 ? (
            <div className={styles.inactiveBadge} role="status">
              <span aria-hidden="true" />
              {t('adminBatch.noCurrentJobs')}
            </div>
          ) : <div className={styles.currentGrid}>
            {jobs.currentJobExecutions.data?.items.map((execution) => {
              const selected = jobs.selectedJobExecutionId === execution.executionId
                && jobs.selectedJobExecutionSource === 'current'
              const targetDays = selected
                ? jobs.selectedJobExecution.data?.dailyExecution?.targets.map((target) => target.targetDay)
                : undefined
              return (
                <JobOverviewCard
                  execution={execution}
                  formatters={formatters}
                  key={execution.executionId}
                  onSelect={() => jobs.selectJobExecution(execution.executionId, 'current')}
                  selected={selected}
                  targetDays={targetDays}
                  t={t}
                >
                  {selected ? (
                    <RemoteState
                      onRetry={jobs.retryJobExecutionDetail}
                      state={jobs.selectedJobExecution}
                      t={t}
                    >
                      {jobs.selectedJobExecution.data ? (
                        <AdminBatchJobExecutionDetail
                          detail={jobs.selectedJobExecution.data}
                          formatters={formatters}
                          historical={historical}
                          onOpenTargetDay={onOpenTargetDay}
                          t={t}
                        />
                      ) : null}
                    </RemoteState>
                  ) : null}
                </JobOverviewCard>
              )
            })}
          </div>}
        </RemoteState>
      </section>

      <section className={styles.panel}>
        <PanelHeader
          description={jobs.executedOn
            ? `${t('adminBatch.allJobHistoryDescription')} ${jobs.executedOn} KST`
            : t('adminBatch.allJobHistoryDescription')}
          title={t('adminBatch.allJobHistory')}
        />
        <form className={styles.filters} onSubmit={applyJobName}>
          <label>
            <span>{t('adminBatch.jobName')}</span>
            <input
              onChange={(event) => setJobNameDraft(event.target.value)}
              placeholder={t('adminBatch.jobNamePlaceholder')}
              type="search"
              value={jobNameDraft}
            />
          </label>
          <label>
            <span>{t('adminBatch.jobStatus')}</span>
            <select
              onChange={(event) => jobs.setJobExecutionStatus(
                event.target.value as typeof jobs.jobExecutionStatus,
              )}
              value={jobs.jobExecutionStatus}
            >
              <option value="">{t('adminBatch.allJobStatuses')}</option>
              {adminJobExecutionStatuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
          <button type="submit">{t('adminBatch.applyFilters')}</button>
        </form>

        <RemoteState
          empty={jobs.jobExecutions.data?.items.length === 0}
          emptyDescription={t('adminBatch.emptyJobExecutionsDescription')}
          emptyTitle={t('adminBatch.emptyJobExecutionsTitle')}
          onRetry={jobs.retryJobExecutions}
          state={jobs.jobExecutions}
          t={t}
        >
          <div className={styles.executionList}>
            {jobs.jobExecutions.data?.items.map((execution) => {
              const selected = jobs.selectedJobExecutionId === execution.executionId
                && jobs.selectedJobExecutionSource === 'history'
              const targetDays = selected
                ? jobs.selectedJobExecution.data?.dailyExecution?.targets.map((target) => target.targetDay)
                : undefined
              return (
                <article className={styles.executionCard} data-selected={selected} key={execution.executionId}>
                  <button
                    aria-expanded={selected}
                    className={styles.executionToggle}
                    onClick={() => jobs.selectJobExecution(execution.executionId, 'history')}
                    type="button"
                  >
                    <JobIdentity execution={execution} targetDays={targetDays} t={t} />
                    <JobStatus execution={execution} t={t} />
                    <CompactMetric
                      label={t('adminBatch.stepProgress')}
                      value={`${formatters.formatNumber(execution.completedStepCount)} / ${formatters.formatNumber(execution.stepCount)}`}
                    />
                    <CompactStackedDateTimeMetric
                      label={t('adminBatch.startedAt')}
                      value={formatters.formatDetailDateTime(execution.startedAt)}
                    />
                    <CompactMetric
                      label={t('adminBatch.duration')}
                      value={formatters.formatDuration(execution.durationMs)}
                    />
                    <span aria-hidden="true" className={styles.expandIcon}>{selected ? '−' : '+'}</span>
                    <dl className={styles.executionMeta}>
                      <StackedDateTimeMetric
                        label={t('adminBatch.jobCreatedAt')}
                        value={formatters.formatDetailDateTime(execution.createdAt)}
                      />
                      <StackedDateTimeMetric
                        label={t('adminBatch.completedAt')}
                        value={formatters.formatDetailDateTime(execution.completedAt)}
                      />
                      <StackedDateTimeMetric
                        label={t('adminBatch.lastUpdatedAt')}
                        value={formatters.formatDetailDateTime(execution.lastUpdatedAt)}
                      />
                      <OperationalMetricSummary
                        formatNumber={formatters.formatNumber}
                        metrics={execution.metrics}
                        t={t}
                      />
                    </dl>
                  </button>
                  {selected ? (
                    <div className={styles.inlineDetail}>
                      <RemoteState
                        onRetry={jobs.retryJobExecutionDetail}
                        state={jobs.selectedJobExecution}
                        t={t}
                      >
                        {jobs.selectedJobExecution.data ? (
                          <AdminBatchJobExecutionDetail
                            detail={jobs.selectedJobExecution.data}
                            formatters={formatters}
                            historical={historical}
                            onOpenTargetDay={onOpenTargetDay}
                            t={t}
                          />
                        ) : null}
                      </RemoteState>
                    </div>
                  ) : null}
                </article>
              )
            })}
          </div>
          {jobs.jobExecutions.data ? (
            <Pagination
              onPageChange={jobs.setJobExecutionPage}
              pagination={jobs.jobExecutions.data.pagination}
              t={t}
            />
          ) : null}
        </RemoteState>
      </section>
    </div>
  )
}

function JobOverviewCard({
  children,
  execution,
  formatters,
  onSelect,
  selected,
  targetDays,
  t,
}: {
  children: ReactNode
  execution: AdminJobExecutionSummary
  formatters: AdminBatchViewFormatters
  onSelect: () => void
  selected: boolean
  targetDays?: readonly string[]
  t: Translator
}) {
  return (
    <article className={styles.currentCard} data-selected={selected}>
      <button aria-expanded={selected} className={styles.currentToggle} onClick={onSelect} type="button">
        <div className={styles.currentHeader}>
          <JobIdentity execution={execution} targetDays={targetDays} t={t} />
          <JobStatus execution={execution} t={t} />
        </div>
        <dl className={styles.compactMetrics}>
          <Metric label={t('adminBatch.currentStep')} value={execution.currentStepName} />
          <Metric
            label={t('adminBatch.stepProgress')}
            value={`${formatters.formatNumber(execution.completedStepCount)} / ${formatters.formatNumber(execution.stepCount)}`}
          />
          <Metric label={t('adminBatch.startedAt')} value={formatters.formatDateTime(execution.startedAt)} />
          <Metric label={t('adminBatch.lastUpdatedAt')} value={formatters.formatDateTime(execution.lastUpdatedAt)} />
        </dl>
      </button>
      {selected ? <div className={styles.inlineDetail}>{children}</div> : null}
    </article>
  )
}

function JobIdentity({
  execution,
  targetDays,
  t,
}: {
  execution: AdminJobExecutionSummary
  targetDays?: readonly string[]
  t: Translator
}) {
  const targetDaySummary = targetDays ? formatUtcTargetDaySummary(targetDays, t) : null
  return (
    <span className={styles.identity}>
      <small>#{execution.executionId} · {execution.category} · {execution.triggerType === 'MANUAL'
        ? t('adminBatch.manualTrigger')
        : t('adminBatch.automaticTrigger')}</small>
      <strong>{execution.jobName}</strong>
      <span>{execution.jobType}</span>
      {targetDaySummary ? <span className={styles.targetDaySummary}>{targetDaySummary}</span> : null}
    </span>
  )
}

function JobStatus({ execution, t }: { execution: AdminJobExecutionSummary; t: Translator }) {
  return (
    <span className={styles.statusStack}>
      <StatusBadge
        description={jobEffectiveStatusDescription(execution.effectiveStatus, t)}
        status={execution.effectiveStatus}
        t={t}
      />
      <small>{t('adminBatch.rawStatus')}: {execution.status}</small>
      <MetricsAvailabilityWarning
        available={execution.metricsAvailable}
        errorCode={execution.metricsErrorCode}
        t={t}
      />
    </span>
  )
}
