import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  adminBatchManualMarketTypes,
  adminBatchManualSourceIntervals,
  adminBatchManualSymbolSelectionModes,
  type AdminBatchManualSubmission,
  type AdminBatchManualRequestSummary,
} from '../api/adminBatch'
import type { Translator } from '../../../../shared/types'
import {
  getCurrentUtcDay,
  getPreviousUtcMonth,
  validateMonthlyDraft,
  getGeneratedIntervals,
  getYesterdayInUtc,
  MANUAL_REASON_MAX_LENGTH,
  normalizeManualSymbols,
  validateManualDraft,
  type AdminBatchManualDraft,
  type AdminBatchManualValidationError,
} from '../model/adminBatchManual'
import styles from './AdminBatchManualExecution.module.css'

export function ManualExecutionForm({
  createRequest,
  periodType = 'DAILY',
  createdRequestId,
  submitError,
  submitUncertain = false,
  submitting,
  t,
}: {
  periodType?: 'DAILY' | 'MONTHLY'
  createRequest: (input: AdminBatchManualSubmission) => Promise<AdminBatchManualRequestSummary | null>
  createdRequestId: number | null
  submitUncertain?: boolean
  submitError: string | null
  submitting: boolean
  t: Translator
}) {
  const [draft, setDraft] = useState<AdminBatchManualDraft>(() => ({
    marketTypes: [...adminBatchManualMarketTypes],
    reason: '',
    sourceIntervals: [...adminBatchManualSourceIntervals],
    symbolSelectionMode: periodType === 'MONTHLY' ? 'EXPLICIT' : 'ALL',
    symbolsInput: '',
    targetDay: getYesterdayInUtc(),
  }))
  const monthly = periodType === 'MONTHLY'
  const [targetMonth, setTargetMonth] = useState(getPreviousUtcMonth)
  const currentUtcDay = getCurrentUtcDay()
  const symbols = useMemo(() => normalizeManualSymbols(draft.symbolsInput), [draft.symbolsInput])
  const generatedIntervals = useMemo(
    () => getGeneratedIntervals(draft.sourceIntervals),
    [draft.sourceIntervals],
  )
  const validationError = monthly ? validateMonthlyDraft(draft, targetMonth) : validateManualDraft(draft, currentUtcDay)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting || validationError) {
      return
    }
    await createRequest({
      marketTypes: draft.marketTypes,
      reason: draft.reason.trim() || null,
      ...(monthly ? { targetMonth } : { sourceIntervals: draft.sourceIntervals, targetDay: draft.targetDay }),
      symbolSelectionMode: draft.symbolSelectionMode,
      symbols: draft.symbolSelectionMode === 'ALL' ? [] : symbols,
    })
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <fieldset disabled={submitting}>
        <legend>{t('adminBatch.manualConditions')}</legend>
        <label className={styles.field}>
          <span>{t(monthly ? 'adminMonthly.targetMonth' : 'adminBatch.manualTargetDay')}</span>
          <input
            max={monthly ? getPreviousUtcMonth() : getYesterdayInUtc()}
            onChange={(event) => monthly ? setTargetMonth(event.target.value) : setDraft((current) => ({ ...current, targetDay: event.target.value }))}
            required
            type={monthly ? 'month' : 'date'}
            value={monthly ? targetMonth : draft.targetDay}
          />
          <small>{t(monthly ? 'adminMonthly.targetHint' : 'adminBatch.manualTargetDayHint')}</small>
        </label>

        <ChoiceGroup label={t('adminBatch.manualMarkets')}>
          {adminBatchManualMarketTypes.map((market) => (
            <Choice
              checked={draft.marketTypes.includes(market)}
              key={market}
              label={market === 'SPOT' ? t('adminBatch.marketSpot') : t('adminBatch.marketUsdM')}
              onChange={() => setDraft((current) => ({
                ...current,
                marketTypes: toggleChoice(current.marketTypes, market),
              }))}
            />
          ))}
        </ChoiceGroup>

        {monthly ? <p className={styles.message}>{t('adminMonthly.fixedIntervals')}</p> : <ChoiceGroup label={t('adminBatch.manualSourceIntervals')}>
          {adminBatchManualSourceIntervals.map((interval) => (
            <Choice
              checked={draft.sourceIntervals.includes(interval)}
              key={interval}
              label={`${interval} → ${getGeneratedIntervals([interval]).join(', ')}`}
              onChange={() => setDraft((current) => ({
                ...current,
                sourceIntervals: toggleChoice(current.sourceIntervals, interval),
              }))}
            />
          ))}
        </ChoiceGroup>}

        <ChoiceGroup label={t('adminBatch.manualSymbolSelectionMode')}>
          {adminBatchManualSymbolSelectionModes.map((mode) => (
            <ModeChoice
              checked={draft.symbolSelectionMode === mode}
              key={mode}
              label={mode === 'ALL'
                ? t('adminBatch.manualAllSymbols')
                : t('adminBatch.manualExplicitSymbols')}
              onChange={() => setDraft((current) => ({
                ...current,
                symbolSelectionMode: mode,
              }))}
            />
          ))}
        </ChoiceGroup>

        <label className={styles.field}>
          <span>{t('adminBatch.manualSymbols')}</span>
          <textarea
            onChange={(event) => setDraft((current) => ({ ...current, symbolsInput: event.target.value }))}
            placeholder={t('adminBatch.manualSymbolsPlaceholder')}
            required={draft.symbolSelectionMode === 'EXPLICIT'}
            rows={3}
            disabled={draft.symbolSelectionMode === 'ALL'}
            value={draft.symbolsInput}
          />
          <small>{t('adminBatch.manualSymbolsHint')}</small>
        </label>

        <label className={styles.field}>
          <span>{t('adminBatch.manualReason')}</span>
          <textarea
            maxLength={MANUAL_REASON_MAX_LENGTH}
            onChange={(event) => setDraft((current) => ({ ...current, reason: event.target.value }))}
            placeholder={t('adminBatch.manualReasonPlaceholder')}
            rows={2}
            value={draft.reason}
          />
          <small>{draft.reason.length} / {MANUAL_REASON_MAX_LENGTH}</small>
        </label>
      </fieldset>

      {draft.symbolSelectionMode === 'ALL' ? (
        <p className={styles.scopeWarning} role="alert">
          <strong>{t('adminBatch.manualAllSymbolsWarningTitle')}</strong>
          {t(monthly ? 'adminMonthly.allWarning' : 'adminBatch.manualAllSymbolsWarning')}
        </p>
      ) : null}

      <section className={styles.preview} aria-live="polite">
        <h4>{t('adminBatch.manualPreview')}</h4>
        <dl>
          <PreviewItem label={t(monthly ? 'adminMonthly.targetMonth' : 'adminBatch.manualTargetDay')} value={(monthly ? targetMonth : draft.targetDay) || t('adminBatch.noValue')} />
          <PreviewItem label={t('adminBatch.manualMarkets')} value={draft.marketTypes.join(', ') || t('adminBatch.noValue')} />
          <PreviewItem
            label={t('adminBatch.manualSymbolSelectionMode')}
            value={draft.symbolSelectionMode === 'ALL'
              ? t('adminBatch.manualAllSymbols')
              : t('adminBatch.manualExplicitSymbols')}
          />
          <PreviewItem
            label={t('adminBatch.manualSymbols')}
            value={draft.symbolSelectionMode === 'ALL'
              ? t('adminBatch.manualAllSelectedMarketSymbols')
              : symbols.join(', ') || t('adminBatch.noValue')}
          />
          <PreviewItem label={t('adminBatch.generatedIntervals')} value={generatedIntervals.join(', ') || t('adminBatch.noValue')} />
        </dl>
      </section>

      {validationError ? <p className={styles.validation}>{validationMessage(validationError, t)}</p> : null}
      {submitError ? <p className={styles.error} role="alert">{submitError}{submitUncertain ? <><br />{t('adminMonthly.uncertainRequest')}</> : null}</p> : null}
      {createdRequestId !== null ? (
        <p className={styles.success} role="status">
          {t('adminBatch.manualRequestAccepted')} #{createdRequestId}
        </p>
      ) : null}
      <button className={styles.submit} disabled={submitting || validationError !== null} type="submit">
        {submitting ? t('adminBatch.manualSubmitting') : t(monthly ? 'adminMonthly.submit' : 'adminBatch.manualSubmit')}
      </button>
    </form>
  )
}

