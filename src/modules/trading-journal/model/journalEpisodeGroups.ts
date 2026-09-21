import type { Locale } from '../../../shared/i18n/schema'
import type { JournalEpisode, JournalHiddenEpisodeCount } from '../api/tradingJournal.ts'
import { calendarDateKeyInTimeZone, calendarDateToEpochMs, shiftCalendarDate } from './journalTimeZone.ts'

export type JournalEpisodeGroupBy = 'day' | 'week'
export type JournalHiddenGroupScope = 'all' | 'newest' | 'oldest' | 'between'

export type JournalEpisodeGroup = {
  key: string
  label: string
  episodes: JournalEpisode[]
  hiddenCount: number
}

export function groupJournalEpisodes(
  episodes: JournalEpisode[],
  groupBy: JournalEpisodeGroupBy,
  locale: Locale,
  timeZone: string,
): JournalEpisodeGroup[] {
  const grouped = new Map<string, JournalEpisode[]>()
  episodes.forEach((episode) => {
    const key = journalEpisodeGroupKey(episode.openedAt, groupBy, timeZone)
    grouped.set(key, [...(grouped.get(key) ?? []), episode])
  })
  return Array.from(grouped, ([key, values]) => ({
    key,
    label: journalEpisodeGroupLabel(key, locale),
    episodes: values,
    hiddenCount: 0,
  }))
}

export function groupsWithHiddenCounts(
  episodes: JournalEpisode[],
  counts: JournalHiddenEpisodeCount[],
  groupBy: JournalEpisodeGroupBy,
  locale: Locale,
  timeZone: string,
  hiddenGroupScope: JournalHiddenGroupScope,
) {
  const visibleGroups = groupJournalEpisodes(episodes, groupBy, locale, timeZone)
  const visibleByKey = new Map(visibleGroups.map((group) => [group.key, group]))
  const hiddenByKey = aggregateHiddenEpisodeCounts(counts, groupBy)
  const visibleKeys = visibleGroups.map((group) => group.key).sort((left, right) => right.localeCompare(left))
  const oldestVisibleKey = visibleKeys.at(-1)
  const newestVisibleKey = visibleKeys[0]
  const hiddenKeys = Array.from(hiddenByKey.keys()).filter((key) => isOwnedHiddenGroup(
    key, oldestVisibleKey, newestVisibleKey, hiddenGroupScope,
  ))
  const keys = Array.from(new Set([...visibleKeys, ...hiddenKeys])).sort((left, right) => right.localeCompare(left))
  return keys.map((key) => ({
    episodes: visibleByKey.get(key)?.episodes ?? [],
    hiddenCount: hiddenByKey.get(key) ?? 0,
    key,
    label: journalEpisodeGroupLabel(key, locale),
  }))
}

function isOwnedHiddenGroup(
  key: string,
  oldestVisibleKey: string | undefined,
  newestVisibleKey: string | undefined,
  scope: JournalHiddenGroupScope,
) {
  if (scope === 'all') return true
  if (!oldestVisibleKey || !newestVisibleKey) return false
  if (scope === 'newest') return key >= oldestVisibleKey
  if (scope === 'oldest') return key <= newestVisibleKey
  return key >= oldestVisibleKey && key <= newestVisibleKey
}

export function journalEpisodeGroupKey(openedAt: string, groupBy: JournalEpisodeGroupBy, timeZone: string) {
  const date = new Date(`${calendarDateKeyInTimeZone(openedAt, timeZone)}T00:00:00Z`)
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

export function journalEpisodeGroupRange(key: string, groupBy: JournalEpisodeGroupBy, timeZone: string) {
  const endKey = shiftCalendarDate(key, groupBy === 'week' ? 7 : 1)
  return {
    fromEpochMs: calendarDateToEpochMs(key, timeZone),
    toEpochMs: calendarDateToEpochMs(endKey, timeZone),
  }
}

function journalEpisodeGroupLabel(key: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${key}T00:00:00Z`))
}

function weekKey(date: string) {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() - ((value.getUTCDay() + 6) % 7))
  return value.toISOString().slice(0, 10)
}
