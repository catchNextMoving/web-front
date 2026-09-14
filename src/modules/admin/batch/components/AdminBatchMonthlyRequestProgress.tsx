import { useState } from 'react'
import type { AdminBatchManualRequestSummary } from '../api/adminBatch'
import type { Translator } from '../../../../shared/types'
import type { AdminBatchViewFormatters } from '../model/adminBatchViewTypes'
import { useAdminHistoricalRecoveryTasks } from '../model/useAdminHistoricalRecoveryTasks'
import { useAdminMonthlyRequestExecution } from '../model/useAdminMonthlyRequestExecution'
import { AdminBatchHistoricalRecovery } from './AdminBatchHistoricalRecovery'
import { AdminBatchJobExecutionDetail } from './AdminBatchJobExecutionDetail'
import { RemoteState } from './AdminBatchUi'
import styles from './AdminBatchManualExecution.module.css'

export function AdminBatchMonthlyRequestProgress({ request, formatters, t, initiallyOpened = false, onInspect }: {
  initiallyOpened?: boolean
  onInspect?: () => void
  request: Extract<AdminBatchManualRequestSummary, { periodType: 'MONTHLY' }>
  formatters: AdminBatchViewFormatters
  t: Translator
}) {
  const [opened, setOpened] = useState(initiallyOpened)
  const execution = useAdminMonthlyRequestExecution(request.requestId, opened)
  const historical = useAdminHistoricalRecoveryTasks(opened, request.targetMonth)

  return (
    <section className={styles.progress}>
      <h3>{t('adminMonthly.progress')} · #{request.requestId} · {request.targetMonth}</h3>
      <p>{t('adminMonthly.retryHint')}</p>
      <button className={styles.submit} type="button" onClick={() => {
        if (!opened) { setOpened(true); onInspect?.() }
        else { execution.refresh(); historical.refresh() }
      }}>{t(opened ? 'adminMonthly.refresh' : 'adminMonthly.inspect')}</button>
      {opened ? <>
        <RemoteState state={execution.state} onRetry={execution.refresh} t={t}
          empty={!execution.state.data}
          emptyTitle={t('adminMonthly.noExecution')}
          emptyDescription={t('adminMonthly.noExecutionHint')}>
          {execution.state.data ? <>
            <p>{t('adminMonthly.latestExecution')}</p>
            <AdminBatchJobExecutionDetail detail={execution.state.data} formatters={formatters}
              historical={historical} t={t} onOpenTargetDay={() => {}} />
          </> : null}
        </RemoteState>
        {!execution.state.data?.historicalRecovery ? (
          <AdminBatchHistoricalRecovery controller={historical} formatters={formatters} t={t} />
        ) : null}
      </> : null}
    </section>
  )
}
