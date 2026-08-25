import type {
  MarketIndicatorSeriesSetting,
} from '../features/market/marketIndicatorAppearance'
import type { MarketMovingAverageLine } from '../features/market/marketMovingAverageSettings'
import type { Translator } from '../types'
import styles from './MarketCandlestickChart.module.css'

export function MarketOverlayIndicatorLegend({
  bollingerMultiplier,
  bollingerPeriod,
  bollingerStyles,
  emaStyles,
  movingAverageLines,
  showBollingerBands,
  showExponentialMovingAverage,
  showMovingAverage,
  t,
}: {
  bollingerMultiplier: number
  bollingerPeriod: number
  bollingerStyles: Record<string, MarketIndicatorSeriesSetting>
  emaStyles: Record<string, MarketIndicatorSeriesSetting>
  movingAverageLines: MarketMovingAverageLine[]
  showBollingerBands: boolean
  showExponentialMovingAverage: boolean
  showMovingAverage: boolean
  t: Translator
}) {
  if (!showMovingAverage && !showExponentialMovingAverage && !showBollingerBands) {
    return null
  }

  return (
    <div className={styles.overlayIndicatorLegend}>
      {showMovingAverage ? (
        <LegendGroup label={t('marketChart.indicator.sma')}>
          {movingAverageLines.filter((line) => line.enabled).map((line, index) => (
            <LegendValue color={line.color} key={`${index}-${line.period}`} value={line.period} />
          ))}
        </LegendGroup>
      ) : null}
      {showExponentialMovingAverage ? (
        <LegendGroup label={t('marketChart.indicator.ema')}>
          {Object.values(emaStyles).filter((line) => line.enabled).map((line, index) => (
            <LegendValue color={line.color} key={index} value={line.period} />
          ))}
        </LegendGroup>
      ) : null}
      {showBollingerBands ? (
        <LegendGroup label={t('marketChart.indicator.bollinger')}>
          {(['upper', 'middle', 'lower'] as const).map((seriesKey) => {
            const line = bollingerStyles[seriesKey]
            if (!line?.enabled) return null
            const value = seriesKey === 'upper' ? 'UP' : seriesKey === 'middle' ? 'MB' : 'DN'
            return <LegendValue color={line.color} key={seriesKey} value={value} />
          })}
          <span className={styles.overlayIndicatorParameter}>
            {bollingerPeriod}, {bollingerMultiplier}
          </span>
        </LegendGroup>
      ) : null}
    </div>
  )
}

function LegendGroup({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className={styles.overlayIndicatorGroup}>
      <strong>{label}</strong>
      {children}
    </div>
  )
}

function LegendValue({ color, value }: { color: string; value: number | string | undefined }) {
  return (
    <span className={styles.overlayIndicatorValue}>
      <i aria-hidden="true" style={{ backgroundColor: color }} />
      {value}
    </span>
  )
}
