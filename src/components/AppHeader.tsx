import type { Locale } from '../i18n/messages'
import type { AuthUser } from '../lib/api/auth'
import type { Page, Translator } from '../types'
import styles from './AppHeader.module.css'

type AppHeaderProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onNavigate: (page: Page) => void
  t: Translator
  user: AuthUser | null
}

export function AppHeader({
  locale,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onNavigate,
  t,
  user,
}: AppHeaderProps) {
  return (
    <header className={styles.topbar} aria-label="Application header">
      <button className={styles.brand} onClick={() => onNavigate('home')} type="button">
        <img
          src="/catchnexttrading_logo.png"
          alt={t('app.brand')}
        />
        <span>
          <span className="eyebrow">{t('app.badge')}</span>
          <strong>{t('app.brand')}</strong>
        </span>
      </button>
      <nav className={styles.nav} aria-label="Primary navigation">
        <NavLink label={t('nav.product')} onNavigate={() => onNavigate('home')} path="/" />
        <NavLink label={t('nav.research')} onNavigate={() => onNavigate('home')} path="/" />
        <NavLink label={t('nav.marketChart')} onNavigate={() => onNavigate('marketChart')} path="/charts" />
        <NavLink label={t('nav.analysis')} onNavigate={() => onNavigate('workspace')} path="/workspace" />
      </nav>
      <div className={styles.actions}>
        <AuthControls
          onGoogleLogin={onGoogleLogin}
          onLogout={onLogout}
          onNavigate={onNavigate}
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

function NavLink({
  label,
  onNavigate,
  path,
}: {
  label: string
  onNavigate: () => void
  path: string
}) {
  return (
    <a
      href={path}
      onClick={(event) => {
        event.preventDefault()
        onNavigate()
      }}
    >
      {label}
    </a>
  )
}

function AuthControls({
  onGoogleLogin,
  onLogout,
  onNavigate,
  t,
  user,
}: {
  onGoogleLogin: () => void
  onLogout: () => void
  onNavigate: (page: Page) => void
  t: Translator
  user: AuthUser | null
}) {
  if (user) {
    return (
      <details className={styles.authMenu}>
        <summary className={styles.authMenuTrigger}>
          <span>{t('auth.signedInAs')}</span>
          <strong>{user.name}</strong>
        </summary>
        <div className={styles.authMenuPanel}>
          <button onClick={() => onNavigate('account')} type="button">
            {t('nav.account')}
          </button>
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
