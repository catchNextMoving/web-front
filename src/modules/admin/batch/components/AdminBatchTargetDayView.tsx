import type { FormEvent } from 'react'
import type { AdminBatchSymbolRunStatusFilter } from '../api/adminBatch'
import type { Translator } from '../../../../shared/types'
import { runStatuses } from '../model/adminBatchPresentation'
import type { AdminBatchViewFormatters } from '../model/adminBatchViewTypes'
import type { AdminBatchTargetDayController } from '../model/useAdminBatchTargetDay'
import {
  LifecycleEventList,
  LifecycleEventSummary,
} from './AdminBatchLifecycle'
import {
  RunSummary,
  SymbolRunDetail,
  SymbolRunTable,
} from './AdminBatchRunComponents'
import { Pagination, PanelHeader, RemoteState, StatusBadge } from './AdminBatchUi'
import styles from './AdminBatchDashboard.module.css'

export function AdminBatchTargetDayView({
  controller,
  formatters,
  t,
}: {
  controller: AdminBatchTargetDayController
  formatters: AdminBatchViewFormatters
  t: Translator
}) {
  const { events, runs, symbols } = controller.controllers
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
            description={runs.targetDay
              ? `${t('adminBatch.targetDayResultDescription')} ${runs.targetDay} UTC`
              : t('adminBatch.runListDescription')}
            title={t('adminBatch.runList')}
          />
          <RemoteState
            empty={runs.runs.data?.items.length === 0}
            emptyDescription={t('adminBatch.emptyRunsDescription')}
            emptyTitle={t('adminBatch.emptyRunsTitle')}
            onRetry={runs.retryRuns}
            state={runs.runs}
            t={t}
          >
            <div className={styles.runList}>
              {runs.runs.data?.items.map((run) => (
                <button
                  aria-pressed={runs.selectedRunId === run.id}
                  className={runs.selectedRunId === run.id ? styles.selectedRun : ''}
                  key={run.id}
                  onClick={() => controller.selectRun(run.id)}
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
            {runs.runs.data ? (
              <Pagination
                onPageChange={controller.setRunPage}
                pagination={runs.runs.data.pagination}
                t={t}
              />
            ) : null}
          </RemoteState>
        </section>

        <section className={styles.panel}>
          <div className={styles.selectedRunHeading}>
            <PanelHeader title={t('adminBatch.selectedRun')} />
            {runs.runDetail.data ? (
              <div>
                <strong>{runs.runDetail.data.run.targetDay}</strong>
                <StatusBadge status={runs.runDetail.data.run.status} t={t} />
              </div>
            ) : null}
          </div>
          <RemoteState onRetry={runs.retryRunDetail} state={runs.runDetail} t={t}>
            {runs.runDetail.data ? (
              <RunSummary
                detail={runs.runDetail.data}
                formatNumber={formatters.formatNumber}
                t={t}
              />
            ) : null}
          </RemoteState>
        </section>
      </section>

      <section className={styles.panel}>
        <PanelHeader
          description={runs.targetDay
            ? `${t('adminBatch.lifecycleEventsTargetDescription')} ${runs.targetDay} UTC`
            : t('adminBatch.lifecycleEventsAllDescription')}
          title={t('adminBatch.lifecycleEvents')}
        />
        <RemoteState
          onRetry={events.retryLifecycleEventSummary}
          state={events.lifecycleEventSummary}
          t={t}
        >
          {events.lifecycleEventSummary.data ? (
            <LifecycleEventSummary
              eventType={events.lifecycleEventType}
              formatNumber={formatters.formatNumber}
              onEventTypeChange={events.setLifecycleEventType}
              summary={events.lifecycleEventSummary.data}
              t={t}
            />
          ) : null}
        </RemoteState>
        <RemoteState
          empty={events.lifecycleEvents.data?.items.length === 0}
          emptyDescription={t('adminBatch.emptyLifecycleEventsDescription')}
          emptyTitle={t('adminBatch.emptyLifecycleEventsTitle')}
          onRetry={events.retryLifecycleEvents}
          state={events.lifecycleEvents}
          t={t}
        >
          {events.lifecycleEvents.data ? (
            <LifecycleEventList
              data={events.lifecycleEvents.data}
              formatDateTime={formatters.formatDateTime}
              t={t}
            />
          ) : null}
          {events.lifecycleEvents.data ? (
            <Pagination
              onPageChange={events.setLifecycleEventPage}
              pagination={events.lifecycleEvents.data.pagination}
              t={t}
            />
          ) : null}
        </RemoteState>
      </section>

      <SymbolRunsSection controller={symbols} formatters={formatters} t={t} />
    </div>
  )
}

function SymbolRunsSection({
  controller,
  formatters,
  t,
}: {
  controller: AdminBatchTargetDayController['controllers']['symbols']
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
          controller.submitSymbolQuery()
        }}
      >
        <label className={styles.field}>
          <span>{t('adminBatch.status')}</span>
          <select
            onChange={(event) => controller.setSymbolStatus(
              event.target.value as AdminBatchSymbolRunStatusFilter,
            )}
            value={controller.symbolStatus}
          >
            <option value="">{t('adminBatch.allStatuses')}</option>
            <option value="UNFINISHED">{t('adminBatch.unfinishedStatusFilter')}</option>
            {runStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          <span>{t('adminBatch.marketType')}</span>
          <select onChange={(event) => controller.setMarketType(event.target.value)} value={controller.marketType}>
            <option value="">{t('adminBatch.allMarkets')}</option>
            <option value="SPOT">SPOT</option>
            <option value="USD_M_FUTURES">USD_M_FUTURES</option>
          </select>
        </label>
        <label className={`${styles.field} ${styles.searchField}`}>
          <span>{t('adminBatch.symbolSearch')}</span>
          <input
            onChange={(event) => controller.setSymbolQueryDraft(event.target.value)}
            placeholder={t('adminBatch.symbolSearchPlaceholder')}
            type="search"
            value={controller.symbolQueryDraft}
          />
        </label>
        <button className={styles.secondaryButton} type="submit">{t('adminBatch.search')}</button>
      </form>
      <RemoteState
        empty={controller.symbolRuns.data?.items.length === 0}
        emptyDescription={t('adminBatch.emptySymbolsDescription')}
        emptyTitle={t('adminBatch.emptySymbolsTitle')}
        onRetry={controller.retrySymbolRuns}
        state={controller.symbolRuns}
        t={t}
      >
        {controller.symbolRuns.data ? (
          <SymbolRunTable
            data={controller.symbolRuns.data}
            detailContent={(
              <RemoteState
                onRetry={controller.retrySymbolRunDetail}
                state={controller.symbolRunDetail}
                t={t}
              >
                {controller.symbolRunDetail.data ? (
                  <SymbolRunDetail
                    detail={controller.symbolRunDetail.data}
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
            onSelect={controller.selectSymbolRun}
            selectedId={controller.selectedSymbolRunId}
            t={t}
          />
        ) : null}
        {controller.symbolRuns.data ? (
          <Pagination
            onPageChange={controller.setSymbolPage}
            pagination={controller.symbolRuns.data.pagination}
            t={t}
          />
        ) : null}
      </RemoteState>
    </section>
  )
}
