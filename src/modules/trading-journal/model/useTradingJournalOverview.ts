import { useCallback, useState } from 'react'
import type { JournalEpisodeFilters, JournalLedgerFilters, JournalWalletFilters } from '../api/tradingJournal.ts'
import { useJournalConnectionSync } from './useJournalConnectionSync.ts'
import { useJournalEpisodeHistory } from './useJournalEpisodeHistory.ts'
import { useJournalSecondaryHistory } from './useJournalSecondaryHistory.ts'
import { useJournalSummary } from './useJournalSummary.ts'

export function useTradingJournalOverview(
  episodeFilters: JournalEpisodeFilters,
  ledgerFilters: JournalLedgerFilters,
  walletFilters: JournalWalletFilters,
  summaryRange: { fromEpochMs: number; toEpochMs: number },
  groupTimeZone: string,
  activeTab: 'episodes' | 'ledger' | 'wallet',
) {
  const [dataReloadKey, setDataReloadKey] = useState(0)
  const onSyncSettled = useCallback(() => setDataReloadKey((value) => value + 1), [])
  const connection = useJournalConnectionSync(onSyncSettled)
  const summary = useJournalSummary(summaryRange, dataReloadKey)
  const episodes = useJournalEpisodeHistory(episodeFilters, groupTimeZone, dataReloadKey, activeTab === 'episodes')
  const secondary = useJournalSecondaryHistory(ledgerFilters, walletFilters, dataReloadKey, activeTab)

  return {
    ...connection,
    ...summary,
    ...episodes,
    ...secondary,
  }
}
