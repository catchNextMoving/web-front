import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { AppHeader } from '../../components/AppHeader'
import { BusinessFooter } from '../../components/BusinessFooter'
import type { Locale } from '../../i18n/messages'
import type { AuthUser } from '../../lib/api/auth'
import type { Translator } from '../../types'
import styles from './Community.module.css'

export type CommunityChromeProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}

type CommunityLayoutProps = CommunityChromeProps & {
  children: ReactNode
  hideCategoryTabs?: boolean
}

const categoryLinks = [
  { key: 'notices', label: 'community.category.notices' },
  { key: 'suggestions', label: 'community.category.suggestions' },
  { key: 'free', label: 'community.category.free' },
] as const

export function CommunityLayout({
  children,
  hideCategoryTabs = false,
  locale,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onWorkspaceClick,
  t,
  user,
}: CommunityLayoutProps) {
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

        <section className={styles.hero}>
          <p className="eyebrow">{t('community.eyebrow')}</p>
          <h1>{t('community.title')}</h1>
          <p>{t('community.description')}</p>
        </section>

        {!hideCategoryTabs ? (
          <nav className={styles.categoryTabs} aria-label={t('community.title')}>
            {categoryLinks.map((category) => (
              <NavLink key={category.key} to={`/community/${category.key}`}>
                {t(category.label)}
              </NavLink>
            ))}
          </nav>
        ) : null}

        <section className={styles.content}>{children}</section>
        <BusinessFooter t={t} />
      </div>
    </section>
  )
}
