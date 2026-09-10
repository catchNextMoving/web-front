import type { Translator } from '../../../shared/types'
import { HistoricalMarketCharts } from './HistoricalMarketCharts'
import { StoryCaseCarousel } from './StoryCaseCarousel'
import styles from './HomeLandingStory.module.css'

const cases = ['jones', 'brandt'] as const

export function HistoricalCaseCarousel({ t }: { t: Translator }) {
  const items = cases.map((key) => ({
    id: key,
    label: t(`home.story.${key}.name`),
    content: <>
      {key === 'jones' ? <HistoricalMarketCharts t={t} /> : (
        <figure className={styles.comparison}>
          <img src="/images/home/btc-history-comparison.svg" alt={t('home.story.brandt.artworkAlt')} width="860" height="520" loading="lazy" decoding="async" draggable={false} />
          <figcaption className={styles.chartSource}>
            <span>{t('home.story.brandt.chartMeta')}</span>
            <span>{t('home.story.brandt.chartScale')}</span>
          </figcaption>
        </figure>
      )}
      <div className={styles.featuredCopy}>
        <p className={styles.caseTag}>{t(`home.story.${key}.tag`)}</p>
        <h3>{t(`home.story.${key}.name`)}</h3>
        <p className={styles.subtitle}>{t(`home.story.${key}.subtitle`)}</p>
        <p className={styles.body}>{t(`home.story.${key}.body`)}</p>
        <p className={styles.takeaway}>{t(`home.story.${key}.takeaway`)}</p>
      </div>
    </>,
  }))
  return <StoryCaseCarousel t={t} label={t('home.story.carousel.label')} items={items} slideClassName={styles.featuredCase} />
}
