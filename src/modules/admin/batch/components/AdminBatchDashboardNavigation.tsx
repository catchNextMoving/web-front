import type { Translator } from '../../../../shared/types'
import type { AdminBatchDashboard } from '../model/useAdminBatchDashboard'
import { shiftIsoDate } from '../model/adminBatchState'
import styles from './AdminBatchDashboardNavigation.module.css'

export function AdminBatchDashboardNavigation({
  dashboard,
  t,
  todayInSeoul,
  yesterdayInSeoul,
}: {
  dashboard: AdminBatchDashboard
  t: Translator
  todayInSeoul: string
  yesterdayInSeoul: string
}) {
  const { daily, jobs, targetDay } = dashboard.controllers
  return (
    <section className={styles.dashboardNavigation}>
      <div className={styles.viewTabs} role="tablist" aria-label={t('adminBatch.dashboardView')}>
        <button
          aria-controls="admin-batch-jobs-view"
          aria-selected={dashboard.viewMode === 'jobs'}
          id="admin-batch-jobs-tab"
          onClick={() => dashboard.setViewMode('jobs')}
          role="tab"
          type="button"
        >
          <strong>{t('adminBatch.allJobsView')}</strong>
          <small>{t('adminBatch.allJobsViewDescription')}</small>
        </button>
        <button
          aria-controls="admin-batch-execution-view"
          aria-selected={dashboard.viewMode === 'executions'}
          id="admin-batch-execution-tab"
          onClick={() => dashboard.setViewMode('executions')}
          role="tab"
          type="button"
        >
          <strong>{t('adminBatch.dailyExecutionView')}</strong>
          <small>{t('adminBatch.executionViewDescription')}</small>
        </button>
        <button
          aria-controls="admin-batch-target-day-view"
          aria-selected={dashboard.viewMode === 'targetDays'}
          id="admin-batch-target-day-tab"
          onClick={() => dashboard.setViewMode('targetDays')}
          role="tab"
          type="button"
        >
          <strong>{t('adminBatch.targetDayView')}</strong>
          <small>{t('adminBatch.targetDayViewDescription')}</small>
        </button>
        <button
          aria-controls="admin-batch-manual-view"
          aria-selected={dashboard.viewMode === 'manual'}
          id="admin-batch-manual-tab"
          onClick={() => dashboard.setViewMode('manual')}
          role="tab"
          type="button"
        >
          <strong>{t('adminBatch.manualView')}</strong>
          <small>{t('adminBatch.manualViewDescription')}</small>
        </button>
      </div>

      {dashboard.viewMode === 'jobs' ? (
        <DateFilter
          allLabel={t('adminBatch.allDates')}
          description={t('adminBatch.jobExecutionDateDescription')}
          id="admin-job-execution-date"
          label={t('adminBatch.jobExecutionDate')}
          max={todayInSeoul}
          nextLabel={t('adminBatch.nextJobExecutionDate')}
          onChange={jobs.setJobExecutedOn}
          previousLabel={t('adminBatch.previousJobExecutionDate')}
          shortcutLabel={t('adminBatch.today')}
          shortcutValue={todayInSeoul}
          value={jobs.executedOn}
        />
      ) : dashboard.viewMode === 'executions' ? (
        <DateFilter
          allLabel={t('adminBatch.allDates')}
          description={t('adminBatch.executionDateInlineDescription')}
          id="admin-execution-date"
          label={t('adminBatch.executionDate')}
          max={todayInSeoul}
          nextLabel={t('adminBatch.nextExecutionDate')}
          onChange={daily.setExecutionDate}
          previousLabel={t('adminBatch.previousExecutionDate')}
          shortcutLabel={t('adminBatch.today')}
          shortcutValue={todayInSeoul}
          value={daily.executionDate}
        />
      ) : dashboard.viewMode === 'targetDays' ? (
        <DateFilter
          allLabel={t('adminBatch.allDates')}
          description={t('adminBatch.utcTargetDayInlineDescription')}
          id="admin-utc-target-day"
          label={t('adminBatch.utcTargetDay')}
          max={yesterdayInSeoul}
          nextLabel={t('adminBatch.nextUtcTargetDay')}
          onChange={targetDay.setTargetDay}
          previousLabel={t('adminBatch.previousUtcTargetDay')}
          shortcutLabel={t('adminBatch.yesterday')}
          shortcutValue={yesterdayInSeoul}
          value={targetDay.controllers.runs.targetDay}
        />
      ) : <div className={styles.manualHint}>{t('adminBatch.manualNavigationHint')}</div>}
    </section>
  )
}

function DateFilter({
  allLabel,
  description,
  id,
  label,
  max,
  nextLabel,
  onChange,
  previousLabel,
  shortcutLabel,
  shortcutValue,
  value,
}: {
  allLabel: string
  description: string
  id: string
  label: string
  max: string
  nextLabel: string
  onChange: (value: string) => void
  previousLabel: string
  shortcutLabel: string
  shortcutValue: string
  value: string
}) {
  return (
    <div className={styles.dateFilter}>
      <div className={styles.dateLabelRow}>
        <label htmlFor={id}>{label}</label>
        <p>- {description}</p>
      </div>
      <div className={styles.dateControl}>
        <button
          aria-label={previousLabel}
          disabled={!value}
          onClick={() => onChange(shiftIsoDate(value, -1))}
          type="button"
        >
          ‹
        </button>
        <input
          id={id}
          max={max}
          onChange={(event) => onChange(event.target.value)}
          type="date"
          value={value}
        />
        <button
          aria-label={nextLabel}
          disabled={!value || value >= max}
          onClick={() => onChange(shiftIsoDate(value, 1))}
          type="button"
        >
          ›
        </button>
        <button onClick={() => onChange(shortcutValue)} type="button">{shortcutLabel}</button>
        <button disabled={!value} onClick={() => onChange('')} type="button">{allLabel}</button>
      </div>
    </div>
  )
}
