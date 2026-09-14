import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { useMobileMarketChart } from '../model/useMobileMarketChart'
import {
  cloneMarketIndicatorAppearanceSettings,
  defaultMarketIndicatorAppearanceSettings,
  type MarketIndicatorAppearanceSettings,
  type MarketIndicatorSeriesSetting,
} from '../model/marketIndicatorAppearance'
import {
  marketIndicatorRegistryById,
} from '../model/marketIndicatorRegistry'
import {
  defaultMarketIndicatorSettings,
  isMarketIndicatorSettingsValid,
  type MarketIndicatorSettings,
} from '../model/marketIndicatorSettings'
import {
  defaultMarketMovingAverageLines,
  maximumMovingAverageLineCount,
  type MarketMovingAverageLine,
  type MarketMovingAverageLineWidth,
} from '../model/marketMovingAverageSettings'
import type { MarketIndicatorId } from '../model/marketIndicatorDefinitions'
import type { Translator } from '../../../shared/types'
import styles from './MarketIndicatorSettingsDialog.module.css'

export function MarketIndicatorSettingsDialog({
  indicatorId,
  indicatorAppearanceSettings,
  indicatorSettings,
  movingAverageLines,
  onApply,
  onClose,
  returnFocusTo,
  t,
}: {
  indicatorId: MarketIndicatorId
  indicatorAppearanceSettings: MarketIndicatorAppearanceSettings
  indicatorSettings: MarketIndicatorSettings
  movingAverageLines: MarketMovingAverageLine[]
  onApply: (
    settings: Record<string, number>,
    appearance: Record<string, MarketIndicatorSeriesSetting>,
    movingAverageLines: MarketMovingAverageLine[] | null,
  ) => void
  onClose: () => void
  returnFocusTo?: HTMLElement | null
  t: Translator
}) {
  const dialogRef = useRef<HTMLElement | null>(null)
  const isMobile = useMobileMarketChart()
  const previouslyFocusedElementRef = useRef<HTMLElement | null>(null)
  const [draftSettings, setDraftSettings] = useState<Record<string, number>>(() => ({
    ...indicatorSettings[indicatorId],
  }))
  const [draftMovingAverageLines, setDraftMovingAverageLines] = useState<MarketMovingAverageLine[]>(() => (
    movingAverageLines.slice(0, maximumMovingAverageLineCount).map((line) => ({ ...line }))
  ))
  const [draftAppearance, setDraftAppearance] = useState<Record<string, MarketIndicatorSeriesSetting>>(() => (
    Object.fromEntries(Object.entries(indicatorAppearanceSettings[indicatorId]).map(([key, setting]) => [
      key,
      { ...setting },
    ]))
  ))
  const definition = marketIndicatorRegistryById[indicatorId]
  const title = t(definition.labelKey)
  const hasEnabledMovingAverage = draftMovingAverageLines.some((line) => line.enabled)
  const seriesDefinitions = definition.seriesDefinitions
  const hasSeriesPeriodInputs = seriesDefinitions.some((seriesDefinition) => (
    seriesDefinition.numericSetting === 'period'
  ))
  const parameterDefinitions = hasSeriesPeriodInputs
    ? []
    : definition.parameterDefinitions
  const hasValidSettings = isMarketIndicatorSettingsValid(indicatorId, draftSettings)

  useEffect(() => {
    previouslyFocusedElementRef.current = returnFocusTo ?? (document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null)
    // The native picker restores focus when closing; focus this panel afterwards.
    dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
    return () => previouslyFocusedElementRef.current?.focus()
  }, [returnFocusTo])

  useEffect(() => {
    if (!isMobile) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previousOverflow }
  }, [isMobile])

  function updateMovingAverageLine(index: number, values: Partial<MarketMovingAverageLine>) {
    setDraftMovingAverageLines((current) => current.map((line, lineIndex) => (
      lineIndex === index ? { ...line, ...values } : line
    )))
  }

  function updateAppearance(
    seriesKey: string,
    values: Partial<MarketIndicatorSeriesSetting>,
  ) {
    setDraftAppearance((current) => ({
      ...current,
      [seriesKey]: { ...current[seriesKey], ...values },
    }))
  }

  function resetSettings() {
    setDraftSettings({ ...defaultMarketIndicatorSettings[indicatorId] })
    if (indicatorId === 'sma') {
      setDraftMovingAverageLines(defaultMarketMovingAverageLines.map((line) => ({ ...line })))
    }
    setDraftAppearance(
      Object.fromEntries(Object.entries(
        cloneMarketIndicatorAppearanceSettings(defaultMarketIndicatorAppearanceSettings)[indicatorId],
      ).map(([key, setting]) => [key, { ...setting }])),
    )
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }
    if (event.key !== 'Tab' || !dialogRef.current) return

    const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ))
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div
      className={styles.indicatorSettingsBackdrop}
      onKeyDown={handleDialogKeyDown}
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose()
      }}
    >
    <section aria-label={title} aria-modal="true" className={styles.indicatorSettingsPanel} ref={dialogRef} role="dialog">
      <header className={styles.indicatorSettingsHeader}>
        <div className={styles.indicatorSettingsTitle}>
          <span aria-hidden="true" style={{ backgroundColor: definition?.color }} />
          <strong>{title}</strong>
          <p>{t('marketChart.indicatorSettingsDescription')}</p>
        </div>
        <button aria-label={t('marketChart.closeIndicatorSettings')} autoFocus className={styles.settingsCloseButton} onClick={onClose} type="button">×</button>
      </header>

      <div className={styles.indicatorSettingsBody}>
        {indicatorId === 'sma' ? (
          <section className={styles.movingAverageEditor}>
            <div className={styles.settingsSectionHeading}>
              <strong>{t('marketChart.movingAverageLines')}</strong>
              <p>{t('marketChart.movingAverageHelp')}</p>
            </div>
            <div className={styles.movingAverageTableHeader} aria-hidden="true">
              <span>{t('marketChart.indicatorLine')}</span>
              <span>{t('marketChart.parameter.period')}</span>
              <span>{t('marketChart.lineWidth')}</span>
              <span>{t('marketChart.lineColor')}</span>
            </div>
            <div className={styles.movingAverageRows}>
              {draftMovingAverageLines.map((line, index) => (
                <div className={styles.movingAverageRow} data-enabled={line.enabled} key={index}>
                  <button
                    aria-label={`MA${index + 1} ${line.enabled ? t('marketChart.indicatorEnabled') : t('marketChart.indicatorDisabled')}`}
                    aria-pressed={line.enabled}
                    className={styles.lineEnableButton}
                    onClick={() => updateMovingAverageLine(index, { enabled: !line.enabled })}
                    type="button"
                  >
                    <span aria-hidden="true" />
                    MA{index + 1}
                  </button>
                  <input
                    aria-label={`MA${index + 1} ${t('marketChart.parameter.period')}`}
                    disabled={!line.enabled}
                    max={200}
                    min={1}
                    onChange={(event) => {
                      const period = event.currentTarget.valueAsNumber
                      if (Number.isFinite(period)) updateMovingAverageLine(index, { period: Math.min(200, Math.max(1, Math.round(period))) })
                    }}
                    type="number"
                    value={line.period}
                  />
                  <select
                    aria-label={`MA${index + 1} ${t('marketChart.lineWidth')}`}
                    disabled={!line.enabled}
                    onChange={(event) => updateMovingAverageLine(index, {
                      lineWidth: Number(event.currentTarget.value) as MarketMovingAverageLineWidth,
                    })}
                    value={line.lineWidth}
                  >
                    {[1, 2, 3, 4].map((width) => <option key={width} value={width}>{width}px</option>)}
                  </select>
                  <label className={styles.lineColorControl} data-disabled={!line.enabled}>
                    <span style={{ backgroundColor: line.color }} />
                    <input
                      aria-label={`MA${index + 1} ${t('marketChart.lineColor')}`}
                      disabled={!line.enabled}
                      onChange={(event) => updateMovingAverageLine(index, { color: event.currentTarget.value })}
                      type="color"
                      value={line.color}
                    />
                  </label>
                </div>
              ))}
            </div>
            {!hasEnabledMovingAverage ? (
              <p className={styles.settingsError}>{t('marketChart.movingAverageRequired')}</p>
            ) : null}
          </section>
        ) : (
          <div className={styles.indicatorEditor}>
            {parameterDefinitions.length > 0 ? (
              <section className={styles.numericSettingsSection}>
                <div className={styles.settingsSectionHeading}>
                  <strong>{t('marketChart.indicatorParameters')}</strong>
                  <p>{t('marketChart.settingsDirectInputHelp')}</p>
                </div>
                <div className={styles.numericSettingsGrid}>
                  {parameterDefinitions.map((parameter) => (
                    <label key={parameter.key}>
                      <span>{t(parameter.labelKey)}</span>
                      <input
                        max={parameter.maximum}
                        min={parameter.minimum}
                        onChange={(event) => {
                          const value = event.currentTarget.valueAsNumber
                          if (Number.isFinite(value)) {
                            setDraftSettings((current) => ({ ...current, [parameter.key]: value }))
                          }
                        }}
                        step={parameter.step}
                        type="number"
                        value={draftSettings[parameter.key]}
                      />
                    </label>
                  ))}
                </div>
                {!hasValidSettings ? (
                  <p className={styles.settingsError}>{t(
                    indicatorId === 'macd'
                      ? 'marketChart.macdPeriodError'
                      : 'marketChart.indicatorSettingsError',
                  )}</p>
                ) : null}
              </section>
            ) : null}

            {seriesDefinitions.length > 0 ? (
              <section className={styles.seriesStyleEditor}>
                <div className={styles.settingsSectionHeading}>
                  <strong>{t('marketChart.indicatorSeries')}</strong>
                  <p>{t('marketChart.indicatorSeriesHelp')}</p>
                </div>
                <div className={styles.seriesStyleHeader} aria-hidden="true">
                  <span>{t('marketChart.indicatorLine')}</span>
                  <span>{t('marketChart.seriesValue')}</span>
                  <span>{t('marketChart.lineWidth')}</span>
                  <span>{t('marketChart.lineColor')}</span>
                </div>
                <div className={styles.seriesStyleRows}>
                  {seriesDefinitions.map((seriesDefinition) => {
                    const seriesSetting = draftAppearance[seriesDefinition.key]
                    if (!seriesSetting) return null
                    const numericValue = seriesDefinition.numericSetting === 'period'
                      ? seriesSetting.period
                      : seriesSetting.value

                    return (
                      <div
                        className={styles.seriesStyleRow}
                        data-enabled={seriesSetting.enabled}
                        key={seriesDefinition.key}
                      >
                        <button
                          aria-pressed={seriesSetting.enabled}
                          className={styles.lineEnableButton}
                          onClick={() => updateAppearance(seriesDefinition.key, {
                            enabled: !seriesSetting.enabled,
                          })}
                          type="button"
                        >
                          <span aria-hidden="true" />
                          {t(seriesDefinition.labelKey)}
                        </button>
                        {seriesDefinition.numericSetting ? (
                          <input
                            aria-label={`${t(seriesDefinition.labelKey)} ${t('marketChart.seriesValue')}`}
                            disabled={!seriesSetting.enabled}
                            max={seriesDefinition.numericSetting === 'period' ? 200 : 100_000}
                            min={seriesDefinition.numericSetting === 'period' ? 1 : -100_000}
                            onChange={(event) => {
                              const value = event.currentTarget.valueAsNumber
                              if (!Number.isFinite(value)) return
                              updateAppearance(seriesDefinition.key, seriesDefinition.numericSetting === 'period'
                                ? { period: Math.min(200, Math.max(1, Math.round(value))) }
                                : { value })
                            }}
                            type="number"
                            value={numericValue}
                          />
                        ) : <span className={styles.seriesValuePlaceholder}>—</span>}
                        {seriesSetting.kind === 'line' ? (
                          <select
                            aria-label={`${t(seriesDefinition.labelKey)} ${t('marketChart.lineWidth')}`}
                            disabled={!seriesSetting.enabled}
                            onChange={(event) => updateAppearance(seriesDefinition.key, {
                              lineWidth: Number(event.currentTarget.value) as MarketMovingAverageLineWidth,
                            })}
                            value={seriesSetting.lineWidth}
                          >
                            {[1, 2, 3, 4].map((width) => (
                              <option key={width} value={width}>{width}px</option>
                            ))}
                          </select>
                        ) : <span className={styles.seriesValuePlaceholder}>—</span>}
                        <label className={styles.lineColorControl} data-disabled={!seriesSetting.enabled}>
                          <span style={{ backgroundColor: seriesSetting.color }} />
                          <input
                            aria-label={`${t(seriesDefinition.labelKey)} ${t('marketChart.lineColor')}`}
                            disabled={!seriesSetting.enabled}
                            onChange={(event) => updateAppearance(seriesDefinition.key, {
                              color: event.currentTarget.value,
                            })}
                            type="color"
                            value={seriesSetting.color}
                          />
                        </label>
                      </div>
                    )
                  })}
                </div>
              </section>
            ) : null}
          </div>
        )}
      </div>

      <footer className={styles.indicatorSettingsActions}>
        <button className={styles.settingsResetButton} onClick={resetSettings} type="button">{t('marketChart.settingsReset')}</button>
        <div>
          <button className={styles.settingsCancelButton} onClick={onClose} type="button">{t('marketChart.settingsCancel')}</button>
          <button
            className={styles.settingsApplyButton}
            disabled={(indicatorId === 'sma' && !hasEnabledMovingAverage) || !hasValidSettings}
            onClick={() => onApply(
              draftSettings,
              draftAppearance,
              indicatorId === 'sma' ? draftMovingAverageLines : null,
            )}
            type="button"
          >
            {t('marketChart.settingsApply')}
          </button>
        </div>
      </footer>
    </section>
    </div>, document.body,
  )
}
