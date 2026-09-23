import { useCallback, useState } from 'react'
import type { JournalEpisodeFilters, JournalLedgerFilters, JournalWalletFilters } from '../api/tradingJournal.ts'
import { useJournalConnectionSync } from './useJournalConnectionSync.ts'
import { useJournalEpisodeHistory } from './useJournalEpisodeHistory.ts'
import { useJournalSecondaryHistory } from './useJournalSecondaryHistory.ts'
import { useJournalSummary } from './useJournalSummary.ts'
import { useJournalSymbolSummary } from './useJournalSymbolSummary.ts'

export function useTradingJournalOverview(
  episodeFilters: JournalEpisodeFilters,
  ledgerFilters: JournalLedgerFilters,
  walletFilters: JournalWalletFilters,
  summaryRange: { fromEpochMs: number; toEpochMs: number },
  groupTimeZone: string,
  activeTab: 'episodes' | 'symbols' | 'ledger' | 'wallet',
  episodeEnabled = true,
) {
  const [dataReloadKey, setDataReloadKey] = useState(0)
  const onSyncSettled = useCallback(() => setDataReloadKey((value) => value + 1), [])
  const connection = useJournalConnectionSync(onSyncSettled)
  const summary = useJournalSummary(summaryRange, dataReloadKey)
  const symbolSummary = useJournalSymbolSummary(activeTab === 'symbols', dataReloadKey)
  const episodes = useJournalEpisodeHistory(episodeFilters, groupTimeZone, dataReloadKey, activeTab === 'episodes' && episodeEnabled)
  const secondary = useJournalSecondaryHistory(ledgerFilters, walletFilters, dataReloadKey, activeTab)

  return {
    ...connection,
    ...summary,
    ...symbolSummary,
    ...episodes,
    ...secondary,
  }
}
