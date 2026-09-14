import { useState } from 'react'
import { AdminBatchMonthlyRequestProgress } from './AdminBatchMonthlyRequestProgress'
import type { AdminBatchManualRequestSummary } from '../api/adminBatch'
import type { Translator } from '../../../../shared/types'
import type { AdminBatchViewFormatters } from '../model/adminBatchViewTypes'
import type { AdminBatchManualRequestsController } from '../model/useAdminBatchManualRequests'
import { manualRequestStatusDescription } from '../model/adminBatchPresentation'
import { ManualExecutionForm } from './AdminBatchManualExecutionForm'
import { Pagination, PanelHeader, RemoteState, StatusBadge } from './AdminBatchUi'
import styles from './AdminBatchManualExecution.module.css'

export function AdminBatchManualExecution({
  controller,
  formatters,
  t,
}: {
  controller: AdminBatchManualRequestsController
  formatters: AdminBatchViewFormatters
  t: Translator
}) {
  const [inspectedRequestId, setInspectedRequestId] = useState<number | null>(null)
  const [periodType, setPeriodType] = useState<'DAILY' | 'MONTHLY'>('DAILY')
  const selectedRequestVisible = controller.manualRequests.data?.items.some(
    (request) => request.requestId === controller.selectedManualRequestId,
  ) ?? false

  return (
    <section
      aria-labelledby="admin-batch-manual-tab"
      className={styles.panel}
      id="admin-batch-manual-view"
      role="tabpanel"
    >
      <PanelHeader
        description={t('adminMonthly.description')}
        title={t('adminBatch.manualExecution')}
      />
      <div className={styles.periodSelector} role="group" aria-label={t('adminMonthly.periodType')}>
        {(['DAILY', 'MONTHLY'] as const).map((period) => (
          <button type="button" key={period} aria-pressed={periodType === period}
            disabled={controller.submitting} onClick={() => setPeriodType(period)}>
            {t(period === 'MONTHLY' ? 'adminMonthly.monthly' : 'adminMonthly.daily')}
          </button>
        ))}
      </div>
      <div className={styles.layout}>
        <ManualExecutionForm
          key={periodType}
          periodType={periodType}
          createRequest={controller.createManualRequest}
          createdRequestId={controller.createdRequestId}
          submitUncertain={controller.submitError !== null && (controller.submitError.status === 0 || controller.submitError.status >= 500)}
          submitError={controller.submitError
            ? controller.submitError.userMessage
              ? controller.submitError.message
              : t(controller.submitError.status === 0 || controller.submitError.status >= 500
                ? 'adminMonthly.resultUnknown' : 'adminBatch.manualSubmitError')
            : null}
          submitting={controller.submitting}
          t={t}
        />
        <section className={styles.history}>
          <h3>{t('adminBatch.manualHistory')}</h3>
          <RemoteState
            empty={controller.manualRequests.data?.items.length === 0}
            emptyDescription={t('adminBatch.emptyManualRequestsDescription')}
            emptyTitle={t('adminBatch.emptyManualRequestsTitle')}
            onRetry={controller.retryManualRequests}
            state={controller.manualRequests}
            t={t}
          >
            {controller.manualRequests.data ? (
              <>
                <div className={styles.requestList}>
                  {controller.manualRequests.data.items.map((request) => {
                    const selected = controller.selectedManualRequestId === request.requestId
                    return (
                      <div className={styles.requestEntry} key={request.requestId}>
                        <button
                          aria-pressed={selected}
                          className={styles.requestCard}
                          onClick={() => controller.selectManualRequest(request.requestId)}
                          type="button"
                        >
                          <span className={styles.requestIdentity}>
                            <strong>#{formatters.formatNumber(request.requestId)} · {request.periodType === 'MONTHLY' ? request.targetMonth : request.targetDay}</strong>
                            <small>
                              {request.symbolSelectionMode === 'ALL'
                                ? t('adminBatch.manualAllSelectedMarketSymbols')
                                : `${request.symbols.length} ${t('adminBatch.symbolCountUnit')}`}
                              {' · '}{request.marketTypes.join(', ')}
                            </small>
                          </span>
                          <span className={styles.requestBadges}>
                            <span className={styles.selectionBadge}>{t(request.periodType === 'MONTHLY' ? 'adminMonthly.monthly' : 'adminMonthly.daily')}</span>
                            <SymbolSelectionBadge request={request} t={t} />
                            <StatusBadge
                              description={manualRequestStatusDescription(request.status, t, request.periodType)}
                              status={request.status}
                              t={t}
                            />
                          </span>
                          <time>{formatters.formatDateTime(request.createdAt)}</time>
                        </button>
                        {selected ? (
                          <SelectedManualRequestDetail
                            controller={controller}
                            formatters={formatters}
                            t={t}
                          />
                        ) : null}
                      </div>
                    )
                  })}
                </div>
                <Pagination
                  onPageChange={controller.setManualRequestPage}
                  pagination={controller.manualRequests.data.pagination}
                  t={t}
                />
              </>
            ) : null}
          </RemoteState>
          {controller.selectedManualRequestId !== null && !selectedRequestVisible ? (
            <SelectedManualRequestDetail controller={controller} formatters={formatters} t={t} />
          ) : null}
        </section>
      </div>
      {controller.selectedManualRequest.data?.periodType === 'MONTHLY' ? (
        <AdminBatchMonthlyRequestProgress
          key={`${controller.selectedManualRequest.data.requestId}:${controller.refreshVersion}`}
          initiallyOpened={inspectedRequestId === controller.selectedManualRequest.data.requestId}
          onInspect={() => setInspectedRequestId(controller.selectedManualRequest.data!.requestId)}
          request={controller.selectedManualRequest.data}
          formatters={formatters}
          t={t}
        />
      ) : null}
    </section>
  )
}

