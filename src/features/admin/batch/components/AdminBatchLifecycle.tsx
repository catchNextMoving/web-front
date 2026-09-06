import type {
  AdminSymbolLifecyclePage,
  AdminSymbolLifecycleEventPage,
  AdminSymbolLifecycleEventQueryType,
  AdminSymbolLifecycleEventSummary,
  AdminSymbolLifecycleQueryCategory,
  AdminSymbolLifecycleSummary,
} from '../../../../lib/api/adminBatch'
import { adminSymbolLifecycleEventTypes } from '../../../../lib/api/adminBatch'
import type { Translator } from '../../../../types'
import styles from './AdminBatchLifecycle.module.css'
import type { AdminBatchRemoteState } from '../adminBatchRemoteState'
import {
  lifecycleLabel,
  lifecycleQueryCategories,
} from '../adminBatchPresentation'

const lifecycleEventTypes = ['ALL', ...adminSymbolLifecycleEventTypes] as const

export function LifecycleEventSummary({
  eventType,
  formatNumber,
  onEventTypeChange,
  summary,
  t,
}: {
  eventType: AdminSymbolLifecycleEventQueryType
  formatNumber: (value: number | null | undefined) => string
  onEventTypeChange: (eventType: AdminSymbolLifecycleEventQueryType) => void
  summary: AdminSymbolLifecycleEventSummary
  t: Translator
}) {
  const values = {
    ALL: summary.newSymbolCount + summary.unsupportedCompletedCount,
    NEW: summary.newSymbolCount,
    UNSUPPORTED_COMPLETED: summary.unsupportedCompletedCount,
  }

  return (
    <div className={styles.lifecycleEventFilters}>
      {lifecycleEventTypes.map((item) => (
        <button
          aria-pressed={eventType === item}
          data-event-type={item}
          key={item}
          onClick={() => onEventTypeChange(item)}
          type="button"
        >
          <span>{item === 'ALL'
            ? t('adminBatch.allLifecycleEvents')
            : item === 'NEW'
              ? t('adminBatch.newLifecycleEvents')
              : t('adminBatch.unsupportedLifecycleEvents')}</span>
          <strong>{formatNumber(values[item])}</strong>
        </button>
      ))}
    </div>
  )
}

export function LifecycleEventList({
  data,
  formatDateTime,
  t,
}: {
  data: AdminSymbolLifecycleEventPage
  formatDateTime: (value: string | null | undefined) => string
  t: Translator
}) {
  return (
    <ul className={styles.lifecycleEventList}>
      {data.items.map((event) => (
        <li data-event-type={event.eventType} key={event.eventId}>
          <div>
            <strong>{event.symbol}</strong>
            <small>{event.displayName} · {event.marketType}</small>
          </div>
          <span>{event.eventType === 'NEW'
            ? t('adminBatch.newLifecycleEvents')
            : t('adminBatch.unsupportedLifecycleEvents')}</span>
          <dl>
            <div><dt>{t('adminBatch.eventOccurredAt')}</dt><dd>{formatDateTime(event.occurredAt)}</dd></div>
            <div><dt>{t('adminBatch.reasonCode')}</dt><dd>{event.reasonCode ?? t('adminBatch.noValue')}</dd></div>
          </dl>
        </li>
      ))}
    </ul>
  )
}

export function LifecycleSummary({
  category,
  formatDateTime,
  formatNumber,
  onCategoryChange,
  state,
  t,
}: {
  category: AdminSymbolLifecycleQueryCategory
  formatDateTime: (value: string | null | undefined) => string
  formatNumber: (value: number | null | undefined) => string
  onCategoryChange: (category: AdminSymbolLifecycleQueryCategory) => void
  state: AdminBatchRemoteState<AdminSymbolLifecycleSummary>
  t: Translator
}) {
  const values = state.data ? {
    ALL: state.data.activeSymbolCount
      + state.data.notTradingSymbolCount
      + state.data.unsupportedCandidateCount
      + state.data.unsupportedCompletedCount,
    ACTIVE: state.data.activeSymbolCount,
    NOT_TRADING: state.data.notTradingSymbolCount,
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
      {state.data ? (
        <small>
          {t('adminBatch.currentStatusAsOf')}: {formatDateTime(state.data.asOf)}
          {' · '}{state.data.observationZone}
        </small>
      ) : null}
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
            {item.lifecycleCategory === 'ACTIVE' ? (
              <div>
                <dt>{t('adminBatch.lastSeenAt')}</dt>
                <dd>{formatDateTime(item.lastSeenAt)}</dd>
              </div>
            ) : null}
            {item.lifecycleCategory === 'NOT_TRADING' ? (
              <>
                <div>
                  <dt>{t('adminBatch.providerStatus')}</dt>
                  <dd>{item.providerStatus ?? t('adminBatch.noValue')}</dd>
                </div>
                <div>
                  <dt>{t('adminBatch.reasonCode')}</dt>
                  <dd>{item.reasonCode ?? t('adminBatch.noValue')}</dd>
                </div>
              </>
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
