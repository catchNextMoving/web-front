import { AppHeader } from '../../components/AppHeader'
import type { Locale } from '../../i18n/messages'
import type { AuthUser, UpdateMyProfileInput } from '../../lib/api/auth'
import type { Translator } from '../../types'
import styles from './AccountPage.module.css'
import { AccountCommunityActivity } from '../../features/account/communityActivity/AccountCommunityActivity'
import { AccountProfileForm } from './AccountProfileForm'

type AccountPageProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onProfileUpdate: (input: UpdateMyProfileInput) => Promise<AuthUser>
  onWorkspaceClick: () => void
  showToast: (message: string, tone?: 'error' | 'info' | 'success') => void
  t: Translator
  user: AuthUser | null
}

export function AccountPage({
  locale,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onProfileUpdate,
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
            onProfileUpdate={onProfileUpdate}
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
  onProfileUpdate,
  showToast,
  t,
  user,
}: {
  locale: Locale
  onProfileUpdate: (input: UpdateMyProfileInput) => Promise<AuthUser>
  showToast: (message: string, tone?: 'error' | 'info' | 'success') => void
  t: Translator
  user: AuthUser
}) {
  const tokenBalance = user.tokenBalance ?? 0
  const identityVerified = Boolean(user.identityVerified)
  const localeCode = locale === 'ko' ? 'ko-KR' : 'en-US'

  return (
    <div className={styles.content}>
      <section className={styles.hero}>
        <div>
          <p className="eyebrow">{t('account.heroEyebrow')}</p>
          <h1>{t('account.title')}</h1>
          <p>{t('account.heroDescription')}</p>
        </div>
        <div
          aria-disabled="true"
          className={`${styles.tokenBalance} ${styles.tokenBalanceDisabled}`}
        >
          <small className={styles.tokenDisabledBadge}>{t('account.temporarilyUnavailable')}</small>
          <span>{t('account.tokenBalance')}</span>
          <strong>{tokenBalance.toLocaleString(localeCode)}</strong>
        </div>
      </section>

      <section className={styles.grid}>
        <div className={styles.accountColumn}>
          <article
            aria-disabled="true"
            className={`${styles.panel} ${styles.verificationPanel} ${styles.disabledPanel}`}
            inert
          >
            <span className={styles.disabledBadge}>{t('account.temporarilyUnavailable')}</span>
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
              <button className={styles.primaryButton} disabled type="button">
                {t('account.verificationCta')}
              </button>
            ) : null}
          </article>

          <article aria-disabled="true" className={`${styles.panel} ${styles.disabledPanel}`} inert>
            <span className={styles.disabledBadge}>{t('account.temporarilyUnavailable')}</span>
            <p className="eyebrow">{t('account.paymentEyebrow')}</p>
            <h2>{t('account.paymentTitle')}</h2>
          </article>

          <article aria-disabled="true" className={`${styles.panel} ${styles.disabledPanel}`} inert>
            <span className={styles.disabledBadge}>{t('account.temporarilyUnavailable')}</span>
            <p className="eyebrow">{t('account.usageEyebrow')}</p>
            <h2>{t('payment.account.historyTitle')}</h2>
          </article>
        </div>

        <div className={styles.accountColumn}>
          <article className={styles.panel}>
            <p className="eyebrow">{t('account.profileEyebrow')}</p>
            <h2>{t('account.profileTitle')}</h2>
            <AccountProfileForm
              locale={locale}
              onProfileUpdate={onProfileUpdate}
              showToast={showToast}
              t={t}
              user={user}
            />
          </article>

          <AccountCommunityActivity locale={locale} t={t} />
        </div>
      </section>
    </div>
  )
}
