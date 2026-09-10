import { parsePhoneNumberFromString } from 'libphonenumber-js'
import type { Locale } from '../../../shared/i18n/schema'

export const CUSTOM_CALLING_CODE = 'custom'
export const ACCOUNT_CALLING_CODE_OPTIONS = [
  { callingCode: '+82', regions: ['KR'] },
  { callingCode: '+1', regions: ['US', 'CA'] },
  { callingCode: '+81', regions: ['JP'] },
  { callingCode: '+86', regions: ['CN'] },
  { callingCode: '+44', regions: ['GB'] },
  { callingCode: '+61', regions: ['AU'] },
  { callingCode: '+64', regions: ['NZ'] },
  { callingCode: '+65', regions: ['SG'] },
  { callingCode: '+852', regions: ['HK'] },
  { callingCode: '+886', regions: ['TW'] },
  { callingCode: '+49', regions: ['DE'] },
  { callingCode: '+33', regions: ['FR'] },
  { callingCode: '+39', regions: ['IT'] },
  { callingCode: '+34', regions: ['ES'] },
  { callingCode: '+31', regions: ['NL'] },
  { callingCode: '+41', regions: ['CH'] },
  { callingCode: '+91', regions: ['IN'] },
  { callingCode: '+84', regions: ['VN'] },
  { callingCode: '+66', regions: ['TH'] },
  { callingCode: '+63', regions: ['PH'] },
  { callingCode: '+62', regions: ['ID'] },
  { callingCode: '+60', regions: ['MY'] },
] as const

export type PhoneDraft = {
  countryCallingCode: string
  nationalNumber: string
}

export function splitPhoneNumber(
  value: string | null | undefined,
  locale: Locale,
): PhoneDraft {
  const normalized = normalizePhoneNumber(value ?? '')
  if (!normalized) {
    return {
      countryCallingCode: locale === 'ko' ? '+82' : '+1',
      nationalNumber: value?.trim() ?? '',
    }
  }

  const parsedPhoneNumber = parsePhoneNumberFromString(normalized)
  const countryCallingCode = parsedPhoneNumber ? `+${parsedPhoneNumber.countryCallingCode}` : ''
  const matchedOption = ACCOUNT_CALLING_CODE_OPTIONS.find(
    (option) => option.callingCode === countryCallingCode,
  )

  if (!matchedOption) {
    return { countryCallingCode: CUSTOM_CALLING_CODE, nationalNumber: normalized }
  }

  return {
    countryCallingCode: matchedOption.callingCode,
    nationalNumber: displayNationalNumber(
      parsedPhoneNumber?.nationalNumber ?? '',
      matchedOption.callingCode,
    ),
  }
}

export function composePhoneNumber({ countryCallingCode, nationalNumber }: PhoneDraft) {
  const trimmedNumber = nationalNumber.trim()
  if (countryCallingCode === CUSTOM_CALLING_CODE) return trimmedNumber

  const numberWithoutDomesticPrefix = countryCallingCode === '+82'
    ? trimmedNumber.replace(/^0/, '')
    : trimmedNumber
  return numberWithoutDomesticPrefix ? `${countryCallingCode} ${numberWithoutDomesticPrefix}` : ''
}

export function sanitizePhoneInput(value: string, allowLeadingPlus: boolean) {
  const digits = value.replace(/[^0-9]/g, '')
  return allowLeadingPlus && value.trimStart().startsWith('+') ? `+${digits}` : digits
}

export function normalizePhoneNumber(value: string) {
  const normalized = value.trim()
  if (!normalized) return null

  const parsedPhoneNumber = parsePhoneNumberFromString(normalized, 'KR')
  return parsedPhoneNumber?.isValid() ? parsedPhoneNumber.number : null
}

function displayNationalNumber(value: string, countryCallingCode: string) {
  return countryCallingCode === '+82' && value ? `0${value}` : value
}
