import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { useAccountPayment } from '../features/payment/useAccountPayment'
import type { Locale } from '../i18n/messages'
import type { AuthUser } from '../lib/api/auth'
import {
  type PaymentHistoryItem,
  type SubscriptionPlanCode,
  type SubscriptionStatus,
} from '../lib/api/payment'
import type { Translator } from '../types'
import styles from './AccountPage.module.css'

type AccountPageProps = {
  locale: Locale
  onAuthUserRefresh: () => Promise<void>
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onStartPhoneVerification: () => void
  onWorkspaceClick: () => void
  showToast: (message: string, tone?: 'error' | 'info' | 'success') => void
  t: Translator
  user: AuthUser | null
}

export function AccountPage({
  locale,
  onAuthUserRefresh,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onStartPhoneVerification,
  onWorkspaceClick,
  showToast,
  t,
  user,
}: AccountPageProps) {
  return (
    <section className={styles.page}>
      <div className={styles.shell}>
        <AppHeader
          locale={locale}
          onGoogleLogin={onGoogleLogin}
          onLocaleChange={onLocaleChange}
          onLogout={onLogout}
          onWorkspaceClick={onWorkspaceClick}
          t={t}
          user={user}
        />

        {user ? (
          <AccountDashboard
            locale={locale}
            onAuthUserRefresh={onAuthUserRefresh}
            onStartPhoneVerification={onStartPhoneVerification}
            showToast={showToast}
            t={t}
            user={user}
          />
        ) : (
          <section className={styles.emptyState}>
            <h1>{t('account.title')}</h1>
            <p>{t('account.loginRequiredDescription')}</p>
            <button className={styles.googleButton} onClick={onGoogleLogin} type="button">
              <span aria-hidden="true">G</span>
              {t('auth.google')}
            </button>
          </section>
        )}
      </div>
    </section>
  )
}

function AccountDashboard({
  locale,
  onAuthUserRefresh,
  onStartPhoneVerification,
  showToast,
  t,
  user,
}: {
  locale: Locale
  onAuthUserRefresh: () => Promise<void>
  onStartPhoneVerification: () => void
  showToast: (message: string, tone?: 'error' | 'info' | 'success') => void
  t: Translator
  user: AuthUser
}) {
  const tokenBalance = user.tokenBalance ?? 0
  const identityVerified = Boolean(user.identityVerified)
  const {
    handleCancelSubscription,
    handleChangePlan,
    handleRefund,
    paymentStateStatus,
    payments,
    processingAction,
    subscription,
    subscriptionStateStatus,
  } = useAccountPayment({
    onAuthUserRefresh,
    showToast,
    t,
  })

  const nextPlanCode = subscription?.planCode === 'plus' ? 'plus_x2' : 'plus'

  return (
    <div className={styles.content}>
      <section className={styles.hero}>
        <div>
          <p className="eyebrow">{t('account.heroEyebrow')}</p>
          <h1>{t('account.title')}</h1>
          <p>{t('account.heroDescription')}</p>
        </div>
        <div className={styles.tokenBalance}>
          <span>{t('account.tokenBalance')}</span>
          <strong>{tokenBalance.toLocaleString('ko-KR')}</strong>
        </div>
      </section>

      <section className={styles.grid}>
        <article className={`${styles.panel} ${styles.verificationPanel}`}>
          <div>
            <p className="eyebrow">{t('account.verificationEyebrow')}</p>
            <h2>{t('account.verificationTitle')}</h2>
            <p>
              {identityVerified
                ? t('account.verificationCompleteDescription')
                : t('account.verificationIncompleteDescription')}
            </p>
          </div>
          <span className={identityVerified ? `${styles.statusPill} ${styles.statusSuccess}` : styles.statusPill}>
            {identityVerified ? t('account.verificationCompleteStatus') : t('account.verificationIncompleteStatus')}
          </span>
          {!identityVerified ? (
            <button className={styles.primaryButton} onClick={onStartPhoneVerification} type="button">
              {t('account.verificationCta')}
            </button>
          ) : null}
        </article>

        <article className={styles.panel}>
          <p className="eyebrow">{t('account.profileEyebrow')}</p>
          <h2>{t('account.profileTitle')}</h2>
          <dl className={styles.dataList}>
            <div>
              <dt>{t('account.name')}</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>{t('account.email')}</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>{t('account.phoneNumber')}</dt>
              <dd>{user.phoneNumber ?? t('account.noData')}</dd>
            </div>
            <div>
              <dt>{t('account.status')}</dt>
              <dd>{user.status ?? t('account.defaultStatus')}</dd>
            </div>
          </dl>
        </article>

        <article className={styles.panel}>
          <p className="eyebrow">{t('account.paymentEyebrow')}</p>
          <h2>{t('account.paymentTitle')}</h2>
          <SubscriptionSummary
            locale={locale}
            onCancel={handleCancelSubscription}
            onChangePlan={handleChangePlan}
            processingAction={processingAction}
            status={subscription}
            statusLoadState={subscriptionStateStatus}
            t={t}
            targetPlanCode={nextPlanCode}
          />
        </article>

        <article className={styles.panel}>
          <p className="eyebrow">{t('account.usageEyebrow')}</p>
          <h2>{t('payment.account.historyTitle')}</h2>
          <PaymentHistory
            locale={locale}
            onRefund={handleRefund}
            payments={payments}
            processingAction={processingAction}
            status={paymentStateStatus}
            t={t}
          />
        </article>
      </section>
    </div>
  )
}