function ChoiceGroup({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className={styles.choiceGroup}>
      <span>{label}</span>
      <div>{children}</div>
    </div>
  )
}

function Choice({ checked, label, onChange }: { checked: boolean; label: string; onChange: () => void }) {
  return (
    <label className={styles.choice}>
      <input checked={checked} onChange={onChange} type="checkbox" />
      <span>{label}</span>
    </label>
  )
}

function ModeChoice({ checked, label, onChange }: { checked: boolean; label: string; onChange: () => void }) {
  return (
    <label className={styles.choice}>
      <input checked={checked} name="manual-symbol-selection-mode" onChange={onChange} type="radio" />
      <span>{label}</span>
    </label>
  )
}

function PreviewItem({ label, value }: { label: string; value: string }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>
}

function toggleChoice<T>(values: T[], value: T) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value]
}

function validationMessage(error: AdminBatchManualValidationError, t: Translator) {
  const keys = {
    TARGET_MONTH_REQUIRED: 'adminMonthly.monthRequired',
    TARGET_MONTH_INVALID: 'adminMonthly.monthInvalid',
    TARGET_DAY_REQUIRED: 'adminBatch.manualValidationTargetRequired',
    TARGET_DAY_INVALID: 'adminBatch.manualValidationTargetInvalid',
    MARKET_REQUIRED: 'adminBatch.manualValidationMarketRequired',
    SOURCE_INTERVAL_REQUIRED: 'adminBatch.manualValidationIntervalRequired',
    SYMBOL_REQUIRED: 'adminBatch.manualValidationSymbolRequired',
    SYMBOL_INVALID: 'adminBatch.manualValidationSymbolInvalid',
    REASON_TOO_LONG: 'adminBatch.manualValidationReasonTooLong',
  } as const
  return t(keys[error])
}
