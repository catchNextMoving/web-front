import { useState } from 'react'
import type { CSSProperties, Dispatch, SetStateAction } from 'react'
import { MarketIndicatorSettingsDialog } from '../../../components/MarketIndicatorSettingsDialog'
import type { Translator } from '../../../types'
import type { MarketIndicatorAppearanceSettings } from '../marketIndicatorAppearance'
import {
  marketIndicatorCategories,
  type MarketIndicatorId,
} from '../marketIndicatorDefinitions'
import {
  marketIndicatorRegistry,
  marketIndicatorRegistryById,
  quickMarketIndicatorIds,
  toggleMarketIndicator,
} from '../marketIndicatorRegistry'
import type { MarketIndicatorSettings } from '../marketIndicatorSettings'
import type { MarketMovingAverageLine } from '../marketMovingAverageSettings'
import styles from './MarketIndicatorToolbar.module.css'

type MarketIndicatorToolbarProps = {
  activeIndicators: MarketIndicatorId[]
  indicatorAppearanceSettings: MarketIndicatorAppearanceSettings
  indicatorSettings: MarketIndicatorSettings
  movingAverageLines: MarketMovingAverageLine[]
  setActiveIndicators: Dispatch<SetStateAction<MarketIndicatorId[]>>
  setIndicatorAppearanceSettings: Dispatch<SetStateAction<MarketIndicatorAppearanceSettings>>
  setIndicatorSettings: Dispatch<SetStateAction<MarketIndicatorSettings>>
  setMovingAverageLines: Dispatch<SetStateAction<MarketMovingAverageLine[]>>
  t: Translator
}

