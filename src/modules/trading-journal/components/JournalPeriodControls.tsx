import { useState, type FormEvent } from 'react'
import type { Translator } from '../../../shared/types'
import {
  createPresetJournalPeriod,
  journalPeriodPresets,
  validateJournalPeriod,
  type JournalPeriod,
  type JournalPeriodPreset,
} from '../model/journalPeriod.ts'
import styles from './TradingJournal.module.css'

export function JournalPeriodControls({ onApply, period, t }: {
  onApply: (period: JournalPeriod) => void
  period: JournalPeriod
  t: Translator
}) {
  const [from, setFrom] = useState(period.from)
  const [to, setTo] = useState(period.to)
  const [validation, setValidation] = useState<'valid' | 'invalid' | 'too-long'>('valid')

  function applyPreset(preset: JournalPeriodPreset) {
    onApply(createPresetJournalPeriod(preset))
  }

  function applyCustom(event: FormEvent) {
    event.preventDefault()
    const nextValidation = validateJournalPeriod(from, to)
    setValidation(nextValidation)
    if (nextValidation === 'valid') onApply({ from, preset: 'custom', to })
  }

  return (
    <section className={styles.periodPanel} aria-labelledby="journal-period-title">
      <div className={styles.periodHeading}>
        <div>
          <p className={styles.eyebrow}>{t('journal.period.eyebrow')}</p>
          <h2 id="journal-period-title">{t('journal.period.title')}</h2>
          <p>{t('journal.period.description')}</p>
        </div>
        <div className={styles.activePeriod} aria-live="polite">
          <span>{t('journal.period.active')}</span>
          <strong>{period.from} – {period.to}</strong>
          <small>{t('journal.period.inclusive')}</small>
        </div>
      </div>
      <div aria-label={t('journal.period.presets')} className={styles.periodPresets} role="group">
        {journalPeriodPresets.map((preset) => (
          <button
            aria-pressed={period.preset === preset}
            key={preset}
            onClick={() => applyPreset(preset)}
            type="button"
          >
            {t(`journal.period.preset.${preset}`)}
          </button>
        ))}
      </div>
      <form className={styles.customPeriodForm} onSubmit={applyCustom}>
        <label className={styles.field}>
          <span>{t('journal.period.from')}</span>
          <input onChange={(event) => setFrom(event.target.value)} required type="date" value={from} />
        </label>
        <span aria-hidden="true" className={styles.periodArrow}>→</span>
        <label className={styles.field}>
          <span>{t('journal.period.to')}</span>
          <input onChange={(event) => setTo(event.target.value)} required type="date" value={to} />
        </label>
        <button className={styles.secondaryButton} type="submit">{t('journal.period.apply')}</button>
        {validation !== 'valid' ? (
          <p className={styles.periodError} role="alert">
            {t(validation === 'too-long' ? 'journal.period.tooLong' : 'journal.period.invalid')}
          </p>
        ) : null}
      </form>
      <div className={styles.periodContext}>
        <p><strong>{t('journal.tab.episodes')}</strong><span>{t('journal.period.episodesBasis')}</span></p>
        <p><strong>{t('journal.tab.ledger')}</strong><span>{t('journal.period.ledgerBasis')}</span></p>
        <p><strong>{t('journal.summary.title')}</strong><span>{t('journal.period.summaryBasis')}</span></p>
      </div>
    </section>
  )
}
