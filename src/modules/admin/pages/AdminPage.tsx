import { Link } from 'react-router-dom'
import { AppHeader } from '../../shell/ui'
import { BusinessFooter } from '../../shell/ui'
import type { Locale } from '../../../shared/i18n/schema'
import type { AuthUser } from '../../auth/api'
import type { Translator } from '../../../shared/types'
import styles from './AdminPage.module.css'

type AdminPageProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser
}

export function AdminPage(props: AdminPageProps) {
  const { t } = props

  return (
    <section className={styles.page}>
      <div className={styles.shell}>
        <AppHeader {...props} showLocaleSwitcher={false} />
        <section className={styles.hero}>
          <p className="eyebrow">{t('admin.badge')}</p>
          <h1>{t('admin.title')}</h1>
          <p>{t('admin.subtitle')}</p>
        </section>
        <section className={styles.tools} aria-labelledby="admin-tools-title">
          <h2 id="admin-tools-title">{t('admin.sectionsTitle')}</h2>
          <div className={styles.toolGrid}>
            <article className={styles.toolCard}>
              <div className={styles.toolIcon} aria-hidden="true">B</div>
              <div>
                <h3>{t('admin.batchTitle')}</h3>
                <p>{t('admin.batchDescription')}</p>
              </div>
              <Link to="/admin/batch/binance">
                {t('admin.openDashboard')}
                <span aria-hidden="true">→</span>
              </Link>
            </article>
            <article className={styles.toolCard}>
              <div className={styles.toolIcon} aria-hidden="true">U</div>
              <div>
                <h3>{t('admin.usersTitle')}</h3>
                <p>{t('admin.usersDescription')}</p>
              </div>
              <Link to="/admin/users">
                {t('admin.openUsers')}
                <span aria-hidden="true">→</span>
              </Link>
            </article>
          </div>
        </section>
        <BusinessFooter t={props.t} />
      </div>
    </section>
  )
}
