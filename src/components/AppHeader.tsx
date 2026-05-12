import type { Locale } from '../i18n/messages'
import type { AuthUser } from '../lib/api/auth'
import type { Page, Translator } from '../types'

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
    <header className="topbar" aria-label="Application header">
      <button className="brand-lockup brand-button" onClick={() => onNavigate('home')} type="button">
        <img
          className="brand-logo"
          src="/catchnextmoving_logo.png"
          alt={t('app.brand')}
        />
        <span>
          <span className="eyebrow">{t('app.badge')}</span>
          <strong>{t('app.brand')}</strong>
        </span>
      </button>
      <nav className="main-nav" aria-label="Primary navigation">
        <NavLink label={t('nav.product')} onNavigate={() => onNavigate('home')} path="/" />
        <NavLink label={t('nav.markets')} onNavigate={() => onNavigate('home')} path="/" />
        <NavLink label={t('nav.research')} onNavigate={() => onNavigate('home')} path="/" />
        <NavLink label={t('nav.dashboard')} onNavigate={() => onNavigate('workspace')} path="/workspace" />
      </nav>
      <div className="topbar-actions">
        <AuthControls
          onGoogleLogin={onGoogleLogin}
          onLogout={onLogout}
          t={t}
          user={user}
        />
        <div className="locale-switcher" aria-label="Language">
          <button
            className={locale === 'ko' ? 'is-active' : ''}
            type="button"
            onClick={() => onLocaleChange('ko')}
          >
            {t('app.localeKo')}
          </button>
          <button
            className={locale === 'en' ? 'is-active' : ''}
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
  t,
  user,
}: {
  onGoogleLogin: () => void
  onLogout: () => void
  t: Translator
  user: AuthUser | null
}) {
  if (user) {
    return (
      <div className="auth-box signed-in">
        <span>
          {t('auth.signedInAs')} <strong>{user.name}</strong>
        </span>
        <button className="ghost-button" onClick={onLogout} type="button">
          {t('auth.logout')}
        </button>
      </div>
    )
  }

  return (
    <div className="auth-box">
      <button className="google-button" onClick={onGoogleLogin} type="button">
        <span aria-hidden="true">G</span>
        {t('auth.google')}
      </button>
    </div>
  )
}
