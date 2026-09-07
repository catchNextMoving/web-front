import { useCallback, useState, type ReactNode } from 'react'
import { AppHeader } from '../../components/AppHeader'
import { BusinessFooter } from '../../components/BusinessFooter'
import { AdminBatchCurrentSymbols } from '../../features/admin/batch/components/AdminBatchCurrentSymbols'
import { AdminBatchDashboardNavigation } from '../../features/admin/batch/components/AdminBatchDashboardNavigation'
import { AdminBatchExecutionView } from '../../features/admin/batch/components/AdminBatchExecutionView'
import { AdminBatchJobExecutionView } from '../../features/admin/batch/components/AdminBatchJobExecutionView'
import { AdminBatchManualExecution } from '../../features/admin/batch/components/AdminBatchManualExecution'
import {
  ActiveBatchExecutionCard,
  InactiveBatchExecutionBadge,
} from '../../features/admin/batch/components/AdminBatchExecutions'
import { AdminBatchStatusGuideModal } from '../../features/admin/batch/components/AdminBatchStatusGuideModal'
import { AdminBatchTargetDayView } from '../../features/admin/batch/components/AdminBatchTargetDayView'
import { RemoteState } from '../../features/admin/batch/components/AdminBatchUi'
import { formatDurationMs } from '../../features/admin/batch/adminBatchPresentation'
import { getTodayInSeoul, getYesterdayInSeoul } from '../../features/admin/batch/adminBatchState'
import type { AdminBatchViewFormatters } from '../../features/admin/batch/adminBatchViewTypes'
import { useAdminBatchDashboard } from '../../features/admin/batch/useAdminBatchDashboard'
import type { Locale } from '../../i18n/messages'
import type { AuthUser } from '../../lib/api/auth'
import type { Translator } from '../../types'
import styles from '../../features/admin/batch/AdminBatchDashboard.module.css'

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
  const { daily, historical, jobs, lifecycle, manual, targetDay } = dashboard.controllers
  const [isStatusGuideOpen, setIsStatusGuideOpen] = useState(false)
  const closeStatusGuide = useCallback(() => setIsStatusGuideOpen(false), [])
  const { locale, t } = props
  const numberFormatter = new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US')
  const dateTimeFormatter = new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const detailDateFormatter = new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    day: 'numeric',
    month: 'numeric',
    timeZone: 'Asia/Seoul',
    year: 'numeric',
  })
  const detailTimeFormatter = new Intl.DateTimeFormat('en-CA', {
    hour: '2-digit',
    hourCycle: 'h23',
    minute: '2-digit',
    timeZone: 'Asia/Seoul',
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
  const formatDetailDateTime = (value: string | null | undefined) => {
    if (!value) {
      return [t('adminBatch.noValue'), null] as const
    }
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) {
      return [value, null] as const
    }
    const timeParts = detailTimeFormatter.formatToParts(date)
    const hour = Number(timeParts.find((part) => part.type === 'hour')?.value)
    const minute = timeParts.find((part) => part.type === 'minute')?.value ?? '00'
    const period = t(hour < 12 ? 'adminBatch.meridiem.am' : 'adminBatch.meridiem.pm')
    const time = locale === 'ko'
      ? `${period} ${(hour % 12) || 12}:${minute}`
      : `${(hour % 12) || 12}:${minute} ${period}`
    return [detailDateFormatter.format(date), time] as const
  }
  const formatters: AdminBatchViewFormatters = {
    formatDateTime,
    formatDetailDateTime,
    formatDuration: (value) => formatDurationMs(value, locale, t('adminBatch.noValue')),
    formatLifecycleDateTime,
    formatNumber: (value) => value === null || value === undefined
      ? t('adminBatch.noValue')
      : numberFormatter.format(value),
  }
  const activeExecution = daily.currentExecution.data?.execution ?? null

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
              type="button"
            >
              {t('adminBatch.statusGuideTitle')}
            </button>
          </div>
          <p>{t('adminBatch.subtitle')}</p>
        </div>
        <div className={styles.refreshArea}>
          <button
            aria-busy={dashboard.isLoading}
            className={styles.primaryButton}
            onClick={dashboard.refresh}
            type="button"
          >
            <span aria-hidden="true">↻</span>
            {t('adminBatch.refresh')}
          </button>
          <small aria-live="polite">
            {t('adminBatch.lastUpdated')}: {dashboard.lastUpdatedAt
              ? dateTimeFormatter.format(dashboard.lastUpdatedAt)
              : t('adminBatch.noValue')}
          </small>
        </div>
      </section>

      <AdminBatchDashboardNavigation
        dashboard={dashboard}
        t={t}
        todayInSeoul={getTodayInSeoul()}
        yesterdayInSeoul={getYesterdayInSeoul()}
      />

      {dashboard.viewMode !== 'jobs' && activeExecution ? (
        <ActiveBatchExecutionCard
          execution={activeExecution}
          formatDateTime={formatDateTime}
          formatNumber={formatters.formatNumber}
          onOpenManualRequest={dashboard.openManualRequest}
          t={t}
        />
      ) : dashboard.viewMode !== 'jobs' && daily.currentExecution.data
        ? <InactiveBatchExecutionBadge t={t} />
        : null}
      {dashboard.viewMode !== 'jobs' && daily.currentExecution.error ? (
        <section className={styles.panel}>
          <RemoteState
            onRetry={daily.retryCurrentExecution}
            state={daily.currentExecution}
            t={t}
          >
            {null}
          </RemoteState>
        </section>
      ) : null}

      {dashboard.viewMode === 'jobs' ? (
        <AdminBatchJobExecutionView
          formatters={formatters}
          historical={historical}
          jobs={jobs}
          onOpenTargetDay={(value) => {
            targetDay.setTargetDay(value)
            dashboard.setViewMode('targetDays')
          }}
          t={t}
        />
      ) : dashboard.viewMode === 'executions' ? (
        <AdminBatchExecutionView
          daily={daily}
          formatters={formatters}
          onOpenManualRequest={dashboard.openManualRequest}
          onOpenTargetDay={(value) => {
            targetDay.setTargetDay(value)
            dashboard.setViewMode('targetDays')
          }}
          t={t}
        />
      ) : dashboard.viewMode === 'targetDays' ? (
        <AdminBatchTargetDayView controller={targetDay} formatters={formatters} t={t} />
      ) : <AdminBatchManualExecution controller={manual} formatters={formatters} t={t} />}

      <AdminBatchCurrentSymbols controller={lifecycle} formatters={formatters} t={t} />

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
        <BusinessFooter t={props.t} />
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
