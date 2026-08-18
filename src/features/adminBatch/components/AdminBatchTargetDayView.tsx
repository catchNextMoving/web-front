import type { FormEvent } from 'react'
import type { AdminBatchSymbolRunStatusFilter } from '../../../lib/api/adminBatch'
import type { Translator } from '../../../types'
import { runStatuses } from '../adminBatchPresentation'
import type { AdminBatchViewFormatters } from '../adminBatchViewTypes'
import type { AdminBatchDashboard } from '../useAdminBatchDashboard'
import {
  LifecycleEventList,
  LifecycleEventSummary,
} from './AdminBatchLifecycle'
import {
  RunSummary,
  SymbolRunDetail,
  SymbolRunTable,
} from './AdminBatchRunComponents'
import {
  Pagination,
  PanelHeader,
  RemoteState,
  StatusBadge,
} from './AdminBatchUi'
import styles from '../../../pages/AdminBinanceBatchPage.module.css'

export function AdminBatchTargetDayView({
  dashboard,
  formatters,
  t,
}: {
  dashboard: AdminBatchDashboard
  formatters: AdminBatchViewFormatters
  t: Translator
}) {
  return (
    <div
      aria-labelledby="admin-batch-target-day-tab"
      className={styles.targetDayView}
      id="admin-batch-target-day-view"
      role="tabpanel"
    >
      <section className={styles.runWorkspace}>
        <section className={styles.panel}>
          <PanelHeader
            description={dashboard.targetDay
              ? `${t('adminBatch.targetDayResultDescription')} ${dashboard.targetDay} UTC`
              : t('adminBatch.runListDescription')}
            title={t('adminBatch.runList')}
          />
          <RemoteState
            empty={dashboard.runs.data?.items.length === 0}
            emptyDescription={t('adminBatch.emptyRunsDescription')}
            emptyTitle={t('adminBatch.emptyRunsTitle')}
            onRetry={dashboard.retryRuns}
            state={dashboard.runs}
            t={t}
          >
            <div className={styles.runList}>
              {dashboard.runs.data?.items.map((run) => (
                <button
                  aria-pressed={dashboard.selectedRunId === run.id}
                  className={dashboard.selectedRunId === run.id ? styles.selectedRun : ''}
                  key={run.id}
                  onClick={() => dashboard.selectRun(run.id)}
                  type="button"
                >
                  <span>
                    <strong>{run.targetDay}</strong>
                    <StatusBadge status={run.status} t={t} />
                  </span>
                  <small>{t('adminBatch.scope')}: {run.scopeKey}</small>
                  <div className={styles.runMetaRow}>
                    <small>
                      {t('adminBatch.targetDuration')}: {run.targetDurationMs === null
                        ? t('adminBatch.targetDurationPending')
                        : formatters.formatDuration(run.targetDurationMs)}
                    </small>
                    <small>{t('adminBatch.updatedAt')}: {formatters.formatDateTime(run.updatedAt)}</small>
                  </div>
                </button>
              ))}
            </div>
            {dashboard.runs.data ? (
              <Pagination
                onPageChange={dashboard.setRunPage}
                pagination={dashboard.runs.data.pagination}
                t={t}
              />
            ) : null}
          </RemoteState>
        </section>

        <section className={styles.panel}>
          <div className={styles.selectedRunHeading}>
            <PanelHeader title={t('adminBatch.selectedRun')} />
            {dashboard.runDetail.data ? (
              <div>
                <strong>{dashboard.runDetail.data.run.targetDay}</strong>
                <StatusBadge status={dashboard.runDetail.data.run.status} t={t} />
              </div>
            ) : null}
          </div>
          <RemoteState onRetry={dashboard.retryRunDetail} state={dashboard.runDetail} t={t}>
            {dashboard.runDetail.data ? (
              <RunSummary
                detail={dashboard.runDetail.data}
                formatNumber={formatters.formatNumber}
                t={t}
              />
            ) : null}
          </RemoteState>
        </section>
      </section>

      <section className={styles.panel}>
        <PanelHeader
          description={dashboard.targetDay
            ? `${t('adminBatch.lifecycleEventsTargetDescription')} ${dashboard.targetDay} UTC`
            : t('adminBatch.lifecycleEventsAllDescription')}
          title={t('adminBatch.lifecycleEvents')}
        />
        <RemoteState
          onRetry={dashboard.retryLifecycleEventSummary}
          state={dashboard.lifecycleEventSummary}
          t={t}
        >
          {dashboard.lifecycleEventSummary.data ? (
            <LifecycleEventSummary
              eventType={dashboard.lifecycleEventType}
              formatNumber={formatters.formatNumber}
              onEventTypeChange={dashboard.setLifecycleEventType}
              summary={dashboard.lifecycleEventSummary.data}
              t={t}
            />
          ) : null}
        </RemoteState>
        <RemoteState
          empty={dashboard.lifecycleEvents.data?.items.length === 0}
          emptyDescription={t('adminBatch.emptyLifecycleEventsDescription')}
          emptyTitle={t('adminBatch.emptyLifecycleEventsTitle')}
          onRetry={dashboard.retryLifecycleEvents}
          state={dashboard.lifecycleEvents}
          t={t}
        >
          {dashboard.lifecycleEvents.data ? (
            <LifecycleEventList
              data={dashboard.lifecycleEvents.data}
              formatDateTime={formatters.formatDateTime}
              t={t}
            />
          ) : null}
          {dashboard.lifecycleEvents.data ? (
            <Pagination
              onPageChange={dashboard.setLifecycleEventPage}
              pagination={dashboard.lifecycleEvents.data.pagination}
              t={t}
            />
          ) : null}
        </RemoteState>
      </section>

      <SymbolRunsSection dashboard={dashboard} formatters={formatters} t={t} />
    </div>
  )
}

