
import { useEffect, useRef } from 'react'
import type {
  SearchEngineVersionControl,
  SearchPreferences,
} from '../../search/model'

import type { Translator } from '../../../shared/types'

import styles from './Workspace.module.css'

import { useCompactWorkspace } from '../model/useCompactWorkspace'

export function SearchPreferencePanel({
  engineVersions,
  preferences,
  setPreferences,
  t,
}: {
  engineVersions?: SearchEngineVersionControl
  preferences: SearchPreferences
  setPreferences: (preferences: SearchPreferences) => void
  t: Translator
}) {
  const isCompact = useCompactWorkspace()
  const panelRef = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    if (!isCompact) return
    const onPointerDown = (event: PointerEvent) => {
      const panel = panelRef.current
      if (panel?.open && event.target instanceof Node && !panel.contains(event.target)) panel.open = false
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const panel = panelRef.current
      if (event.key === 'Escape' && panel?.open) {
        panel.open = false
        panel.querySelector('summary')?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isCompact])
  const resultLimitSummary = formatMessage(t('workspace.preferences.resultLimit.summary'), {
    count: preferences.resultLimit,
  })
  const timeframeSummaryKey = {
    ANY_TIMEFRAME: 'workspace.preferences.timeframe.any.summary',
    EXACT_TIMEFRAME: 'workspace.preferences.timeframe.exact.summary',
    SAME_TIME_UNIT: 'workspace.preferences.timeframe.sameUnit.summary',
  } as const
  const symbolSummaryKey = {
    ANY_SYMBOL: 'workspace.preferences.symbol.any.summary',
    SAME_SYMBOL_ONLY: 'workspace.preferences.symbol.same.summary',
  } as const
  const assetClassSummaryKey = {
    ANY_ASSET_CLASS: 'workspace.preferences.assetClass.any.summary',
    SAME_ASSET_CLASS: 'workspace.preferences.assetClass.same.summary',
  } as const
  const instrumentTypeSummaryKey = {
    ANY: 'workspace.preferences.instrumentType.any.summary',
    SAME_INSTRUMENT_TYPE: 'workspace.preferences.instrumentType.same.summary',
  } as const
  const productFormSummaryKey = {
    ANY: 'workspace.preferences.productForm.any.summary',
    SAME_PRODUCT_FORM: 'workspace.preferences.productForm.same.summary',
  } as const
  return (
    <details className={styles.preferencePanel} ref={panelRef}>
      <summary className={styles.preferenceHeader} aria-label={isCompact ? t('workspace.preferences.title') : undefined}
        title={isCompact ? t('workspace.preferences.title') : undefined}>
        {isCompact ? (
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
            <path d="m9.5 3-.6 2.2-1.5.9-2.2-.6-2.5 4.3 1.6 1.6v1.7l-1.6 1.6 2.5 4.3 2.2-.6 1.5.9.6 2.2h5l.6-2.2 1.5-.9 2.2.6 2.5-4.3-1.6-1.6v-1.7l1.6-1.6-2.5-4.3-2.2.6-1.5-.9L14.5 3Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        ) : <><strong>{t('workspace.preferences.title')}</strong><span>{t('workspace.preferences.description')}</span></>}
      </summary>
      <div className={styles.preferenceGrid}>
        {engineVersions ? (
          <SearchEngineVersionPreference engineVersions={engineVersions} t={t} />
        ) : null}
        <PreferenceGroup
          description={t('workspace.preferences.resultLimit.description')}
          label={t('workspace.preferences.resultLimit')}
          name="resultLimit"
          onChange={(resultLimit) => setPreferences({ ...preferences, resultLimit })}
          options={[
            { label: '10', value: 10 },
            { label: '20', value: 20 },
            { label: '30', value: 30 },
          ]}
          summary={resultLimitSummary}
          value={preferences.resultLimit}
        />
        <PreferenceGroup
          description={t('workspace.preferences.timeframe.description')}
          label={t('workspace.preferences.timeframe')}
          name="timeframeMode"
          onChange={(timeframeMode) => setPreferences({ ...preferences, timeframeMode })}
          options={[
            { label: t('workspace.preferences.timeframe.exact'), value: 'EXACT_TIMEFRAME' },
            { label: t('workspace.preferences.timeframe.sameUnit'), value: 'SAME_TIME_UNIT' },
            { label: t('workspace.preferences.any'), value: 'ANY_TIMEFRAME' },
          ]}
          summary={t(timeframeSummaryKey[preferences.timeframeMode])}
          value={preferences.timeframeMode}
        />
        <PreferenceGroup
          description={t('workspace.preferences.symbol.description')}
          label={t('workspace.preferences.symbol')}
          name="symbolMode"
          onChange={(symbolMode) => setPreferences({ ...preferences, symbolMode })}
          options={[
            { label: t('workspace.preferences.symbol.same'), value: 'SAME_SYMBOL_ONLY' },
            { label: t('workspace.preferences.any'), value: 'ANY_SYMBOL' },
          ]}
          summary={t(symbolSummaryKey[preferences.symbolMode])}
          value={preferences.symbolMode}
        />
        <PreferenceGroup
          description={t('workspace.preferences.assetClass.description')}
          label={t('workspace.preferences.assetClass')}
          name="assetScope"
          onChange={(assetScope) => setPreferences({ ...preferences, assetScope })}
          options={[
            { label: t('workspace.preferences.assetClass.same'), value: 'SAME_ASSET_CLASS' },
            { label: t('workspace.preferences.any'), value: 'ANY_ASSET_CLASS' },
          ]}
          summary={t(assetClassSummaryKey[preferences.assetScope])}
          value={preferences.assetScope}
        />
        <PreferenceGroup
          description={t('workspace.preferences.productForm.description')}
          label={t('workspace.preferences.productForm')}
          name="productFormScope"
          onChange={(productFormScope) => setPreferences({ ...preferences, productFormScope })}
          options={[
            { label: t('workspace.preferences.productForm.same'), value: 'SAME_PRODUCT_FORM' },
            { label: t('workspace.preferences.any'), value: 'ANY' },
          ]}
          summary={t(productFormSummaryKey[preferences.productFormScope])}
          value={preferences.productFormScope}
        />
        <PreferenceGroup
          description={t('workspace.preferences.instrumentType.description')}
          label={t('workspace.preferences.instrumentType')}
          name="instrumentTypeScope"
          onChange={(instrumentTypeScope) => setPreferences({ ...preferences, instrumentTypeScope })}
          options={[
            { label: t('workspace.preferences.instrumentType.same'), value: 'SAME_INSTRUMENT_TYPE' },
            { label: t('workspace.preferences.any'), value: 'ANY' },
          ]}
          summary={t(instrumentTypeSummaryKey[preferences.instrumentTypeScope])}
          value={preferences.instrumentTypeScope}
        />
      </div>
    </details>
  )
}

function SearchEngineVersionPreference({
  engineVersions,
  t,
}: {
  engineVersions: SearchEngineVersionControl
  t: Translator
}) {
  if (engineVersions.status === 'idle' || engineVersions.status === 'loading') {
    return (
      <PreferenceStatus
        description={t('workspace.preferences.engineVersion.description')}
        label={t('workspace.preferences.engineVersion')}
        message={t('workspace.preferences.engineVersion.loading')}
      />
    )
  }

  if (engineVersions.status === 'error' || !engineVersions.catalog) {
    return (
      <PreferenceStatus
        actionLabel={t('workspace.preferences.engineVersion.retry')}
        description={t('workspace.preferences.engineVersion.description')}
        label={t('workspace.preferences.engineVersion')}
        message={t('workspace.preferences.engineVersion.loadError')}
        onAction={engineVersions.onReload}
      />
    )
  }

  const selectedVersion = engineVersions.selectedVersion ?? engineVersions.catalog.defaultVersion
  const selectedOption = engineVersions.catalog.versions.find(({ version }) => version === selectedVersion)
  const summary = [
    selectedOption?.displayName ?? selectedVersion,
    t(selectedOption?.selectable === false
      ? 'workspace.preferences.engineVersion.unavailableSummary'
      : 'workspace.preferences.engineVersion.selectedSummary'),
  ].join(' · ')

  return (
    <PreferenceGroup
      description={t('workspace.preferences.engineVersion.description')}
      label={t('workspace.preferences.engineVersion')}
      name="searchEngineVersion"
      onChange={engineVersions.onSelect}
      options={engineVersions.catalog.versions.map(({ displayName, selectable, version }) => ({
        disabled: !selectable,
        label: displayName,
        value: version,
      }))}
      summary={summary}
      value={selectedVersion}
    />
  )
}

function PreferenceStatus({
  actionLabel,
  description,
  label,
  message,
  onAction,
}: {
  actionLabel?: string
  description: string
  label: string
  message: string
  onAction?: () => void
}) {
  return (
    <fieldset className={styles.preferenceGroup}>
      <legend>
        <span>{label}</span>
        <button
          aria-label={description}
          className={styles.preferenceInfo}
          data-tooltip={description}
          type="button"
        >
          !
        </button>
      </legend>
      <small>{message}</small>
      {actionLabel && onAction ? (
        <button className={styles.preferenceRetry} onClick={onAction} type="button">
          {actionLabel}
        </button>
      ) : null}
    </fieldset>
  )
}

function PreferenceGroup<TValue extends number | string>({
  description,
  label,
  name,
  onChange,
  options,
  summary,
  value,
}: {
  description: string
  label: string
  name: string
  onChange: (value: TValue) => void
  options: Array<{ disabled?: boolean; label: string; value: TValue }>
  summary: string
  value: TValue
}) {
  return (
    <fieldset className={styles.preferenceGroup}>
      <legend>
        <span>{label}</span>
        <button
          aria-label={description}
          className={styles.preferenceInfo}
          data-tooltip={description}
          type="button"
        >
          !
        </button>
      </legend>
      <div className={styles.segmentedControl}>
        {options.map((option) => (
          <label
            className={
              [
                styles.segmentedOption,
                option.value === value ? styles.segmentedOptionActive : '',
                option.disabled ? styles.segmentedOptionDisabled : '',
              ].filter(Boolean).join(' ')
            }
            key={option.value}
          >
            <input
              checked={option.value === value}
              disabled={option.disabled}
              name={name}
              onChange={() => onChange(option.value)}
              type="radio"
              value={option.value}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      <small>{summary}</small>
    </fieldset>
  )
}

function formatMessage(template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (message, [key, value]) => message.replace(`{${key}}`, String(value)),
    template,
  )
}
