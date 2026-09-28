import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { AuthUser } from '../../auth/api'
import { AppHeader, BusinessFooter } from '../../shell/ui'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import styles from './TradingJournalSetupGuidePage.module.css'

type Props = {
  locale: Locale; onGoogleLogin: () => void; onLocaleChange: (locale: Locale) => void
  onLogout: () => void; onWorkspaceClick: () => void; t: Translator; user: AuthUser | null
}

const steps = {
  web: [
    { title: 'journal.guide.web.account.title', body: 'journal.guide.web.account.body', image: 'web-account.png' },
    { title: 'journal.guide.web.create.title', body: 'journal.guide.web.create.body', image: 'web-create.png' },
    { title: 'journal.guide.web.type.title', body: 'journal.guide.web.type.body', image: 'web-key-type.png' },
  ],
  app: [
    { title: 'journal.guide.app.more.title', body: 'journal.guide.app.more.body', image: 'app-more.png' },
    { title: 'journal.guide.app.services.title', body: 'journal.guide.app.services.body', image: 'app-services.png' },
    { title: 'journal.guide.app.create.title', body: 'journal.guide.app.create.body', image: 'app-create.jpeg' },
  ],
} as const

export function TradingJournalSetupGuidePage(props: Props) {
  const { t } = props
  const [device, setDevice] = useState<'web' | 'app'>('web')
  return <div className={styles.page}><div className={styles.shell}>
    <AppHeader {...props} />
    <main className={styles.main}>
      <Link className={styles.back} to="/trading-journal">← {t('journal.guide.back')}</Link>
      <header className={styles.hero}><p className={styles.eyebrow}>{t('journal.badge')}</p><h1>{t('journal.guide.title')}</h1><p>{t('journal.guide.description')}</p></header>
      <div className={styles.deviceSwitch} role="group" aria-label={t('journal.guide.devices')}>
        {(['web', 'app'] as const).map((value) => <button key={value} type="button" aria-pressed={device === value} onClick={() => setDevice(value)}>{t(value === 'web' ? 'journal.guide.web' : 'journal.guide.app')}</button>)}
      </div>
      <ol className={styles.steps} data-device={device}>
        {steps[device].map((step, index) => <li className={styles.step} key={step.image}>
          <div className={styles.stepHeading}><span aria-hidden="true">0{index + 1}</span><div><h2>{t(step.title)}</h2><p>{t(step.body)}</p></div></div>
          <figure><a href={`/images/binance-api-guide/${step.image}`} target="_blank" rel="noreferrer" aria-label={`${t(step.title)} · ${t('journal.guide.image')}`}>
            <img src={`/images/binance-api-guide/${step.image}`} alt={t(step.body)} loading="lazy" />
          </a><figcaption>{t('journal.guide.image')} ↗</figcaption></figure>
        </li>)}
      </ol>
      <section className={styles.finish}><span className={styles.number} aria-hidden="true">04</span><div><h2>{t('journal.guide.finish.title')}</h2><p>{t('journal.guide.finish.body')}</p></div></section>
      <div className={styles.finalSteps}>
        <section className={styles.panel}><p className={styles.eyebrow}>05</p><h2>{t('journal.guide.permissions.title')}</h2><strong className={styles.readPermission}>✓ {t('journal.guide.permissions.read')}</strong><p>{t('journal.guide.permissions.disable')}</p><p className={styles.muted}>{t('journal.guide.permissions.futures')}</p></section>
        <section className={styles.panel}><p className={styles.eyebrow}>06</p><h2>{t('journal.guide.register.title')}</h2><p>{t('journal.guide.register.body')}</p><p className={styles.encrypted}>{t('journal.connection.encrypted')}</p><Link className={styles.cta} to="/trading-journal">{t('journal.guide.register.cta')} →</Link></section>
      </div>
      <aside className={styles.help}><h2>{t('journal.guide.help.title')}</h2><p>{t('journal.guide.help.body')}</p></aside>
      <footer className={styles.source}><a href="https://www.binance.com/en/support/faq/detail/360002502072" target="_blank" rel="noreferrer">{t('journal.guide.source')} ↗</a><p>{t('journal.guide.sourceNote')}</p></footer>
    </main>
    <BusinessFooter t={t} />
  </div></div>
}
