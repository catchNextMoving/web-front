import type {
  AdminSymbolLifecyclePage,
  AdminSymbolLifecycleQueryCategory,
  AdminSymbolLifecycleSummary,
} from '../../../lib/api/adminBatch'
import type { Translator } from '../../../types'
import styles from './AdminBatchLifecycle.module.css'
import type { AdminBatchRemoteState } from '../useAdminBatchDashboard'
import {
  lifecycleLabel,
  lifecycleQueryCategories,
} from '../adminBatchPresentation'

export function LifecycleSummary({
  category,
  formatNumber,
  onCategoryChange,
  state,
  t,
}: {
  category: AdminSymbolLifecycleQueryCategory
  formatNumber: (value: number | null | undefined) => string
  onCategoryChange: (category: AdminSymbolLifecycleQueryCategory) => void
  state: AdminBatchRemoteState<AdminSymbolLifecycleSummary>
  t: Translator
}) {
  const values = state.data ? {
    ALL: state.data.newSymbolCount
      + state.data.activeSymbolCount
      + state.data.unsupportedCandidateCount
      + state.data.unsupportedCompletedCount,
    NEW: state.data.newSymbolCount,
    ACTIVE: state.data.activeSymbolCount,
    UNSUPPORTED_CANDIDATE: state.data.unsupportedCandidateCount,
    UNSUPPORTED_COMPLETED: state.data.unsupportedCompletedCount,
  } : null

  return (
    <div className={styles.lifecycleSummary}>
      <ul className={styles.lifecycleLegend} aria-label={t('adminBatch.lifecycle')}>
        {lifecycleQueryCategories.map((item) => (
          <li data-lifecycle-category={item} key={item}>
            <button
              aria-pressed={category === item}
              onClick={() => onCategoryChange(item)}
              type="button"
            >
              <i aria-hidden="true" />
              <span>
                {item === 'ALL' ? t('adminBatch.allLifecycleStatuses') : lifecycleLabel(item, t)}
              </span>
              <strong>{formatNumber(values?.[item])}</strong>
            </button>
          </li>
        ))}
      </ul>
      {state.data ? <small>{t('adminBatch.observationZone')}: {state.data.observationZone}</small> : null}
    </div>
  )
}

export function LifecycleTable({
  data,
  formatDateTime,
  formatNumber,
  t,
}: {
  data: AdminSymbolLifecyclePage
  formatDateTime: (value: string | null | undefined) => string
  formatNumber: (value: number | null | undefined) => string
  t: Translator
}) {
  return (
    <ul className={styles.lifecycleCardGrid}>
      {data.items.map((item) => (
        <li
          className={styles.lifecycleCard}
          data-lifecycle-category={item.lifecycleCategory}
          key={item.symbolId}
        >
          <header>
            <div className={styles.lifecycleIdentity}>
              <strong>{item.symbol}</strong>
              <div>
                <small>{item.displayName}</small>
                <span>{item.marketType}</span>
              </div>
            </div>
            <span className={styles.lifecycleBadge}>
              {lifecycleLabel(item.lifecycleCategory, t)}
            </span>
          </header>
          <dl>
            {item.lifecycleCategory === 'NEW' ? (
              <div>
                <dt>{t('adminBatch.firstSeenAt')}</dt>
                <dd>{formatDateTime(item.firstSeenAt)}</dd>
              </div>
            ) : null}
            {item.lifecycleCategory === 'ACTIVE' ? (
              <div>
                <dt>{t('adminBatch.lastSeenAt')}</dt>
                <dd>{formatDateTime(item.lastSeenAt)}</dd>
              </div>
            ) : null}
            {item.lifecycleCategory === 'UNSUPPORTED_CANDIDATE' ? (
              <>
                <div>
                  <dt>{t('adminBatch.missingCount')}</dt>
                  <dd>{formatNumber(item.missingObservationCount)}</dd>
                </div>
                <div>
                  <dt>{t('adminBatch.lastMissingDate')}</dt>
                  <dd>{item.lastMissingObservationDate ?? t('adminBatch.noValue')}</dd>
                </div>
              </>
            ) : null}
            {item.lifecycleCategory === 'UNSUPPORTED_COMPLETED' ? (
              <>
                <div>
                  <dt>{t('adminBatch.statusObservedAt')}</dt>
                  <dd>{formatDateTime(item.statusObservedAt)}</dd>
                </div>
                <div>
                  <dt>{t('adminBatch.reasonCode')}</dt>
                  <dd>{item.reasonCode ?? t('adminBatch.noValue')}</dd>
                </div>
              </>
            ) : null}
          </dl>
        </li>
      ))}
    </ul>
  )
}
