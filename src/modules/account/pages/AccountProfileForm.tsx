import { type FormEvent, useState } from 'react'
import type { Locale } from '../../../shared/i18n/schema'
import {
  AuthApiError,
  NICKNAME_MAX_LENGTH,
  type AuthUser,
  type UpdateMyProfileInput,
} from '../../auth/api'
import type { Translator } from '../../../shared/types'
import { AccountCountryCallingCodeDropdown } from './AccountCountryCallingCodeDropdown'
import {
  composePhoneNumber,
  CUSTOM_CALLING_CODE,
  normalizePhoneNumber,
  sanitizePhoneInput,
  splitPhoneNumber,
} from './accountPhoneNumber'
import styles from './AccountProfileForm.module.css'

type AccountProfileFormProps = {
  locale: Locale
  onProfileUpdate: (input: UpdateMyProfileInput) => Promise<AuthUser>
  showToast: (message: string, tone?: 'error' | 'info' | 'success') => void
  t: Translator
  user: AuthUser
}

type ProfileFormError = {
  field: 'nickname' | 'phoneNumber' | null
  message: string
}

export function AccountProfileForm({
  locale,
  onProfileUpdate,
  showToast,
  t,
  user,
}: AccountProfileFormProps) {
  const [nickname, setNickname] = useState(user.nickname ?? '')
  const [phoneDraft, setPhoneDraft] = useState(() => splitPhoneNumber(user.phoneNumber, locale))
  const [nicknameAvailableAt, setNicknameAvailableAt] = useState(
    user.nicknameChangeAvailableAt ?? null,
  )
  const [formError, setFormError] = useState<ProfileFormError | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const normalizedNickname = normalizeNickname(nickname)
  const composedPhoneNumber = composePhoneNumber(phoneDraft)
  const normalizedPhoneNumber = normalizePhoneNumber(composedPhoneNumber)
  const currentPhoneNumber = normalizePhoneNumber(user.phoneNumber ?? '')
  const nicknameLength = [...normalizedNickname].length
  const nicknameChangeLocked = isFutureDate(nicknameAvailableAt)
  const nicknameChanged = normalizedNickname !== (user.nickname ?? '')
  const phoneNumberChanged = normalizedPhoneNumber !== currentPhoneNumber
    || (composedPhoneNumber.trim() === '' && Boolean(user.phoneNumber))
  const canSubmit = !isSubmitting && (
    (nicknameChanged && !nicknameChangeLocked) || phoneNumberChanged
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input: UpdateMyProfileInput = {}

    if (nicknameChanged && !nicknameChangeLocked) {
      if (nicknameLength === 0) {
        setFormError({ field: 'nickname', message: t('account.nicknameRequired') })
        return
      }
      if (nicknameLength > NICKNAME_MAX_LENGTH) {
        setFormError({ field: 'nickname', message: t('account.nicknameTooLong') })
        return
      }
      input.nickname = normalizedNickname
    }

    if (phoneNumberChanged) {
      if (!composedPhoneNumber.trim()) {
        setFormError({ field: 'phoneNumber', message: t('account.phoneNumberRequired') })
        return
      }
      if (!normalizedPhoneNumber) {
        setFormError({ field: 'phoneNumber', message: t('account.phoneNumberInvalid') })
        return
      }
      input.phoneNumber = normalizedPhoneNumber
    }

    if (!input.nickname && !input.phoneNumber) return

    setFormError(null)
    setIsSubmitting(true)

    try {
      const updatedUser = await onProfileUpdate(input)
      setNickname(updatedUser.nickname ?? '')
      setPhoneDraft(splitPhoneNumber(updatedUser.phoneNumber, locale))
      setNicknameAvailableAt(updatedUser.nicknameChangeAvailableAt ?? null)
      showToast(t('account.profileSaveSuccess'), 'success')
    } catch (error) {
      const nextError = profileFormError(error, locale, t)
      setFormError(nextError)

      if (error instanceof AuthApiError && error.code === 'NICKNAME_CHANGE_COOLDOWN') {
        const availableAt = error.details?.availableAt
        if (typeof availableAt === 'string') setNicknameAvailableAt(availableAt)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleCallingCodeChange(countryCallingCode: string) {
    setPhoneDraft((current) => {
      if (countryCallingCode === CUSTOM_CALLING_CODE) {
        return {
          countryCallingCode,
          nationalNumber: composePhoneNumber(current),
        }
      }

      if (current.countryCallingCode !== CUSTOM_CALLING_CODE) {
        return { ...current, countryCallingCode }
      }

      const normalized = normalizePhoneNumber(current.nationalNumber)
      const splitNumber = normalized ? splitPhoneNumber(normalized, locale) : null
      const nationalNumber = splitNumber?.countryCallingCode === countryCallingCode
        ? splitNumber.nationalNumber
        : ''
      return { countryCallingCode, nationalNumber }
    })
    setFormError(null)
  }

  const nicknameHint = nicknameChangeLocked && nicknameAvailableAt
    ? t('account.nicknameAvailableAt').replace(
      '{date}',
      formatProfileDateTime(nicknameAvailableAt, locale),
    )
    : t('account.nicknameHint')

  return (
    <form className={styles.profileForm} onSubmit={handleSubmit}>
      <dl className={styles.profileList}>
        <div className={styles.profileRow}>
          <dt>{t('account.tier')}</dt>
          <dd>{t(user.accountTier === 'PAID' ? 'account.tier.paid' : 'account.tier.free')}</dd>
        </div>
        <div className={styles.profileRow}>
          <dt>{t('account.name')}</dt>
          <dd>{user.name}</dd>
        </div>

        <div className={styles.profileRow}>
          <dt>{t('account.email')}</dt>
          <dd>{user.email}</dd>
        </div>

        <div className={`${styles.profileRow} ${styles.profileEditableStart}`}>
          <dt><label htmlFor="account-nickname">{t('account.nickname')}</label></dt>
          <dd>
            <input
              aria-describedby="account-nickname-hint account-nickname-error"
              aria-invalid={formError?.field === 'nickname'}
              autoComplete="nickname"
              disabled={isSubmitting || nicknameChangeLocked}
              id="account-nickname"
              onChange={(event) => {
                setNickname(event.target.value)
                setFormError(null)
              }}
              placeholder={t('account.nicknamePlaceholder')}
              type="text"
              value={nickname}
            />
            <div className={styles.profileFieldMeta}>
              <small id="account-nickname-hint">{nicknameHint}</small>
              <small className={nicknameLength > NICKNAME_MAX_LENGTH ? styles.invalidCount : undefined}>
                {nicknameLength}/{NICKNAME_MAX_LENGTH}
              </small>
            </div>
            <ProfileFieldError error={formError} field="nickname" id="account-nickname-error" />
          </dd>
        </div>

        <div className={styles.profileRow}>
          <dt><label htmlFor="account-phone-number">{t('account.phoneNumber')}</label></dt>
          <dd>
            <div className={styles.phoneInputGroup}>
              <AccountCountryCallingCodeDropdown
                disabled={isSubmitting}
                locale={locale}
                onChange={handleCallingCodeChange}
                t={t}
                value={phoneDraft.countryCallingCode}
              />
              <input
                aria-describedby="account-phone-number-hint account-phone-number-error"
                aria-invalid={formError?.field === 'phoneNumber'}
                autoComplete="tel-national"
                disabled={isSubmitting}
                id="account-phone-number"
                inputMode={phoneDraft.countryCallingCode === CUSTOM_CALLING_CODE ? 'tel' : 'numeric'}
                onChange={(event) => {
                  setPhoneDraft((current) => ({
                    ...current,
                    nationalNumber: sanitizePhoneInput(
                      event.target.value,
                      current.countryCallingCode === CUSTOM_CALLING_CODE,
                    ),
                  }))
                  setFormError(null)
                }}
                pattern={phoneDraft.countryCallingCode === CUSTOM_CALLING_CODE ? '^\\+?[0-9]*$' : '^[0-9]*$'}
                placeholder={t(
                  phoneDraft.countryCallingCode === CUSTOM_CALLING_CODE
                    ? 'account.phoneNumberInternationalPlaceholder'
                    : 'account.phoneNumberPlaceholder',
                )}
                type="tel"
                value={phoneDraft.nationalNumber}
              />
            </div>
            <small id="account-phone-number-hint">{t('account.phoneNumberHint')}</small>
            <ProfileFieldError error={formError} field="phoneNumber" id="account-phone-number-error" />
          </dd>
        </div>
      </dl>

      {formError?.field === null ? (
        <p className={styles.profileFormError} role="alert">{formError.message}</p>
      ) : null}

      <div className={styles.profileActions}>
        <button className={styles.profileSaveButton} disabled={!canSubmit} type="submit">
          {t(isSubmitting ? 'account.profileSaving' : 'account.profileSave')}
        </button>
      </div>
    </form>
  )
}

function ProfileFieldError({
  error,
  field,
  id,
}: {
  error: ProfileFormError | null
  field: Exclude<ProfileFormError['field'], null>
  id: string
}) {
  return (
    <span className={styles.profileFormError} id={id} role={error?.field === field ? 'alert' : undefined}>
      {error?.field === field ? error.message : null}
    </span>
  )
}

function profileFormError(
  error: unknown,
  locale: Locale,
  t: Translator,
): ProfileFormError {
  if (!(error instanceof AuthApiError)) {
    return { field: null, message: t('account.profileSaveError') }
  }

  if (error.code === 'NICKNAME_ALREADY_EXISTS') {
    return { field: 'nickname', message: t('account.nicknameAlreadyExists') }
  }
  if (error.code === 'NICKNAME_CHANGE_COOLDOWN') {
    const availableAt = error.details?.availableAt
    const message = typeof availableAt === 'string'
      ? t('account.nicknameAvailableAt').replace(
        '{date}',
        formatProfileDateTime(availableAt, locale),
      )
      : t('account.nicknameCooldown')
    return { field: 'nickname', message }
  }
  if (error.code === 'INVALID_PROFILE_REQUEST') {
    return error.details?.parameter === 'phoneNumber'
      ? { field: 'phoneNumber', message: t('account.phoneNumberInvalid') }
      : { field: 'nickname', message: t('account.nicknameInvalid') }
  }

  return { field: null, message: t('account.profileSaveError') }
}

function normalizeNickname(nickname: string) {
  return nickname.replace(/\s+/g, ' ').trim()
}

function isFutureDate(value: string | null) {
  if (!value) return false
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) && timestamp > Date.now()
}

function formatProfileDateTime(value: string, locale: Locale) {
  try {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'ko-KR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  } catch {
    return value
  }
}
