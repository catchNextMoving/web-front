import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import type { JournalEpisodePreview as Preview } from '../api/tradingJournal.ts'
import { previewMarkerIndex, selectPreviewCandles } from '../model/journalPreviewCandles.ts'
import styles from './TradingJournal.module.css'

export function JournalEpisodePreview({ groupTimeZone, locale, preview, t }: { groupTimeZone: string; locale: Locale; preview: Preview | null; t: Translator }) {
  if (!preview?.candles.length) return <div aria-label={t('journal.preview.title')} className={styles.episodePreview}>
    <div className={styles.previewTopline}><span>{t('journal.preview.title')}</span><span>{t('journal.preview.timeframePending')}</span></div>
    <p>{t('journal.preview.empty')}</p>
  </div>
  const candles = selectPreviewCandles(preview)
  const entryIndex = previewMarkerIndex(candles, preview.entryMarker)
  const exitIndex = previewMarkerIndex(candles, preview.exitMarker)
  const bottom = Math.min(...candles.map((candle) => candle.low))
  const top = Math.max(...candles.map((candle) => candle.high))
  const spread = Math.max(top - bottom, Math.abs(top) * .001, .000001)
  const y = (value: number) => 136 - ((value - bottom) / spread) * 120
  const step = 600 / candles.length
  const width = Math.max(1, Math.min(6, step * .65))
  const formatMarker = (point: NonNullable<Preview['entryMarker']>) =>
    `${new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: groupTimeZone }).format(new Date(point.executedAtEpochMs))} · ${new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { maximumFractionDigits: 4 }).format(point.price)}`
  const marker = (point: Preview['entryMarker'], kind: 'entry' | 'exit') => {
    if (!point) return null
    const index = kind === 'entry' ? entryIndex : exitIndex
    if (index < 0) return null
    const x = step * (index + .5)
    return <g className={kind === 'entry' ? styles.previewEntryMarker : styles.previewExitMarker} key={kind}>
      {kind === 'entry' || entryIndex !== exitIndex ? <line x1={x} x2={x} y1="12" y2="144" /> : null}
      <circle cx={x} cy={y(point.price)} r="4" />
      <title>{`${t(kind === 'entry' ? 'journal.preview.entry' : 'journal.preview.exit')} · ${formatMarker(point)}`}</title>
    </g>
  }
  return <div aria-label={t('journal.preview.title')} className={styles.episodePreview}>
    <div className={styles.previewTopline}><span>{t('journal.preview.title')}</span><span>{preview.timeframe}</span></div>
    <svg aria-label={`${t('journal.preview.title')} · ${preview.timeframe}`} className={styles.previewChart} preserveAspectRatio="none" role="img" viewBox="0 0 600 150">
      {[34, 74, 114].map((line) => <line className={styles.previewGridline} key={line} x1="0" x2="600" y1={line} y2={line} />)}
      {candles.map((candle, index) => {
        const x = step * (index + .5)
        const rising = candle.close >= candle.open
        return <g className={rising ? styles.previewUp : styles.previewDown} key={candle.time}>
          <line x1={x} x2={x} y1={y(candle.high)} y2={y(candle.low)} />
          <rect height={Math.max(1, Math.abs(y(candle.open) - y(candle.close)))} width={width}
            x={x - width / 2} y={Math.min(y(candle.open), y(candle.close))} />
          <title>{`${new Date(candle.time * 1000).toLocaleString(locale === 'ko' ? 'ko-KR' : 'en-US', { timeZone: groupTimeZone })} · ${candle.close}`}</title>
        </g>
      })}
      {marker(preview.entryMarker, 'entry')}{marker(preview.exitMarker, 'exit')}
    </svg>
    <div className={styles.previewMarkerLabels}>
      <span>{preview.entryMarker ? `${t('journal.preview.entry')} ${formatMarker(preview.entryMarker)}` : ''}</span>
      <span>{preview.exitMarker ? `${t('journal.preview.exit')} ${formatMarker(preview.exitMarker)}` : ''}</span>
    </div>
  </div>
}
