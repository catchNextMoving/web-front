import { Link } from 'react-router-dom'
import type { AuthUser } from '../../auth/api'
import { AppHeader, BusinessFooter, ProductLandingSwitch } from '../../shell/ui'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import { CapitalFlowIllustration, TradeCalendarIllustration } from '../components/JournalLandingIllustrations'
import { sampleJournalTradeCount } from '../components/JournalLandingSample'
import styles from './TradingJournalLandingPage.module.css'

type TradingJournalLandingPageProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}

export function TradingJournalLandingPage(props: TradingJournalLandingPageProps) {
  const { t } = props

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <AppHeader {...props} />
        <ProductLandingSwitch active="tradingJournal" t={t} />
        <main>
          <section className={styles.hero} aria-labelledby="journal-landing-title">
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>{t('journal.landing.eyebrow')}</p>
              <h1 id="journal-landing-title">{t('journal.landing.hero.title')}</h1>
              <p className={styles.heroBody}>{t('journal.landing.hero.body')}</p>
              <div className={styles.heroActions}>
                <Link className={styles.primaryLink} to="/trading-journal">{t('journal.landing.hero.cta')} <span aria-hidden="true">↗</span></Link>
                <a className={styles.secondaryLink} href="#journal-features">{t('journal.landing.hero.explore')} <span aria-hidden="true">↓</span></a>
              </div>
              <p className={styles.scope}>{t('journal.landing.hero.scope')}</p>
            </div>
            <div aria-label={t('journal.landing.hero.previewAlt')} className={styles.heroVisual} role="img">
              <div className={styles.heroVisualTop}><span>TRADING JOURNAL</span><span>2026.07–09</span></div>
              <div className={styles.heroPreviewHeading}>
                <span>{t('journal.landing.hero.previewPeriod')}</span>
                <strong>{t('journal.landing.hero.visualTitle')}</strong>
              </div>
              <div className={styles.heroPreviewMetrics}>
                <div><span>{t('journal.landing.flow.net')}</span><strong>+872.76 <small>USDT</small></strong></div>
                <div><span>{t('journal.landing.calendar.total')}</span><strong>{sampleJournalTradeCount} <small>{t('journal.landing.calendar.unit')}</small></strong></div>
              </div>
              <div className={styles.heroPreviewChart}>
                <svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 520 185">
                  <defs>
                    <linearGradient id="journalHeroFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#65e4d5" stopOpacity=".25" /><stop offset="1" stopColor="#65e4d5" stopOpacity="0" /></linearGradient>
                  </defs>
                  <path className={styles.heroChartGrid} d="M0 40H520M0 92H520M0 144H520" />
                  <path fill="url(#journalHeroFill)" d="M0 153L40 145L74 151L110 112L143 121L174 92L210 103L245 73L278 83L311 56L344 68L378 47L412 59L448 31L481 43L520 20V185H0Z" />
                  <path className={styles.heroChartLine} d="M0 153L40 145L74 151L110 112L143 121L174 92L210 103L245 73L278 83L311 56L344 68L378 47L412 59L448 31L481 43L520 20" />
                  <g className={styles.heroDeposit} transform="translate(110 112)"><circle r="10" /><path d="M-4 0h8M0-4v8" /></g>
                  <g className={styles.heroWithdrawal} transform="translate(278 83)"><circle r="10" /><path d="M-4 0h8" /></g>
                  <g className={styles.heroDeposit} transform="translate(448 31)"><circle r="10" /><path d="M-4 0h8M0-4v8" /></g>
                </svg>
                <div className={styles.heroChartDates}><span>07.05</span><span>09.26</span></div>
              </div>
              <div className={styles.heroPreviewTrade}>
                <span><i />{t('journal.landing.hero.previewPosition')} <b>BNBUSDT</b></span>
                <strong>+0.91 USDT</strong>
              </div>
              <p className={styles.heroPreviewNote}>{t('journal.landing.hero.previewNote')}</p>
            </div>
          </section>

          <section className={styles.overview} id="journal-features" aria-labelledby="journal-overview-title">
            <div className={styles.sectionIntro}>
              <p className={styles.eyebrow}>{t('journal.landing.overview.eyebrow')}</p>
              <h2 id="journal-overview-title">{t('journal.landing.overview.title')}</h2>
              <p>{t('journal.landing.overview.body')}</p>
            </div>
            <div className={styles.overviewGrid}>
              <article className={styles.overviewCard}>
                <div className={styles.cardText}><span className={styles.cardIndex}>01</span><h3>{t('journal.landing.flow.title')}</h3><p>{t('journal.landing.flow.body')}</p></div>
                <CapitalFlowIllustration t={t} />
              </article>
              <article className={styles.overviewCard}>
                <div className={styles.cardText}><span className={styles.cardIndex}>02</span><h3>{t('journal.landing.calendar.title')}</h3><p>{t('journal.landing.calendar.body')}</p></div>
                <TradeCalendarIllustration t={t} />
              </article>
            </div>
            <p className={styles.exampleNote}>{t('journal.landing.example')}</p>
          </section>

          <section className={styles.feature} aria-labelledby="journal-position-title">
            <div className={styles.featureCopy}>
              <p className={styles.eyebrow}>{t('journal.landing.position.eyebrow')}</p>
              <h2 id="journal-position-title">{t('journal.landing.position.title')}</h2>
              <p>{t('journal.landing.position.body')}</p>
              <p className={styles.featureDetail}>{t('journal.landing.position.detail')}</p>
            </div>
            <figure className={styles.screenshot}>
              <img src="/images/trading-journal/position-preview.png" alt={t('journal.landing.position.imageAlt')} width="1501" height="552" loading="lazy" decoding="async" />
              <figcaption><span>{t('journal.landing.example')}</span><a href="/images/trading-journal/position-preview.png" target="_blank" rel="noopener noreferrer">{t('journal.landing.viewImage')}</a></figcaption>
            </figure>
          </section>

          <section className={`${styles.feature} ${styles.timelineFeature}`} aria-labelledby="journal-timeline-title">
            <div className={styles.featureCopy}>
              <p className={styles.eyebrow}>{t('journal.landing.timeline.eyebrow')}</p>
              <h2 id="journal-timeline-title">{t('journal.landing.timeline.title')}</h2>
              <p>{t('journal.landing.timeline.body')}</p>
              <p className={styles.featureDetail}>{t('journal.landing.timeline.detail')}</p>
            </div>
            <figure className={styles.screenshot}>
              <img src="/images/trading-journal/action-timeline.png" alt={t('journal.landing.timeline.imageAlt')} width="1600" height="874" loading="lazy" decoding="async" />
              <figcaption><span>{t('journal.landing.example')}</span><a href="/images/trading-journal/action-timeline.png" target="_blank" rel="noopener noreferrer">{t('journal.landing.viewImage')}</a></figcaption>
            </figure>
          </section>

          <section className={styles.closing} aria-labelledby="journal-close-title">
            <p className={styles.eyebrow}>{t('journal.landing.close.eyebrow')}</p>
            <h2 id="journal-close-title">{t('journal.landing.close.title')}</h2>
            <p>{t('journal.landing.close.body')}</p>
            <Link className={styles.primaryLink} to="/trading-journal">{t('journal.landing.close.cta')} <span aria-hidden="true">↗</span></Link>
          </section>
        </main>
        <BusinessFooter t={t} />
      </div>
    </div>
  )
}
