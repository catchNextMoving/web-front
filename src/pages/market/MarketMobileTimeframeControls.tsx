import type { MarketTimeframe } from '../../lib/api/marketData'
import type { Translator } from '../../types'
import { getTimeframeUnitLabel } from '../../features/market/marketLabels'
import { formatTimeframeOption, type TimeframeGroup } from '../../features/market/marketTimeframes'
import styles from './MarketChartPage.module.css'

export function MarketMobileTimeframeControls({ availableTimeframeGroups, timeframe, onTimeframeChange, t }: {
  availableTimeframeGroups: TimeframeGroup[]
  timeframe: MarketTimeframe
  onTimeframeChange: (timeframe: MarketTimeframe) => void
  t: Translator
}) {
  const options = availableTimeframeGroups.flatMap((group) => group.items.map((value) => ({
    value,
    label: group.label === 'other' ? value : `${formatTimeframeOption(value)}${getTimeframeUnitLabel(group.label, t)}`,
  })))
  const quickOptions = options.filter(({ value }) => ['15m', '1h', '4h', '1d'].includes(value))

  return (
    <div className={styles.mobileTimeframes}>
      <div className={styles.mobileTimeframeQuick} role="group" aria-label={t('marketChart.timeframe')}>
        {quickOptions.map(({ value, label }) => (
          <button className={`${styles.segment} ${timeframe === value ? styles.active : ''}`} aria-pressed={timeframe === value}
            key={value} onClick={() => onTimeframeChange(value)} type="button">{label}</button>
        ))}
      </div>
      <label className={styles.mobileTimeframePicker}>
        <span aria-hidden="true">
          {quickOptions.some(({ value }) => value === timeframe)
            ? t('marketChart.moreTimeframes')
            : options.find(({ value }) => value === timeframe)?.label ?? t('marketChart.moreTimeframes')} ⌄
        </span>
        <select aria-label={t('marketChart.allTimeframes')} className={styles.mobileTimeframeSelect}
          disabled={options.length === 0} value={timeframe}
          onChange={(event) => onTimeframeChange(event.target.value as MarketTimeframe)}>
          {options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </div>
  )
}
