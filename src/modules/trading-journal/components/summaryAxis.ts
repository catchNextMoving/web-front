import type { Locale } from '../../../shared/i18n/schema'

export function createSummaryAxis(values: number[]) {
  const dataMin = Math.min(...values, 0)
  const dataMax = Math.max(...values, 0)
  const dataRange = dataMax - dataMin
  const step = niceAmountStep(dataRange || Math.max(Math.abs(dataMin), Math.abs(dataMax)) || 1)
  let min = Math.floor(dataMin / step) * step
  let max = Math.ceil(dataMax / step) * step
  if (min === max) {
    min -= step
    max += step
  }
  const ticks: number[] = []
  for (let value = min; value <= max + step / 2; value += step) {
    ticks.push(Math.abs(value) < step / 1_000 ? 0 : Number(value.toPrecision(12)))
  }
  return { min, max, step, ticks }
}

export function formatSummaryAxisAmount(value: number, locale: Locale) {
  const absolute = Math.abs(value)
  const maximumFractionDigits = absolute > 0 && absolute < 1 ? 4 : 2
  return `${new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    maximumFractionDigits,
    signDisplay: value === 0 ? 'auto' : 'always',
  }).format(value)} USDT`
}

function niceAmountStep(range: number) {
  const raw = range / 4
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const normalized = raw / magnitude
  const multiplier = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10
  return multiplier * magnitude
}
