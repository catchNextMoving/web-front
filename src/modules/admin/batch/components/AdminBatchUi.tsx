import type { ReactNode } from 'react'
import type { AdminBatchRemoteState } from '../model/adminBatchRemoteState'
import type { AdminBatchPagination } from '../api/adminBatch'
import type { Translator } from '../../../../shared/types'
import styles from './AdminBatchDashboard.module.css'
import { statusDescription, statusLabel, statusTone } from '../model/adminBatchPresentation'

export function PanelHeader({ description, title }: { description?: string; title: string }) {
  return (
    <div className={styles.panelHeader}>
      <div>
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
    </div>
  )
}

export function RemoteState<T>({
  children,
  empty,
  emptyDescription,
  emptyTitle,
  onRetry,
  state,
  t,
}: {
  children: ReactNode
  empty?: boolean
  emptyDescription?: string
  emptyTitle?: string
  onRetry: () => void
  state: AdminBatchRemoteState<T>
  t: Translator
}) {
  if (state.loading) {
    return <StateCard busy description={t('adminBatch.loading')} />
  }

  if (state.error) {
    return (
      <StateCard
        action={(
          <button className={styles.secondaryButton} onClick={onRetry} type="button">
            {t('adminBatch.retry')}
          </button>
        )}
        description={state.error.userMessage ? state.error.message : t('adminBatch.errorDescription')}
        title={t('adminBatch.errorTitle')}
      />
    )
  }

  if (empty) {
    return <StateCard description={emptyDescription ?? ''} title={emptyTitle} />
  }

  return <>{children}</>
}

export function Pagination({
  onPageChange,
  pagination,
  t,
}: {
  onPageChange: (page: number) => void
  pagination: AdminBatchPagination
  t: Translator
}) {
  if (pagination.totalPages <= 1) {
    return null
  }

  return (
    <nav className={styles.pagination} aria-label={t('adminBatch.page')}>
      <button
        disabled={pagination.page <= 1}
        onClick={() => onPageChange(pagination.page - 1)}
        type="button"
      >
        {t('adminBatch.previous')}
      </button>
      <span>{t('adminBatch.page')} {pagination.page} {t('adminBatch.of')} {pagination.totalPages}</span>
      <button
        disabled={pagination.page >= pagination.totalPages}
        onClick={() => onPageChange(pagination.page + 1)}
        type="button"
      >
        {t('adminBatch.next')}
      </button>
    </nav>
  )
}

export function StatusBadge({
  description,
  status,
  t,
}: {
  description?: string
  status: string
  t: Translator
}) {
  return (
    <span
      className={`${styles.statusBadge} ${styles[statusTone(status)]}`}
      title={description ?? statusDescription(status, t)}
    >
      {statusLabel(status, t)}
    </span>
  )
}

function StateCard({
  action,
  busy,
  description,
  title,
}: {
  action?: ReactNode
  busy?: boolean
  description: string
  title?: string
}) {
  return (
    <div aria-busy={busy} className={styles.stateCard} role={busy ? 'status' : undefined}>
      {title ? <strong>{title}</strong> : null}
      <p>{description}</p>
      {action}
    </div>
  )
}
