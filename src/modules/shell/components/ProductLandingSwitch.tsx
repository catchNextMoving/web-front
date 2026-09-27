import { Link } from 'react-router-dom'
import type { Translator } from '../../../shared/types'
import styles from './ProductLandingSwitch.module.css'

type ProductLanding = 'chartSearch' | 'tradingJournal'

export function ProductLandingSwitch({ active, t }: { active: ProductLanding; t: Translator }) {
  return (
    <nav aria-label={t('landing.switch.label')} className={styles.switch}>
      <span className={styles.label}>{t('landing.switch.label')}</span>
      <div className={styles.links}>
        <Link aria-current={active === 'chartSearch' ? 'page' : undefined}
          className={active === 'chartSearch' ? styles.active : undefined} to="/">
          {t('nav.analysis')}
        </Link>
        <Link aria-current={active === 'tradingJournal' ? 'page' : undefined}
          className={active === 'tradingJournal' ? styles.active : undefined} to="/trading-journal/intro">
          {t('nav.tradingJournal')}
        </Link>
      </div>
    </nav>
  )
}
