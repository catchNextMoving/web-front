import { Link, NavLink as RouterNavLink, useLocation } from 'react-router-dom'
import type { MouseEvent } from 'react'
import type { Locale } from '../../../shared/i18n/schema'
import type { AuthUser } from '../../auth/api'
import type { Translator } from '../../../shared/types'
import { grafanaUrl as configuredGrafanaUrl } from '../../../shared/config/monitoring'
import { isBetaMode } from '../../../shared/config/productMode'
import styles from './AppHeader.module.css'
import { AppHeaderMobileMenu } from './AppHeaderMobileMenu'

type AppHeaderProps = {
  grafanaUrl?: string | null
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  showLocaleSwitcher?: boolean
  t: Translator
  user: AuthUser | null
}

export function AppHeader({
  grafanaUrl = configuredGrafanaUrl,
  locale,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onWorkspaceClick,
  showLocaleSwitcher = true,
  t,
  user,
}: AppHeaderProps) {
  const location = useLocation()
  const isCommunityActive = location.pathname === '/community'
    || location.pathname.startsWith('/community/')
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN'

  function handleWorkspaceClick(event: MouseEvent<HTMLAnchorElement>) {
    if (user) {
      return
    }

    event.preventDefault()
    onWorkspaceClick()
  }

  return (
    <header className={styles.topbar} aria-label="Application header">
      <Link className={styles.brand} to="/">
        <img
          src="/catchnexttrading_logo.png"
          alt={t('app.brand')}
        />
        <span className={styles.brandCopy}>
          <span className="eyebrow">{t('app.badge')}</span>
          <span className={styles.brandTitle}>
            <strong>{t('app.brand')}</strong>
            {isBetaMode ? <small>{t('app.beta')}</small> : null}
          </span>
        </span>
      </Link>
      <AppHeaderMobileMenu t={t}>
        <HeaderActions grafanaUrl={grafanaUrl} locale={locale} mobile onGoogleLogin={onGoogleLogin}
          onLocaleChange={onLocaleChange} onLogout={onLogout} showLocaleSwitcher={showLocaleSwitcher} t={t} user={user} />
      </AppHeaderMobileMenu>
      <nav className={styles.nav} aria-label="Primary navigation">
        {isAdmin ? <RouterNavLink to="/pricing">{t('nav.pricing')}</RouterNavLink> : null}
        <RouterNavLink to="/charts">{t('nav.marketChart')}</RouterNavLink>
        <RouterNavLink
          aria-current={isCommunityActive ? 'page' : undefined}
          className={isCommunityActive ? styles.activeNavLink : undefined}
          to="/community/free"
        >
          {t('nav.community')}
        </RouterNavLink>
        <span aria-hidden="true" className={styles.navDivider}>|</span>
        <RouterNavLink onClick={handleWorkspaceClick} to="/workspace">{t('nav.analysis')}</RouterNavLink>
        <RouterNavLink end to="/trading-journal">{t('nav.tradingJournal')}</RouterNavLink>
      </nav>
      <div className={styles.desktopActions}>
        <HeaderActions grafanaUrl={grafanaUrl} locale={locale} onGoogleLogin={onGoogleLogin}
          onLocaleChange={onLocaleChange} onLogout={onLogout} showLocaleSwitcher={showLocaleSwitcher} t={t} user={user} />
      </div>
    </header>
  )
}

function HeaderActions({ grafanaUrl, locale, mobile = false, onGoogleLogin, onLocaleChange, onLogout, showLocaleSwitcher, t, user }: {
  grafanaUrl: string | null
  locale: Locale
  mobile?: boolean
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  showLocaleSwitcher: boolean
  t: Translator
  user: AuthUser | null
}) {
  return (
    <div className={styles.actions}>
      <AuthControls
        grafanaUrl={grafanaUrl}
        mobile={mobile}
        onGoogleLogin={onGoogleLogin}
        onLogout={onLogout}
        t={t}
        user={user}
      />
      {showLocaleSwitcher ? <div className={styles.localeSwitcher} aria-label="Language">
        <button
          className={locale === 'ko' ? styles.active : ''}
          type="button"
          onClick={() => onLocaleChange('ko')}
        >
          {t('app.localeKo')}
        </button>
        <button
          className={locale === 'en' ? styles.active : ''}
          type="button"
          onClick={() => onLocaleChange('en')}
        >
          {t('app.localeEn')}
        </button>
      </div> : null}
    </div>
  )
}

function AuthControls({
  grafanaUrl,
  mobile = false,
  onGoogleLogin,
  onLogout,
  t,
  user,
}: {
  grafanaUrl: string | null
  mobile?: boolean
  onGoogleLogin: () => void
  onLogout: () => void
  t: Translator
  user: AuthUser | null
}) {
  if (user) {
    const accountLinks = (
      <div className={styles.authMenuPanel}>
        <Link to="/account">
          {t('nav.account')}
        </Link>
        {user.role?.toUpperCase() === 'ADMIN' ? (
          <>
            <Link to="/admin">
              {t('admin.nav')}
            </Link>
            {grafanaUrl ? (
              <a href={grafanaUrl} rel="noreferrer" target="_blank">
                {t('admin.grafanaNav')}
              </a>
            ) : null}
          </>
        ) : null}
        <button onClick={onLogout} type="button">
          {t('auth.logout')}
        </button>
      </div>
    )

    if (mobile) return (
      <div className={styles.authMenu}>
        <div className={styles.mobileIdentity}>
          <span>{t('auth.signedInAs')}</span>
          <strong>{user.nickname ?? user.name}</strong>
        </div>
        {accountLinks}
      </div>
    )

    return (
      <details className={styles.authMenu}>
        <summary className={styles.authMenuTrigger}>
          <span>{t('auth.signedInAs')}</span>
          <strong>{user.nickname ?? user.name}</strong>
        </summary>
        {accountLinks}
      </details>
    )
  }

  return (
    <div className={styles.authBox}>
      <button className={styles.googleButton} onClick={onGoogleLogin} type="button">
        <span aria-hidden="true">G</span>
        {t('auth.google')}
      </button>
    </div>
  )
}
