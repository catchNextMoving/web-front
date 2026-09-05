import { Link, NavLink as RouterNavLink, useLocation } from 'react-router-dom'
import type { MouseEvent } from 'react'
import type { Locale } from '../i18n/messages'
import type { AuthUser } from '../lib/api/auth'
import type { Translator } from '../types'
import { grafanaUrl as configuredGrafanaUrl } from '../config/monitoring'
import { isBetaMode } from '../config/productMode'
import styles from './AppHeader.module.css'

type AppHeaderProps = {
  grafanaUrl?: string | null
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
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
      <nav className={styles.nav} aria-label="Primary navigation">
        {isAdmin ? <RouterNavLink to="/pricing">{t('nav.pricing')}</RouterNavLink> : null}
        <RouterNavLink to="/charts">{t('nav.marketChart')}</RouterNavLink>
        <RouterNavLink onClick={handleWorkspaceClick} to="/workspace">{t('nav.analysis')}</RouterNavLink>
        <RouterNavLink
          aria-current={isCommunityActive ? 'page' : undefined}
          className={isCommunityActive ? styles.activeNavLink : undefined}
          to="/community/free"
        >
          {t('nav.community')}
        </RouterNavLink>
      </nav>
      <div className={styles.actions}>
        <AuthControls
          grafanaUrl={grafanaUrl}
          onGoogleLogin={onGoogleLogin}
          onLogout={onLogout}
          t={t}
          user={user}
        />
        <div className={styles.localeSwitcher} aria-label="Language">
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
        </div>
      </div>
    </header>
  )
}

function AuthControls({
  grafanaUrl,
  onGoogleLogin,
  onLogout,
  t,
  user,
}: {
  grafanaUrl: string | null
  onGoogleLogin: () => void
  onLogout: () => void
  t: Translator
  user: AuthUser | null
}) {
  if (user) {
    return (
      <details className={styles.authMenu}>
        <summary className={styles.authMenuTrigger}>
          <span>{t('auth.signedInAs')}</span>
          <strong>{user.nickname ?? user.name}</strong>
        </summary>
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
