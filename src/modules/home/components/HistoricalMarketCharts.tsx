import type { Translator } from '../../../shared/types'
import styles from './HomeLandingStory.module.css'

export function HistoricalMarketCharts({ t }: { t: Translator }) {
  return (
    <figure className={styles.comparison}>
      <img src="/images/home/djia-history-artwork.svg" alt={t('home.story.jones.artworkAlt')} width="860" height="400" loading="lazy" decoding="async" draggable={false} />
      <figcaption className={styles.chartSource}>
        <span>{t('home.story.jones.chartMeta')}</span>
      </figcaption>
    </figure>
  )
}
