import type { Locale } from '../../../shared/i18n/schema'
import type { JournalEpisode, JournalHiddenEpisodeCount } from '../api/tradingJournal.ts'

export type JournalEpisodeGroupBy = 'day' | 'week'

export type JournalEpisodeGroup = {
  key: string
  label: string
  episodes: JournalEpisode[]
}

export function groupJournalEpisodes(
  episodes: JournalEpisode[],
  groupBy: JournalEpisodeGroupBy,
  locale: Locale,
): JournalEpisodeGroup[] {
  const grouped = new Map<string, JournalEpisode[]>()
  episodes.forEach((episode) => {
    const key = journalEpisodeGroupKey(episode.openedAt, groupBy)
    grouped.set(key, [...(grouped.get(key) ?? []), episode])
  })
  return Array.from(grouped, ([key, values]) => ({
    key,
    label: journalEpisodeGroupLabel(key, locale),
    episodes: values,
  }))
}

export function journalEpisodeGroupKey(openedAt: string, groupBy: JournalEpisodeGroupBy) {
  const date = kstCalendarDate(openedAt)
  if (groupBy === 'week') date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7))
  return date.toISOString().slice(0, 10)
}

export function aggregateHiddenEpisodeCounts(
  counts: JournalHiddenEpisodeCount[],
  groupBy: JournalEpisodeGroupBy,
) {
  return counts.reduce<Map<string, number>>((result, item) => {
    const key = groupBy === 'day' ? item.date : weekKey(item.date)
    result.set(key, (result.get(key) ?? 0) + item.count)
    return result
  }, new Map())
}

export function journalEpisodeGroupRange(key: string, groupBy: JournalEpisodeGroupBy) {
  const fromEpochMs = Date.parse(`${key}T00:00:00+09:00`)
  return {
    fromEpochMs,
    toEpochMs: fromEpochMs + (groupBy === 'week' ? 7 : 1) * 86_400_000,
  }
}

function journalEpisodeGroupLabel(key: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${key}T00:00:00Z`))
}

function kstCalendarDate(value: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    day: '2-digit', month: '2-digit', timeZone: 'Asia/Seoul', year: 'numeric',
  }).formatToParts(new Date(value))
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)))
}

function weekKey(date: string) {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() - ((value.getUTCDay() + 6) % 7))
  return value.toISOString().slice(0, 10)
}
