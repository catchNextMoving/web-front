import type { Translator } from '../../../shared/types'

export function formatJournalHoldingDuration(openedAt: string, closedAt: string | null, t: Translator): string {
  if (!closedAt) return '-'
  const elapsedMs = Date.parse(closedAt) - Date.parse(openedAt)
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return '-'

  if (elapsedMs >= 86_400_000) {
    const days = Math.round(elapsedMs / 86_400_000 * 10) / 10
    return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(days)}${t('journal.duration.day')}`
  }

  const totalSeconds = Math.floor(elapsedMs / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor(totalSeconds % 3600 / 60)
  const seconds = totalSeconds % 60
  if (hours) return `${hours}${t('journal.duration.hour')}${minutes ? ` ${minutes}${t('journal.duration.minute')}` : ''}`
  if (minutes) return `${minutes}${t('journal.duration.minute')}${seconds ? ` ${seconds}${t('journal.duration.second')}` : ''}`
  return `${seconds}${t('journal.duration.second')}`
}
