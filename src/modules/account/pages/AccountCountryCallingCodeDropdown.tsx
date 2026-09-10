import {
  type KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import {
  ACCOUNT_CALLING_CODE_OPTIONS,
  CUSTOM_CALLING_CODE,
} from './accountPhoneNumber'
import styles from './AccountProfileForm.module.css'

type AccountCountryCallingCodeDropdownProps = {
  disabled: boolean
  locale: Locale
  onChange: (value: string) => void
  t: Translator
  value: string
}

export function AccountCountryCallingCodeDropdown({
  disabled,
  locale,
  onChange,
  t,
  value,
}: AccountCountryCallingCodeDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [activeOptionIndex, setActiveOptionIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const listboxId = useId()
  const regionNames = useMemo(
    () => new Intl.DisplayNames(locale === 'en' ? ['en'] : ['ko'], { type: 'region' }),
    [locale],
  )
  const selectedOption = ACCOUNT_CALLING_CODE_OPTIONS.find(
    (option) => option.callingCode === value,
  )
  const selectedLabel = selectedOption
    ? callingCodeOptionLabel(selectedOption, regionNames)
    : t('account.phoneCountryCodeCustom')

  useEffect(() => {
    if (!isOpen) return

    function handleOutsidePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false)
    }

    document.addEventListener('pointerdown', handleOutsidePointerDown)
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown)
  }, [isOpen])

  useEffect(() => {
    if (isOpen) optionRefs.current[activeOptionIndex]?.focus()
  }, [activeOptionIndex, isOpen])

  function openMenu() {
    const selectedIndex = ACCOUNT_CALLING_CODE_OPTIONS.findIndex(
      (option) => option.callingCode === value,
    )
    setActiveOptionIndex(selectedIndex >= 0 ? selectedIndex : ACCOUNT_CALLING_CODE_OPTIONS.length)
    setIsOpen(true)
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape') {
      setIsOpen(false)
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openMenu()
    }
  }

  function handleOptionKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const optionCount = ACCOUNT_CALLING_CODE_OPTIONS.length + 1

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const direction = event.key === 'ArrowDown' ? 1 : -1
      setActiveOptionIndex((current) => (current + direction + optionCount) % optionCount)
      return
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      setActiveOptionIndex(event.key === 'Home' ? 0 : optionCount - 1)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      setIsOpen(false)
      triggerRef.current?.focus()
    }
  }

  function selectCallingCode(nextValue: string) {
    onChange(nextValue)
    setIsOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <div className={styles.callingCodeDropdown} ref={rootRef}>
      <button
        aria-controls={listboxId}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={t('account.phoneCountryCode')}
        className={styles.callingCodeTrigger}
        disabled={disabled}
        onClick={() => {
          if (isOpen) setIsOpen(false)
          else openMenu()
        }}
        onKeyDown={handleTriggerKeyDown}
        ref={triggerRef}
        role="combobox"
        type="button"
      >
        <span>{selectedLabel}</span>
        <span aria-hidden="true" className={styles.callingCodeChevron}>⌄</span>
      </button>

      {isOpen ? (
        <div className={styles.callingCodeMenu} id={listboxId} role="listbox">
          {ACCOUNT_CALLING_CODE_OPTIONS.map((option, index) => (
            <button
              aria-selected={option.callingCode === value}
              className={styles.callingCodeOption}
              key={option.callingCode}
              onClick={() => selectCallingCode(option.callingCode)}
              onFocus={() => setActiveOptionIndex(index)}
              onKeyDown={handleOptionKeyDown}
              ref={(element) => { optionRefs.current[index] = element }}
              role="option"
              type="button"
            >
              {callingCodeOptionLabel(option, regionNames)}
            </button>
          ))}
          <button
            aria-selected={value === CUSTOM_CALLING_CODE}
            className={styles.callingCodeOption}
            onClick={() => selectCallingCode(CUSTOM_CALLING_CODE)}
            onFocus={() => setActiveOptionIndex(ACCOUNT_CALLING_CODE_OPTIONS.length)}
            onKeyDown={handleOptionKeyDown}
            ref={(element) => {
              optionRefs.current[ACCOUNT_CALLING_CODE_OPTIONS.length] = element
            }}
            role="option"
            type="button"
          >
            {t('account.phoneCountryCodeCustom')}
          </button>
        </div>
      ) : null}
    </div>
  )
}

function callingCodeOptionLabel(
  option: (typeof ACCOUNT_CALLING_CODE_OPTIONS)[number],
  regionNames: Intl.DisplayNames,
) {
  const regions = option.regions.map((region) => regionNames.of(region) ?? region).join(' / ')
  return `${regions} (${option.callingCode})`
}
