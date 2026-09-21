import type { Locale } from '../../../shared/i18n/schema'

const defaultPriceFractionDigits = 3
const significantDecimalDigits = 3
const maximumSupportedFractionDigits = 20

export function formatJournalPrice(value: number | null, locale: Locale) {
  if (value === null) return '—'

  return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    maximumFractionDigits: getPriceFractionDigits(value),
  }).format(value)
}

function getPriceFractionDigits(value: number) {
  const absoluteValue = Math.abs(value)
  if (absoluteValue === 0 || absoluteValue >= 0.1) return defaultPriceFractionDigits

  const fractionDigitsForSignificance = significantDecimalDigits - 1 - Math.floor(Math.log10(absoluteValue))
  return Math.min(maximumSupportedFractionDigits, Math.max(defaultPriceFractionDigits, fractionDigitsForSignificance))
}
