import type { Translator } from '../../../types'
import type { AdminBatchViewFormatters } from '../adminBatchViewTypes'
import type { AdminBatchDashboard } from '../useAdminBatchDashboard'
import { BatchExecutionList } from './AdminBatchExecutions'
import { Pagination, PanelHeader, RemoteState } from './AdminBatchUi'
import styles from '../AdminBatchDashboard.module.css'

export function AdminBatchExecutionView({
  dashboard,
  formatters,
  t,
}: {
  dashboard: AdminBatchDashboard
  formatters: AdminBatchViewFormatters
  t: Translator
}) {
  return (
    <section
      aria-labelledby="admin-batch-execution-tab"
      className={styles.panel}
      id="admin-batch-execution-view"
      role="tabpanel"
    >
      <PanelHeader
        description={dashboard.executionDate
          ? `${t('adminBatch.executionDateResultDescription')} ${dashboard.executionDate} KST`
          : t('adminBatch.allExecutionHistoryDescription')}
        title={t('adminBatch.executionHistory')}
      />
      <RemoteState
        empty={dashboard.executions.data?.items.length === 0}
        emptyDescription={t('adminBatch.emptyExecutionsDescription')}
        emptyTitle={t('adminBatch.emptyExecutionsTitle')}
        onRetry={dashboard.retryExecutions}
        state={dashboard.executions}
        t={t}
      >
        {dashboard.executions.data ? (
          <BatchExecutionList
            data={dashboard.executions.data}
            formatDateTime={formatters.formatDateTime}
            formatDuration={formatters.formatDuration}
            formatNumber={formatters.formatNumber}
            onOpenTargetDay={(targetDay) => {
              dashboard.setTargetDay(targetDay)
              dashboard.setViewMode('targetDays')
            }}
            onOpenManualRequest={dashboard.openManualRequest}
            t={t}
          />
        ) : null}
        {dashboard.executions.data ? (
          <Pagination
            onPageChange={dashboard.setExecutionPage}
            pagination={dashboard.executions.data.pagination}
            t={t}
          />
        ) : null}
      </RemoteState>
    </section>
  )
}
