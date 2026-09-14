import type { Translator } from '../../../shared/types'
import { StoryCaseCarousel } from './StoryCaseCarousel'
import styles from './HomeLandingStory.module.css'

// Each entry is one comparison, containing both charts. Add subsequent pairs here.
const cases = [{
  id: 'clo-magma',
  title: 'home.story.recent.pairTitle',
  body: 'home.story.recent.pairBody',
  charts: [
    { symbol: 'CLOUSDT', start: '2026-05-20', end: '2026-09-02', image: '/images/home/clousdt-daily.svg', alt: 'home.story.recent.cloAlt' },
    { symbol: 'MAGMAUSDT', start: '2026-05-20', end: '2026-09-02', image: '/images/home/magmausdt-daily.svg', alt: 'home.story.recent.magmaAlt' },
  ],
}] as const

export function RecentCaseCarousel({ t }: { t: Translator }) {
  const items = cases.map((item) => ({
    id: item.id,
    label: item.charts.map((chart) => chart.symbol).join(' · '),
    content: <>
      <div className={styles.recentCaseHeading}>
        <p className={styles.caseTag}>{t('home.story.recent.market')}</p>
        <h3>{t(item.title)}</h3>
        <p className={styles.body}>{t(item.body)}</p>
      </div>
      <div className={styles.chartPair}>
        {item.charts.map((chart) => <figure className={styles.recentChart} key={chart.symbol}>
          <figcaption>
            <div className={styles.recentChartTitle}><strong>{chart.symbol}</strong><span>{t('home.story.recent.daily')}</span></div>
            <p>{chart.start} — {chart.end}</p>
          </figcaption>
          <picture>
            <source media="(max-width: 760px)" srcSet={chart.image.replace('.svg', '-mobile.svg')} width="900" height="840" />
            <img src={chart.image} alt={t(chart.alt)} width="900" height="550" loading="lazy" decoding="async" draggable={false} />
          </picture>
        </figure>)}
      </div>
    </>,
  }))
  return <StoryCaseCarousel t={t} label={t('home.story.recent.carouselLabel')} items={items} slideClassName={styles.recentCase} />
}
