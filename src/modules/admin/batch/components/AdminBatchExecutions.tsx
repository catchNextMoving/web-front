import { useState } from 'react'
import type {
  AdminBatchExecutionPage,
  AdminBatchExecutionSummary,
} from '../api/adminBatch'
import type { Translator } from '../../../../shared/types'
import {
  executionStageDescription,
  executionStatusDescription,
} from '../model/adminBatchPresentation'
import { toggleExpandedExecution } from '../model/adminBatchState'
import { StatusBadge } from './AdminBatchUi'
import styles from './AdminBatchExecutions.module.css'

type NumberFormatter = (value: number | null | undefined) => string
type DateTimeFormatter = (value: string | null | undefined) => string
type DurationFormatter = (value: number | null | undefined) => string

export function InactiveBatchExecutionBadge({ t }: { t: Translator }) {
  return (
    <div className={styles.inactiveBadge} role="status">
      <span aria-hidden="true" />
      {t('adminBatch.noCurrentExecution')}
    </div>
  )
}

export function ActiveBatchExecutionCard({
  execution,
  formatDateTime,
  formatNumber,
  onOpenManualRequest,
  t,
}: {
  execution: AdminBatchExecutionSummary
  formatDateTime: DateTimeFormatter
  formatNumber: NumberFormatter
  onOpenManualRequest: (requestId: number) => void
  t: Translator
}) {
  const manualRequestId = execution.manualRequestId

  return (
    <section className={styles.activeCard} aria-live="polite">
      <div className={styles.activeTitle}>
        <span aria-hidden="true" />
        <div>
          <h2>
            {t('adminBatch.currentExecution')}
            <TriggerBadge execution={execution} t={t} />
          </h2>
          <p>{t('adminBatch.currentExecutionDescription')}</p>
        </div>
        <StatusBadge
          description={executionStatusDescription(execution.status, t)}
          status={execution.status}
          t={t}
        />
      </div>
      <dl className={styles.activeMetrics}>
        <div>
          <dt>{t('adminBatch.currentTargetDay')}</dt>
          <dd>{execution.currentTargetDay ?? t('adminBatch.noValue')}</dd>
        </div>
        <div>
          <dt>{t('adminBatch.currentStage')}</dt>
          <dd title={execution.currentStage
            ? executionStageDescription(execution.currentStage, t)
            : undefined}
          >
            {execution.currentStage ?? t('adminBatch.noValue')}
          </dd>
        </div>
        <div>
          <dt>{t('adminBatch.executionProgress')}</dt>
          <dd>{formatNumber(execution.completedTargetCount)} / {formatNumber(execution.plannedTargetCount)}</dd>
        </div>
        <div>
          <dt>{t('adminBatch.startedAt')}</dt>
          <dd>{formatDateTime(execution.startedAt)}</dd>
        </div>
      </dl>
      {manualRequestId !== null ? (
        <button
          className={styles.manualRequestLink}
          onClick={() => onOpenManualRequest(manualRequestId)}
          type="button"
        >
          {t('adminBatch.manualRequestId')} #{formatNumber(manualRequestId)}
        </button>
      ) : null}
    </section>
  )
}