export function MarketIndicatorToolbar({
  activeIndicators,
  indicatorAppearanceSettings,
  indicatorSettings,
  movingAverageLines,
  setActiveIndicators,
  setIndicatorAppearanceSettings,
  setIndicatorSettings,
  setMovingAverageLines,
  t,
}: MarketIndicatorToolbarProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [editingIndicatorId, setEditingIndicatorId] = useState<MarketIndicatorId | null>(null)
  const secondaryActiveIndicatorCount = activeIndicators.filter((indicatorId) => (
    !quickMarketIndicatorIds.includes(indicatorId)
  )).length

  function toggleIndicator(indicatorId: MarketIndicatorId) {
    setActiveIndicators((current) => toggleMarketIndicator(current, indicatorId))
    setEditingIndicatorId((current) => current === indicatorId ? null : current)
  }

  function getIndicatorLabel(indicatorId: MarketIndicatorId) {
    return t(marketIndicatorRegistryById[indicatorId].labelKey)
  }

  function openSettings(indicatorId: MarketIndicatorId) {
    setEditingIndicatorId(indicatorId)
    setIsPickerOpen(false)
  }

  return (
    <div className={styles.chartIndicators} aria-label={t('marketChart.indicators')}>
      <div className={styles.activeIndicators} role="group">
        {quickMarketIndicatorIds.map((indicatorId) => {
          const definition = marketIndicatorRegistryById[indicatorId]
          return (
            <div className={`${styles.activeIndicatorChip} ${styles.configurableIndicatorChip}`} key={indicatorId}>
              <IndicatorToggle
                active={activeIndicators.includes(indicatorId)}
                color={definition.color}
                label={getIndicatorLabel(indicatorId)}
                onToggle={() => toggleIndicator(indicatorId)}
              />
              <IndicatorSettingsButton
                indicatorId={indicatorId}
                label={getIndicatorLabel(indicatorId)}
                onClick={() => openSettings(indicatorId)}
                t={t}
              />
            </div>
          )
        })}
        <button
          aria-controls="market-indicator-picker"
          aria-expanded={isPickerOpen}
          className={styles.indicatorPickerButton}
          data-active={secondaryActiveIndicatorCount > 0}
          onClick={() => {
            setEditingIndicatorId(null)
            setIsPickerOpen((current) => !current)
          }}
          type="button"
        >
          {t('marketChart.indicators')}
          {secondaryActiveIndicatorCount > 0 ? (
            <strong className={styles.indicatorCount}>{secondaryActiveIndicatorCount}</strong>
          ) : null}
        </button>
      </div>

      {isPickerOpen ? (
        <section
          aria-label={t('marketChart.indicatorPickerTitle')}
          className={styles.indicatorPicker}
          id="market-indicator-picker"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setIsPickerOpen(false)
          }}
        >
          <div className={styles.indicatorPickerHeader}>
            <div>
              <strong>{t('marketChart.indicatorPickerTitle')}</strong>
              <p>{t('marketChart.indicatorPickerDescription')}</p>
            </div>
            <button aria-label={t('marketChart.closeIndicatorPicker')} onClick={() => setIsPickerOpen(false)} type="button">×</button>
          </div>
          <div className={styles.indicatorCategoryGrid}>
            {marketIndicatorCategories.map((category) => (
              <section className={styles.indicatorCategory} key={category}>
                <h3>{t(`marketChart.indicatorCategory.${category}`)}</h3>
                <div>
                  {marketIndicatorRegistry.filter((definition) => definition.category === category).map((definition) => {
                    const configurable = definition.parameterDefinitions.length > 0
                      || definition.seriesDefinitions.length > 0
                    return (
                      <div
                        className={`${styles.indicatorPickerItem} ${configurable ? styles.configurableIndicatorChip : ''}`}
                        key={definition.id}
                      >
                        <IndicatorToggle
                          active={activeIndicators.includes(definition.id)}
                          color={definition.color}
                          label={getIndicatorLabel(definition.id)}
                          onToggle={() => toggleIndicator(definition.id)}
                        />
                        {configurable ? (
                          <IndicatorSettingsButton
                            indicatorId={definition.id}
                            label={getIndicatorLabel(definition.id)}
                            onClick={() => openSettings(definition.id)}
                            t={t}
                          />
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
          <p className={styles.indicatorCompatibilityNote}>{t('marketChart.indicatorCompatibilityNote')}</p>
        </section>
      ) : null}

      {editingIndicatorId ? (
        <MarketIndicatorSettingsDialog
          indicatorId={editingIndicatorId}
          indicatorAppearanceSettings={indicatorAppearanceSettings}
          indicatorSettings={indicatorSettings}
          movingAverageLines={movingAverageLines}
          onApply={(nextSettings, nextAppearance, nextMovingAverageLines) => {
            setIndicatorSettings((current) => ({ ...current, [editingIndicatorId]: nextSettings }))
            setIndicatorAppearanceSettings((current) => ({ ...current, [editingIndicatorId]: nextAppearance }))
            if (nextMovingAverageLines) setMovingAverageLines(nextMovingAverageLines)
            setEditingIndicatorId(null)
          }}
          onClose={() => setEditingIndicatorId(null)}
          t={t}
        />
      ) : null}
    </div>
  )
}

function IndicatorSettingsButton({
  indicatorId,
  label,
  onClick,
  t,
}: {
  indicatorId: MarketIndicatorId
  label: string
  onClick: () => void
  t: Translator
}) {
  return (
    <button
      aria-label={`${label} ${t('marketChart.indicatorSettings')}`}
      className={styles.indicatorSettingsButton}
      data-indicator-id={indicatorId}
      onClick={onClick}
      type="button"
    >
      <span aria-hidden="true">⚙</span>
    </button>
  )
}

function IndicatorToggle({
  active,
  color,
  label,
  onToggle,
}: {
  active: boolean
  color: string
  label: string
  onToggle: () => void
}) {
  return (
    <button
      aria-pressed={active}
      className={styles.indicatorToggle}
      onClick={onToggle}
      style={{ '--indicator-color': color } as CSSProperties}
      type="button"
    >
      <span aria-hidden="true" className={styles.indicatorSwatch} />
      {label}
    </button>
  )
}
