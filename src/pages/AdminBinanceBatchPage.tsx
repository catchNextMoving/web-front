import { useCallback, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AppHeader } from '../components/AppHeader'
import { BusinessFooter } from '../components/BusinessFooter'
import {
  LifecycleSummary,
  LifecycleTable,
} from '../features/adminBatch/components/AdminBatchLifecycle'
import {
  RunSummary,
  SymbolRunDetail,
  SymbolRunTable,
} from '../features/adminBatch/components/AdminBatchRunComponents'
import { AdminBatchStatusGuideModal } from '../features/adminBatch/components/AdminBatchStatusGuideModal'
import {
  Pagination,
  PanelHeader,
  RemoteState,
  StatusBadge,
} from '../features/adminBatch/components/AdminBatchUi'
import { runStatuses } from '../features/adminBatch/adminBatchPresentation'
import {
  useAdminBatchDashboard,
} from '../features/adminBatch/useAdminBatchDashboard'
import type { Locale } from '../i18n/messages'
import {
  type AdminBatchRunStatus,
  type AdminSymbolAssetClass,
  type AdminSymbolExchange,
} from '../lib/api/adminBatch'
import type { AuthUser } from '../lib/api/auth'
import type { Translator } from '../types'
import styles from './AdminBinanceBatchPage.module.css'

type AdminPageChromeProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}

type AdminBinanceBatchPageProps = AdminPageChromeProps & { user: AuthUser }