function SubscriptionSummary({
  locale,
  onCancel,
  onChangePlan,
  processingAction,
  status,
  statusLoadState,
  t,
  targetPlanCode,
}: {
  locale: Locale
  onCancel: () => void
  onChangePlan: (planCode: SubscriptionPlanCode) => void
  processingAction: string | null
  status: SubscriptionStatus | null
  statusLoadState: 'idle' | 'loading' | 'success' | 'error'
  t: Translator
  targetPlanCode: SubscriptionPlanCode
}) {
  if (statusLoadState === 'error') {
    return <p className={styles.muted}>{t('payment.account.subscriptionError')}</p>
  }

  if (statusLoadState === 'loading' || statusLoadState === 'idle') {
    return <p className={styles.muted}>{t('payment.account.subscriptionLoading')}</p>
  }

  if (!status) {
    return <p className={styles.muted}>{t('payment.account.noData')}</p>
  }

  if (!status.subscribed) {
    return (
      <div className={styles.paymentStack}>
        <p className={styles.muted}>
          {t('payment.account.noActiveSubscription')}
        </p>
        <Link className={styles.ghostLink} to="/pricing">
          {t('payment.account.choosePlan')}
        </Link>
      </div>
    )
  }

  const changeLabel = targetPlanCode === 'plus_x2'
    ? t('payment.account.upgradePlusX2')
    : t('payment.account.changeToPlus')

  return (
    <div className={styles.paymentStack}>
      <dl className={styles.compactDataList}>
        <div>
          <dt>{t('payment.account.plan')}</dt>
          <dd>{status.planName ?? status.planCode}</dd>
        </div>
        <div>
          <dt>{t('payment.account.periodTokens')}</dt>
          <dd>{status.periodTokenRemaining.toLocaleString('ko-KR')} / {status.periodTokenAmount.toLocaleString('ko-KR')}</dd>
        </div>
        <div>
          <dt>{t('payment.account.nextPayment')}</dt>
          <dd>{formatDateTime(status.nextPaymentScheduledAt, locale)}</dd>
        </div>
        {status.scheduledPlanName ? (
          <div>
            <dt>{t('payment.account.scheduledPlan')}</dt>
            <dd>{status.scheduledPlanName}</dd>
          </div>
        ) : null}
      </dl>
      <div className={styles.inlineActions}>
        <button
          className={styles.ghostButton}
          disabled={Boolean(processingAction)}
          onClick={() => onChangePlan(targetPlanCode)}
          type="button"
        >
          {processingAction === `change-plan-${targetPlanCode}` ? t('payment.common.processing') : changeLabel}
        </button>
        <button
          className={styles.ghostButton}
          disabled={Boolean(processingAction) || Boolean(status.canceledAt)}
          onClick={onCancel}
          type="button"
        >
          {processingAction === 'cancel-subscription'
            ? t('payment.common.processing')
            : status.canceledAt
              ? t('payment.account.canceled')
              : t('payment.account.cancelSubscription')}
        </button>
      </div>
    </div>
  )
}

function PaymentHistory({
  locale,
  onRefund,
  payments,
  processingAction,
  status,
  t,
}: {
  locale: Locale
  onRefund: (payment: PaymentHistoryItem) => void
  payments: PaymentHistoryItem[]
  processingAction: string | null
  status: 'idle' | 'loading' | 'success' | 'error'
  t: Translator
}) {
  if (status === 'loading' || status === 'idle') {
    return <p className={styles.muted}>{t('payment.account.historyLoading')}</p>
  }

  if (status === 'error') {
    return <p className={styles.muted}>{t('payment.account.historyError')}</p>
  }

  if (payments.length === 0) {
    return <p className={styles.muted}>{t('payment.account.historyEmpty')}</p>
  }

  return (
    <ul className={styles.paymentList}>
      {payments.slice(0, 5).map((payment) => {
        const statusLabel = payment.paymentStatus ?? payment.status ?? 'UNKNOWN'
        const canRefund = isRefundableOneTimePayment(payment)
        const refundActionId = `refund-${payment.paymentId}`

        return (
          <li key={payment.paymentId}>
            <div>
              <strong>{payment.orderName ?? payment.productCode ?? payment.paymentId}</strong>
              <span>
                {formatAmount(payment.amount, payment.currency)} · {statusLabel} · {formatDateTime(payment.paidAt ?? payment.createdAt, locale)}
              </span>
            </div>
            {canRefund ? (
              <button
                className={styles.ghostButton}
                disabled={Boolean(processingAction)}
                onClick={() => onRefund(payment)}
                type="button"
              >
                {processingAction === refundActionId ? t('payment.common.processing') : t('payment.account.refund')}
              </button>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

function isRefundableOneTimePayment(payment: PaymentHistoryItem) {
  const status = payment.paymentStatus ?? payment.status

  if (payment.refundable !== undefined) {
    return payment.refundable
  }

  return status === 'PAID' && payment.productCode?.startsWith('token_') && !payment.refundStatus
}

function formatAmount(amount: number | undefined, currency: string | undefined) {
  if (amount === undefined) {
    return '-'
  }

  return `${(currency ?? 'KRW').replace('CURRENCY_', '')} ${amount.toLocaleString('ko-KR')}`
}

function formatDateTime(value: string | null | undefined, locale: Locale) {
  if (!value) {
    return '-'
  }

  try {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'ko-KR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  } catch {
    return value
  }
}
