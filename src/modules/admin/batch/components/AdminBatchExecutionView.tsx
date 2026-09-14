import type { Translator } from '../../../../shared/types'
import type { AdminBatchViewFormatters } from '../model/adminBatchViewTypes'
import type { AdminBatchExecutionsController } from '../model/useAdminBatchExecutions'
import { BatchExecutionList } from './AdminBatchExecutions'
import { Pagination, PanelHeader, RemoteState } from './AdminBatchUi'
import styles from './AdminBatchDashboard.module.css'

export function AdminBatchExecutionView({
  daily,
  formatters,
  onOpenManualRequest,
  onOpenTargetDay,
  t,
}: {
  daily: AdminBatchExecutionsController
  formatters: AdminBatchViewFormatters
  onOpenManualRequest: (requestId: number) => void
  onOpenTargetDay: (targetDay: string) => void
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
        description={daily.executionDate
          ? `${t('adminBatch.executionDateResultDescription')} ${daily.executionDate} KST`
          : t('adminBatch.allExecutionHistoryDescription')}
        title={t('adminBatch.executionHistory')}
      />
      <RemoteState
        empty={daily.executions.data?.items.length === 0}
        emptyDescription={t('adminBatch.emptyExecutionsDescription')}
        emptyTitle={t('adminBatch.emptyExecutionsTitle')}
        onRetry={daily.retryExecutions}
        state={daily.executions}
        t={t}
      >
        {daily.executions.data ? (
          <BatchExecutionList
            data={daily.executions.data}
            formatDateTime={formatters.formatDateTime}
            formatDuration={formatters.formatDuration}
            formatNumber={formatters.formatNumber}
            onOpenTargetDay={onOpenTargetDay}
            onOpenManualRequest={onOpenManualRequest}
            t={t}
          />
        ) : null}
        {daily.executions.data ? (
          <Pagination
            onPageChange={daily.setExecutionPage}
            pagination={daily.executions.data.pagination}
            t={t}
          />
        ) : null}
      </RemoteState>
    </section>
  )
}