export function AdminBinanceBatchPage(props: AdminBinanceBatchPageProps) {
  const dashboard = useAdminBatchDashboard()
  const [isStatusGuideOpen, setIsStatusGuideOpen] = useState(false)
  const statusGuideButtonRef = useRef<HTMLButtonElement>(null)
  const closeStatusGuide = useCallback(() => setIsStatusGuideOpen(false), [])
  const { locale, t } = props
  const numberFormatter = new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US')
  const dateTimeFormatter = new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const lifecycleDateTimeFormatter = new Intl.DateTimeFormat(
    locale === 'ko' ? 'ko-KR' : 'en-US',
    {
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
      minute: '2-digit',
      month: '2-digit',
      year: '2-digit',
    },
  )
  const formatNumber = (value: number | null | undefined) =>
    value === null || value === undefined ? t('adminBatch.noValue') : numberFormatter.format(value)
  const formatDateTime = (value: string | null | undefined) => {
    if (!value) {
      return t('adminBatch.noValue')
    }

    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? value : dateTimeFormatter.format(date)
  }
  const formatLifecycleDateTime = (value: string | null | undefined) => {
    if (!value) {
      return t('adminBatch.noValue')
    }

    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? value : lifecycleDateTimeFormatter.format(date)
  }

  if (dashboard.forbiddenError) {
    return (
      <AdminPageFrame {...props}>
        <AccessCard
          description={t('adminBatch.serverForbiddenDescription')}
          title={t('adminBatch.forbiddenTitle')}
        />
      </AdminPageFrame>
    )
  }

  return (
    <AdminPageFrame {...props}>
      <section className={styles.hero}>
        <div>
          <p className="eyebrow">{t('adminBatch.badge')}</p>
          <div className={styles.heroTitleRow}>
            <h1>{t('adminBatch.title')}</h1>
            <button
              className={styles.statusGuideButton}
              onClick={() => setIsStatusGuideOpen(true)}
              ref={statusGuideButtonRef}
              type="button"
            >
              {t('adminBatch.statusGuideTitle')}
            </button>
          </div>
          <p>{t('adminBatch.subtitle')}</p>
        </div>
        <div className={styles.refreshArea}>
          <button
            className={styles.primaryButton}
            disabled={dashboard.isLoading}
            onClick={dashboard.refresh}
            type="button"
          >
            <span aria-hidden="true">↻</span>
            {dashboard.isLoading ? t('adminBatch.refreshing') : t('adminBatch.refresh')}
          </button>
          <small aria-live="polite">
            {t('adminBatch.lastUpdated')}: {dashboard.lastUpdatedAt
              ? dateTimeFormatter.format(dashboard.lastUpdatedAt)
              : t('adminBatch.noValue')}
          </small>
        </div>
      </section>

      <section className={styles.dateContext}>
        <label>
          <div className={styles.dateLabelRow}>
            <span>{t('adminBatch.utcTargetDay')}</span>
            <p>- {t('adminBatch.utcTargetDayInlineDescription')}</p>
          </div>
          <div className={styles.dateInputBlock}>
            <input
              aria-label={t('adminBatch.utcTargetDay')}
              onChange={(event) => dashboard.setTargetDay(event.target.value)}
              type="date"
              value={dashboard.targetDay}
            />
            <small>
              {dashboard.targetDay
                ? `${t('adminBatch.selectedTargetDay')}: ${dashboard.targetDay} UTC`
                : t('adminBatch.allTargetDays')}
            </small>
          </div>
        </label>
        <label>
          <div className={styles.dateLabelRow}>
            <span>{t('adminBatch.kstObservedOn')}</span>
            <p>- {t('adminBatch.kstObservedOnInlineDescription')}</p>
          </div>
          <div className={styles.dateInputBlock}>
            <input
              aria-label={t('adminBatch.kstObservedOn')}
              onChange={(event) => dashboard.setObservedOn(event.target.value)}
              type="date"
              value={dashboard.observedOn}
            />
            <small>Asia/Seoul</small>
          </div>
        </label>
      </section>

      <section className={styles.runWorkspace}>
        <section className={styles.panel}>
          <PanelHeader
            description={dashboard.targetDay
              ? `${t('adminBatch.targetDayResultDescription')} ${dashboard.targetDay} UTC`
              : t('adminBatch.runListDescription')}
            title={t('adminBatch.runList')}
          />
          <label className={styles.field}>
            <span>{t('adminBatch.runStatus')}</span>
            <select
              onChange={(event) => dashboard.setRunStatus(event.target.value as AdminBatchRunStatus | '')}
              value={dashboard.runStatus}
            >
              <option value="">{t('adminBatch.allStatuses')}</option>
              {runStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>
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
                  <small>{t('adminBatch.updatedAt')}: {formatDateTime(run.updatedAt)}</small>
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
          <PanelHeader title={t('adminBatch.selectedRun')} />
          <RemoteState onRetry={dashboard.retryRunDetail} state={dashboard.runDetail} t={t}>
            {dashboard.runDetail.data ? (
              <RunSummary
                detail={dashboard.runDetail.data}
                formatNumber={formatNumber}
                t={t}
              />
            ) : null}
          </RemoteState>
        </section>
      </section>

      <section className={styles.panel}>
        <PanelHeader
          description={t('adminBatch.symbolRunsDescription')}
          title={t('adminBatch.symbolRuns')}
        />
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
              onChange={(event) => dashboard.setSymbolStatus(event.target.value as AdminBatchRunStatus | '')}
              value={dashboard.symbolStatus}
            >
              <option value="">{t('adminBatch.allStatuses')}</option>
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
              formatDateTime={formatDateTime}
              formatNumber={formatNumber}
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

      <section className={styles.detailPanel} aria-live="polite">
        <div className={styles.detailHeading}>
          <div>
            <h2>{t('adminBatch.symbolDetail')}</h2>
            {!dashboard.selectedSymbolRunId ? <p>{t('adminBatch.detailHint')}</p> : null}
          </div>
          {dashboard.selectedSymbolRunId ? (
            <button className={styles.iconButton} onClick={dashboard.closeSymbolDetail} type="button">
              <span aria-hidden="true">×</span>
              <span className={styles.visuallyHidden}>{t('adminBatch.closeDetail')}</span>
            </button>
          ) : null}
        </div>
        {dashboard.selectedSymbolRunId ? (
          <RemoteState onRetry={dashboard.retrySymbolRunDetail} state={dashboard.symbolRunDetail} t={t}>
            {dashboard.symbolRunDetail.data ? (
              <SymbolRunDetail
                detail={dashboard.symbolRunDetail.data}
                formatDateTime={formatDateTime}
                formatNumber={formatNumber}
                t={t}
              />
            ) : null}
          </RemoteState>
        ) : null}
      </section>

      <section className={`${styles.panel} ${styles.lifecyclePanel}`}>
        <div className={styles.lifecycleHeader}>
          <PanelHeader
            description={t('adminBatch.lifecycleDescription')}
            title={t('adminBatch.lifecycle')}
          />
          <div className={styles.lifecycleExplanation}>
            <strong>{t('adminBatch.lifecycleMeaningTitle')}</strong>
            <p>{t('adminBatch.lifecycleMeaningDescription')}</p>
            <span>{t('adminBatch.lifecycleScope')}</span>
            <small>{t('adminBatch.lifecycleCandidateNotice')}</small>
          </div>
        </div>
        <div className={styles.lifecycleToolbar}>
          <div className={styles.lifecycleFilters}>
            <label>
              <span>{t('adminBatch.assetClass')}</span>
              <select
                onChange={(event) => dashboard.setLifecycleAssetClass(
                  event.target.value as AdminSymbolAssetClass,
                )}
                value={dashboard.lifecycleAssetClass}
              >
                <option value="crypto">{t('adminBatch.assetClassCrypto')}</option>
              </select>
            </label>
            <label>
              <span>{t('adminBatch.exchange')}</span>
              <select
                onChange={(event) => dashboard.setLifecycleExchange(
                  event.target.value as AdminSymbolExchange,
                )}
                value={dashboard.lifecycleExchange}
              >
                <option value="BINANCE">Binance</option>
              </select>
            </label>
          </div>
          <RemoteState onRetry={dashboard.retryLifecycleSummary} state={dashboard.lifecycleSummary} t={t}>
            <LifecycleSummary
              category={dashboard.lifecycleCategory}
              formatNumber={formatNumber}
              onCategoryChange={dashboard.setLifecycleCategory}
              state={dashboard.lifecycleSummary}
              t={t}
            />
          </RemoteState>
        </div>
        <RemoteState
          empty={dashboard.lifecycle.data?.items.length === 0}
          emptyDescription={t('adminBatch.emptyLifecycleDescription')}
          emptyTitle={t('adminBatch.emptyLifecycleTitle')}
          onRetry={dashboard.retryLifecycle}
          state={dashboard.lifecycle}
          t={t}
        >
          {dashboard.lifecycle.data ? (
            <LifecycleTable
              data={dashboard.lifecycle.data}
              formatDateTime={formatLifecycleDateTime}
              formatNumber={formatNumber}
              t={t}
            />
          ) : null}
          {dashboard.lifecycle.data ? (
            <Pagination
              onPageChange={dashboard.setLifecyclePage}
              pagination={dashboard.lifecycle.data.pagination}
              t={t}
            />
          ) : null}
        </RemoteState>
      </section>
      {isStatusGuideOpen ? (
        <AdminBatchStatusGuideModal onClose={closeStatusGuide} t={t} />
      ) : null}
    </AdminPageFrame>
  )
}

export function AdminBatchAccessPage({
  mode,
  ...props
}: AdminPageChromeProps & { mode: 'forbidden' | 'login' }) {
  return (
    <AdminPageFrame {...props}>
      <AccessCard
        action={mode === 'login' ? (
          <button className={styles.primaryButton} onClick={props.onGoogleLogin} type="button">
            {props.t('auth.google')}
          </button>
        ) : null}
        description={props.t(
          mode === 'login' ? 'adminBatch.loginDescription' : 'adminBatch.forbiddenDescription',
        )}
        title={props.t(mode === 'login' ? 'adminBatch.loginTitle' : 'adminBatch.forbiddenTitle')}
      />
    </AdminPageFrame>
  )
}

function AdminPageFrame({ children, ...props }: AdminPageChromeProps & { children: ReactNode }) {
  return (
    <section className={styles.page}>
      <div className={styles.shell}>
        <AppHeader {...props} />
        {children}
        <BusinessFooter />
      </div>
    </section>
  )
}

function AccessCard({ action, description, title }: { action?: ReactNode; description: string; title: string }) {
  return (
    <section className={styles.accessCard}>
      <span aria-hidden="true">🔒</span>
      <h1>{title}</h1>
      <p>{description}</p>
      {action}
    </section>
  )
}
