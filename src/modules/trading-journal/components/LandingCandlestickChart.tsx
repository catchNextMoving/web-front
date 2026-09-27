import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import { landingActionPrice, type LandingScenario } from './journalLandingScenarios'
import styles from './JournalLandingTradePreview.module.css'

const viewWidth = 720
const viewHeight = 224
const left = 14
const right = 650
const top = 17
const bottom = 190

export function LandingCandlestickChart({ locale, scenario, selectedActionIndex, t }: {
  locale: Locale
  scenario: LandingScenario
  selectedActionIndex?: number
  t: Translator
}) {
  const candles = scenario.candles
  const highest = Math.max(...candles.map((candle) => candle[1]))
  const lowest = Math.min(...candles.map((candle) => candle[2]))
  const padding = (highest - lowest) * .08
  const maxPrice = highest + padding
  const minPrice = lowest - padding
  const xFor = (index: number) => left + (index + .5) * (right - left) / candles.length
  const yFor = (price: number) => top + (maxPrice - price) * (bottom - top) / (maxPrice - minPrice)
  const bodyWidth = Math.max(3, (right - left) / candles.length * .62)
  const priceFormatter = new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    maximumFractionDigits: scenario.symbol === 'BTCUSDT' ? 0 : 2,
  })
  const selectedCandleIndex = selectedActionIndex === undefined
    ? null
    : scenario.actions[selectedActionIndex]?.candleIndex ?? null

  return (
    <svg aria-label={`${scenario.symbol} ${t('journal.landing.candle.chart')}`} className={styles.candleChart}
      role="img" viewBox={`0 0 ${viewWidth} ${viewHeight}`}>
      {[.25, .5, .75].map((fraction) => {
        const price = maxPrice - (maxPrice - minPrice) * fraction
        const y = yFor(price)
        return <g key={fraction}>
          <path className={styles.chartGrid} d={`M${left} ${y}H${right}`} />
          <text className={styles.axisLabel} x="661" y={y + 4}>{priceFormatter.format(price)}</text>
        </g>
      })}
      {candles.map(([open, high, low, close], index) => {
        const x = xFor(index)
        const rising = close >= open
        const bodyTop = Math.min(yFor(open), yFor(close))
        const isFutureCandle = selectedCandleIndex !== null && index > selectedCandleIndex
        return <g className={`${rising ? styles.upCandle : styles.downCandle} ${isFutureCandle ? styles.futureCandle : ''}`}
          data-candle-phase={isFutureCandle ? 'future' : 'past'} key={index}>
          <path d={`M${x} ${yFor(high)}V${yFor(low)}`} />
          <rect x={x - bodyWidth / 2} y={bodyTop} width={bodyWidth}
            height={Math.max(2, Math.abs(yFor(open) - yFor(close)))} />
        </g>
      })}
      {scenario.actions.map((action, index) => {
        const x = xFor(action.candleIndex)
        const y = yFor(landingActionPrice(scenario, action))
        const selected = selectedActionIndex === undefined || selectedActionIndex === index
        return <g className={`${styles.actionMarker} ${selected ? styles.selectedMarker : styles.mutedMarker}`}
          data-action={action.kind} key={action.kind}>
          <path className={styles.actionGuide} d={`M${x} ${top}V${bottom}`} />
          <circle className={styles.actionDot} cx={x} cy={y} r={selected ? 7 : 5} />
          <circle className={styles.actionNumberCircle} cx={x} cy="11" r="10" />
          <text className={styles.actionNumber} x={x} y="15" textAnchor="middle">{index + 1}</text>
        </g>
      })}
    </svg>
  )
}