export function BatchExecutionList({
  data,
  formatDateTime,
  formatDuration,
  formatNumber,
  onOpenTargetDay,
  onOpenManualRequest,
  t,
}: {
  data: AdminBatchExecutionPage
  formatDateTime: DateTimeFormatter
  formatDuration: DurationFormatter
  formatNumber: NumberFormatter
  onOpenTargetDay: (targetDay: string) => void
  onOpenManualRequest: (requestId: number) => void
  t: Translator
}) {
  const [expandedId, setExpandedId] = useState<number | null>(null)

  return (
    <div className={styles.executionList}>
      {data.items.map((execution) => {
        const expanded = expandedId === execution.batchExecutionId
        const multipleTargets = execution.targets.length > 1
        const manualRequestId = execution.manualRequestId

        return (
          <article
            className={styles.executionCard}
            data-multiple-targets={multipleTargets}
            key={execution.batchExecutionId}
          >
            <button
              aria-expanded={expanded}
              className={styles.executionToggle}
              onClick={() => setExpandedId((currentId) => toggleExpandedExecution(
                currentId,
                execution.batchExecutionId,
              ))}
              type="button"
            >
              <span className={styles.executionIdentity}>
                <small>
                  {t('adminBatch.executionId')} #{formatNumber(execution.batchExecutionId)}
                  <TriggerBadge execution={execution} t={t} />
                </small>
                <strong>{multipleTargets
                  ? t('adminBatch.multiTargetExecution')
                  : t('adminBatch.singleTargetExecution')}</strong>
              </span>
              <span className={styles.executionStatus}>
                <StatusBadge
                  description={executionStatusDescription(execution.status, t)}
                  status={execution.status}
                  t={t}
                />
              </span>
              <span className={styles.executionMetric}>
                <small>{t('adminBatch.executionTargetCount')}</small>
                <strong>{formatNumber(execution.targets.length)}</strong>
              </span>
              <span className={`${styles.executionMetric} ${styles.startedMetric}`}>
                <small>{t('adminBatch.startedAt')}</small>
                <strong>{formatDateTime(execution.startedAt)}</strong>
              </span>
              <span className={styles.executionMetric}>
                <small>{t('adminBatch.duration')}</small>
                <strong>{formatDuration(execution.durationMs)}</strong>
              </span>
              <span className={styles.expandIcon} aria-hidden="true">{expanded ? '−' : '+'}</span>
            </button>

            {expanded ? (
              <div className={styles.executionTargets}>
                <div className={styles.targetSummary}>
                  <span>{t('adminBatch.executionProgress')}</span>
                  <strong>
                    {formatNumber(execution.completedTargetCount)} / {formatNumber(execution.plannedTargetCount)}
                  </strong>
                  {execution.currentTargetDay ? (
                    <span>{t('adminBatch.currentTargetDay')}: <strong>{execution.currentTargetDay}</strong></span>
                  ) : null}
                  {manualRequestId !== null ? (
                    <button
                      className={styles.manualRequestLink}
                      onClick={() => onOpenManualRequest(manualRequestId)}
                      type="button"
                    >
                      {t('adminBatch.manualRequestId')} #{formatNumber(manualRequestId)}
                    </button>
                  ) : null}
                </div>
                <ul>
                  {execution.targets.map((target) => (
                    <li data-current={target.targetDay === execution.currentTargetDay} key={target.targetDay}>
                      <div>
                        <strong>{target.targetDay}</strong>
                        <span>{target.selectionReason === 'BACKLOG'
                          ? t('adminBatch.backlogTarget')
                          : t('adminBatch.requestedTarget')}</span>
                      </div>
                      {target.status ? <StatusBadge status={target.status} t={t} /> : <span>{t('adminBatch.noValue')}</span>}
                      <dl>
                        <div><dt>{t('adminBatch.targetDuration')}</dt><dd>{formatDuration(target.durationMs)}</dd></div>
                        <div><dt>{t('adminBatch.startedAt')}</dt><dd>{formatDateTime(target.startedAt)}</dd></div>
                        <div><dt>{t('adminBatch.completedAt')}</dt><dd>{formatDateTime(target.completedAt)}</dd></div>
                      </dl>
                      <button onClick={() => onOpenTargetDay(target.targetDay)} type="button">
                        {t('adminBatch.openTargetDay')}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </article>
        )
      })}
    </div>
  )
}

function TriggerBadge({
  execution,
  t,
}: {
  execution: AdminBatchExecutionSummary
  t: Translator
}) {
  return (
    <span className={styles.triggerBadge} data-trigger={execution.triggerType}>
      {execution.triggerType === 'MANUAL'
        ? t('adminBatch.manualTrigger')
        : t('adminBatch.automaticTrigger')}
    </span>
  )
}