function SymbolRunsSection({
  dashboard,
  formatters,
  t,
}: {
  dashboard: AdminBatchDashboard
  formatters: AdminBatchViewFormatters
  t: Translator
}) {
  return (
    <section className={styles.panel}>
      <PanelHeader description={t('adminBatch.symbolRunsDescription')} title={t('adminBatch.symbolRuns')} />
      <form
        className={styles.filters}
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          dashboard.submitSymbolQuery()
        }}
      >
        <label className={styles.field}>
          <span>{t('adminBatch.status')}</span>
          <select
            onChange={(event) => dashboard.setSymbolStatus(
              event.target.value as AdminBatchSymbolRunStatusFilter,
            )}
            value={dashboard.symbolStatus}
          >
            <option value="">{t('adminBatch.allStatuses')}</option>
            <option value="UNFINISHED">{t('adminBatch.unfinishedStatusFilter')}</option>
            {runStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          <span>{t('adminBatch.marketType')}</span>
          <select onChange={(event) => dashboard.setMarketType(event.target.value)} value={dashboard.marketType}>
            <option value="">{t('adminBatch.allMarkets')}</option>
            <option value="SPOT">SPOT</option>
            <option value="USD_M_FUTURES">USD_M_FUTURES</option>
          </select>
        </label>
        <label className={`${styles.field} ${styles.searchField}`}>
          <span>{t('adminBatch.symbolSearch')}</span>
          <input
            onChange={(event) => dashboard.setSymbolQueryDraft(event.target.value)}
            placeholder={t('adminBatch.symbolSearchPlaceholder')}
            type="search"
            value={dashboard.symbolQueryDraft}
          />
        </label>
        <button className={styles.secondaryButton} type="submit">{t('adminBatch.search')}</button>
      </form>
      <RemoteState
        empty={dashboard.symbolRuns.data?.items.length === 0}
        emptyDescription={t('adminBatch.emptySymbolsDescription')}
        emptyTitle={t('adminBatch.emptySymbolsTitle')}
        onRetry={dashboard.retrySymbolRuns}
        state={dashboard.symbolRuns}
        t={t}
      >
        {dashboard.symbolRuns.data ? (
          <SymbolRunTable
            data={dashboard.symbolRuns.data}
            detailContent={(
              <RemoteState
                onRetry={dashboard.retrySymbolRunDetail}
                state={dashboard.symbolRunDetail}
                t={t}
              >
                {dashboard.symbolRunDetail.data ? (
                  <SymbolRunDetail
                    detail={dashboard.symbolRunDetail.data}
                    formatDateTime={formatters.formatDateTime}
                    formatDuration={formatters.formatDuration}
                    formatNumber={formatters.formatNumber}
                    t={t}
                  />
                ) : null}
              </RemoteState>
            )}
            formatDateTime={formatters.formatDateTime}
            formatNumber={formatters.formatNumber}
            onSelect={dashboard.selectSymbolRun}
            selectedId={dashboard.selectedSymbolRunId}
            t={t}
          />
        ) : null}
        {dashboard.symbolRuns.data ? (
          <Pagination
            onPageChange={dashboard.setSymbolPage}
            pagination={dashboard.symbolRuns.data.pagination}
            t={t}
          />
        ) : null}
      </RemoteState>
    </section>
  )
}
