import { Link, useSearchParams } from 'react-router-dom'
import { AppHeader } from '../../components/AppHeader'
import { BusinessFooter } from '../../components/BusinessFooter'
import { usePaymentRedirectResult } from '../../features/payment/usePaymentRedirectResult'
import type { Locale } from '../../i18n/messages'
import type { AuthUser } from '../../lib/api/auth'
import type { Translator } from '../../types'
import styles from './PaymentRedirectPage.module.css'

type PaymentRedirectPageProps = {
  locale: Locale
  onAuthUserRefresh: () => Promise<void>
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}

export function PaymentRedirectPage({
  locale,
  onAuthUserRefresh,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onWorkspaceClick,
  t,
  user,
}: PaymentRedirectPageProps) {
  const [searchParams] = useSearchParams()
  const { message, status } = usePaymentRedirectResult({
    onAuthUserRefresh,
    searchParams,
    t,
  })

  const title = status === 'pending'
    ? t('payment.redirect.checkingTitle')
    : status === 'success'
      ? t('payment.redirect.completedTitle')
      : t('payment.redirect.attentionTitle')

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

        <section className={styles.resultPanel}>
          <p className="eyebrow">{t('payment.redirect.eyebrow')}</p>
          <h1>{title}</h1>
          <p>{message}</p>
          <div className={styles.actions}>
            <Link to="/account">{t('payment.redirect.accountLink')}</Link>
            <Link to="/pricing">{t('payment.redirect.pricingLink')}</Link>
          </div>
        </section>

        <BusinessFooter t={t} />
      </div>
    </section>
  )
}
