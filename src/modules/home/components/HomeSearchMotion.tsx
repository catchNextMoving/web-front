import type { Translator } from '../../../shared/types'
import styles from './HomeSearchMotion.module.css'

type HomeSearchMotionProps = {
  t: Translator
}

const inputCandles = [
  { high: 37, low: 61, open: 54, close: 45 },
  { high: 31, low: 54, open: 47, close: 38 },
  { high: 38, low: 69, open: 43, close: 59 },
  { high: 46, low: 75, open: 62, close: 51 },
  { high: 34, low: 60, open: 53, close: 40 },
  { high: 25, low: 51, open: 43, close: 32 },
  { high: 18, low: 43, open: 36, close: 25 },
] as const

const results = [
  {
    path: 'M4 35 C18 31 20 38 32 28 S51 24 60 18 S75 10 91 14',
    score: 97,
  },
  {
    path: 'M4 31 C14 37 25 29 34 32 S50 18 61 22 S78 14 91 8',
    score: 94,
  },
  {
    path: 'M4 36 C17 34 22 24 34 28 S52 32 62 20 S78 18 91 11',
    score: 91,
  },
] as const

export function HomeSearchMotion({ t }: HomeSearchMotionProps) {
  return (
    <div aria-hidden="true" className={styles.layer}>
      <div className={styles.stage}>
        <div className={styles.flowRail} />
        <div className={`${styles.signal} ${styles.signalOne}`} />
        <div className={`${styles.signal} ${styles.signalTwo}`} />

        <div className={`${styles.motionSlot} ${styles.uploadSlot}`}>
          <section className={styles.uploadCard}>
            <header className={styles.cardHeader}>
              <span className={styles.stepDot}>01</span>
              <span>{t('home.motion.upload')}</span>
            </header>
            <div className={styles.chartPreview}>
              <svg viewBox="0 0 170 88">
                <path className={styles.averageLine} d="M5 68 C30 60 45 66 62 50 S92 45 108 33 S137 31 164 15" />
                {inputCandles.map((candle, index) => {
                  const x = 13 + index * 22
                  const rising = candle.close < candle.open
                  const top = Math.min(candle.open, candle.close)
                  const height = Math.abs(candle.close - candle.open)

                  return (
                    <g className={rising ? styles.risingCandle : styles.fallingCandle} key={x}>
                      <line x1={x} x2={x} y1={candle.high} y2={candle.low} />
                      <rect height={Math.max(height, 3)} rx="1" width="8" x={x - 4} y={top} />
                    </g>
                  )
                })}
              </svg>
              <div className={styles.scanLine} />
            </div>
            <div className={styles.fileRow}>
              <span className={styles.fileIcon} />
              <div>
                <strong>{t('home.motion.fileName')}</strong>
                <small>{t('home.motion.fileReady')}</small>
              </div>
              <span className={styles.checkMark}>✓</span>
            </div>
          </section>
        </div>

        <div className={`${styles.motionSlot} ${styles.analyzerSlot}`}>
          <section className={styles.analyzer}>
            <div className={styles.orbitOuter} />
            <div className={styles.orbitInner} />
            <div className={styles.analysisCore}>
              <span className={styles.analysisIcon}>
                <i />
                <i />
                <i />
              </span>
            </div>
            <div className={styles.analysisLabel}>
              <div className={styles.analysisHeading}>
                <span className={styles.stepDot}>02</span>
                <span>{t('home.motion.analysis')}</span>
              </div>
              <strong>{t('home.motion.extracting')}</strong>
              <small>{t('home.motion.featuresReady')}</small>
            </div>
          </section>
        </div>

        <div className={`${styles.motionSlot} ${styles.historySlot}`}>
          <section className={styles.historySearch}>
            <header className={styles.cardHeader}>
              <span className={styles.stepDot}>03</span>
              <span>{t('home.motion.historySearch')}</span>
            </header>
            <div className={styles.searchGrid}>
              {Array.from({ length: 24 }, (_, index) => (
                <i key={index} />
              ))}
              <span className={styles.searchSweep} />
            </div>
            <div className={styles.searchStats}>
              <span className={styles.comparisonGlyph}>
                <svg viewBox="0 0 52 30">
                  <path d="M3 10 C10 5 15 13 22 8 S34 4 49 9" />
                  <path d="M3 21 C10 16 15 23 22 18 S34 14 49 19" />
                </svg>
              </span>
              <div>
                <span>{t('home.motion.searching')}</span>
                <small>{t('home.motion.scanned')}</small>
              </div>
            </div>
          </section>
        </div>

        <div className={`${styles.motionSlot} ${styles.resultsSlot}`}>
          <section className={styles.results}>
            <header className={styles.resultsHeading}>
              <span className={styles.stepDot}>04</span>
              <div>
                <span>{t('home.motion.matches')}</span>
                <strong>{t('home.motion.matchesFound')}</strong>
              </div>
            </header>
            <div className={styles.resultStack}>
              {results.map(({ path, score }) => (
                <article className={styles.resultCard} key={path}>
                  <div className={styles.resultMeta}>
                    <span>{t('home.motion.result')}</span>
                    <strong>{score}% {t('home.motion.similar')}</strong>
                  </div>
                  <svg viewBox="0 0 96 44">
                    <path className={styles.resultArea} d={`${path} L91 43 L4 43 Z`} />
                    <path className={styles.resultLine} d={path} />
                  </svg>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