function SelectedManualRequestDetail({
  controller,
  formatters,
  t,
}: {
  controller: AdminBatchManualRequestsController
  formatters: AdminBatchViewFormatters
  t: Translator
}) {
  return (
    <RemoteState
      onRetry={controller.retryManualRequest}
      state={controller.selectedManualRequest}
      t={t}
    >
      {controller.selectedManualRequest.data ? (
        <ManualRequestDetail
          formatDateTime={formatters.formatDateTime}
          request={controller.selectedManualRequest.data}
          t={t}
        />
      ) : null}
    </RemoteState>
  )
}

function ManualRequestDetail({
  formatDateTime,
  request,
  t,
}: {
  formatDateTime: (value: string | null | undefined) => string
  request: AdminBatchManualRequestSummary
  t: Translator
}) {
  return (
    <section className={styles.detail}>
      <header>
        <h4>{t('adminBatch.manualRequestDetail')} #{request.requestId}</h4>
        <span className={styles.requestBadges}>
          <span className={styles.selectionBadge}>{t(request.periodType === 'MONTHLY' ? 'adminMonthly.monthly' : 'adminMonthly.daily')}</span>
          <SymbolSelectionBadge request={request} t={t} />
          <StatusBadge
            description={manualRequestStatusDescription(request.status, t, request.periodType)}
            status={request.status}
            t={t}
          />
        </span>
      </header>
      <dl>
        <PreviewItem label={t(request.periodType === 'MONTHLY' ? 'adminMonthly.targetMonth' : 'adminBatch.manualTargetDay')} value={request.periodType === 'MONTHLY' ? request.targetMonth : request.targetDay} />
        <PreviewItem label={t('adminBatch.manualMarkets')} value={request.marketTypes.join(', ')} />
        <PreviewItem
          label={t('adminBatch.manualSymbolSelectionMode')}
          value={request.symbolSelectionMode === 'ALL'
            ? t('adminBatch.manualAllSymbols')
            : t('adminBatch.manualExplicitSymbols')}
        />
        <PreviewItem
          label={t('adminBatch.manualSymbols')}
          value={request.symbolSelectionMode === 'ALL'
            ? t('adminBatch.manualAllSelectedMarketSymbols')
            : request.symbols.join(', ')}
        />
        <PreviewItem label={t('adminBatch.manualSourceIntervals')} value={request.sourceIntervals.join(', ')} />
        <PreviewItem label={t('adminBatch.generatedIntervals')} value={request.generatedIntervals.join(', ')} />
        <PreviewItem label={t('adminBatch.requestedBy')} value={request.requestedByEmail} />
        <PreviewItem label={t('adminBatch.createdAt')} value={formatDateTime(request.createdAt)} />
        <PreviewItem label={t('adminBatch.startedAt')} value={formatDateTime(request.startedAt)} />
        <PreviewItem label={t('adminBatch.completedAt')} value={formatDateTime(request.completedAt)} />
        <PreviewItem label={t('adminBatch.manualReason')} value={request.reason ?? t('adminBatch.noValue')} />
      </dl>
      <p className={styles.message}>{manualRequestStatusDescription(request.status, t, request.periodType)}</p>
      {request.launchMessage ? <p className={styles.message}>{request.launchMessage}</p> : null}
      {request.errorMessage ? <p className={styles.error} role="alert">{request.errorMessage}</p> : null}
    </section>
  )
}

function PreviewItem({ label, value }: { label: string; value: string }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>
}

function SymbolSelectionBadge({
  request,
  t,
}: {
  request: AdminBatchManualRequestSummary
  t: Translator
}) {
  return (
    <span className={styles.selectionBadge} data-mode={request.symbolSelectionMode}>
      {request.symbolSelectionMode === 'ALL'
        ? t('adminBatch.manualAllSymbols')
        : t('adminBatch.manualExplicitSymbols')}
    </span>
  )
}
