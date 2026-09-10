import type { Translator } from '../../../shared/types'
import styles from './HomeLandingStory.module.css'
import { HistoricalCaseCarousel } from './HistoricalCaseCarousel'
import { RecentCaseCarousel } from './RecentCaseCarousel'

type HomeLandingStoryProps = {
  onReturnToUpload: () => void
  t: Translator
}

export function HomeLandingStory({ onReturnToUpload, t }: HomeLandingStoryProps) {
  return (
    <div className={styles.story} id="why-history" tabIndex={-1}>
      <section className={`${styles.scene} ${styles.intro}`} aria-labelledby="story-intro-title">
        <div className={styles.introBackdrop} aria-hidden="true">
          <img src="/images/home/market-depth-background.webp" alt="" width="1536" height="1024" loading="lazy" decoding="async" />
        </div>
        <Chapter number="01" label={t('home.story.intro.label')} />
        <div className={styles.introCopy}>
          <h2 id="story-intro-title">{t('home.story.intro.title')}</h2>
          <p className={styles.body}>{t('home.story.intro.body')}</p>
          <p className={styles.bridge}>{t('home.story.intro.bridge')}</p>
        </div>
      </section>

      <section className={`${styles.scene} ${styles.history}`} aria-labelledby="story-history-title">
        <Chapter number="02" label={t('home.story.history.label')} />
        <div className={styles.sectionHeading}>
          <h2 id="story-history-title">{t('home.story.history.title')}</h2>
          <p className={styles.body}>{t('home.story.history.body')}</p>
        </div>
        <HistoricalCaseCarousel t={t} />
      </section>

      <section className={`${styles.scene} ${styles.recent}`} aria-labelledby="story-recent-title">
        <Chapter number="03" label={t('home.story.recent.label')} />
        <div className={styles.sectionHeading}>
          <h2 id="story-recent-title">{t('home.story.recent.title')}</h2>
          <p className={styles.body}>{t('home.story.recent.body')}</p>
        </div>
        <RecentCaseCarousel t={t} />
      </section>

      <section className={`${styles.scene} ${styles.cta}`} aria-labelledby="story-cta-title">
        <Chapter number="04" label={t('home.story.cta.label')} />
        <div className={styles.ctaOrbit} aria-hidden="true"><span /><span /><i>↗</i></div>
        <h2 id="story-cta-title">{t('home.story.cta.title')}</h2>
        <p className={styles.body}>{t('home.story.cta.body')}</p>
        <button className={styles.ctaButton} onClick={onReturnToUpload} type="button" aria-describedby="story-cta-hint">
          {t('home.story.cta.button')}<span aria-hidden="true">↗</span>
        </button>
        <p className={styles.ctaHint} id="story-cta-hint">{t('home.story.cta.hint')}</p>
      </section>
    </div>
  )
}

function Chapter({ number, label }: { number: string; label: string }) {
  return <p className={styles.chapter}><span>{number}</span>{label}<i aria-hidden="true" /></p>
}
