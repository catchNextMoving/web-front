import { useEffect, useState } from 'react'
import { tradingJournalClient } from '../api/client.ts'
import type {
  JournalLedgerEvent, JournalLedgerFilters, JournalPage, JournalWalletFilters, JournalWalletTransaction,
} from '../api/tradingJournal.ts'
import { isJournalAbort, journalRequestKey, type JournalLoadStatus } from './journalOverviewTypes.ts'

export function useJournalSecondaryHistory(
  ledgerFilters: JournalLedgerFilters,
  walletFilters: JournalWalletFilters,
  reloadKey: number,
  activeTab: 'episodes' | 'symbols' | 'ledger' | 'wallet',
  enabled: boolean,
) {
  const [ledgerReloadKey, setLedgerReloadKey] = useState(0)
  const [walletReloadKey, setWalletReloadKey] = useState(0)
  const ledgerKey = journalRequestKey(`${reloadKey}:${ledgerReloadKey}`, ledgerFilters)
  const walletKey = journalRequestKey(`${reloadKey}:${walletReloadKey}`, walletFilters)
  const [ledgerResult, setLedgerResult] = useState<{
    key: string; page: JournalPage<JournalLedgerEvent> | null; status: JournalLoadStatus
  }>({ key: '', page: null, status: 'loading' })
  const [walletResult, setWalletResult] = useState<{
    key: string; page: JournalPage<JournalWalletTransaction> | null; status: JournalLoadStatus
  }>({ key: '', page: null, status: 'loading' })

  useEffect(() => {
    if (!enabled || activeTab !== 'ledger') return
    const controller = new AbortController()
    void tradingJournalClient.getLedger(ledgerFilters, controller.signal).then((page) => {
      if (!controller.signal.aborted) setLedgerResult({ key: ledgerKey, page, status: page.items.length ? 'success' : 'empty' })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && !isJournalAbort(error)) setLedgerResult({ key: ledgerKey, page: null, status: 'error' })
    })
    return () => controller.abort()
  }, [activeTab, enabled, ledgerFilters, ledgerKey])

  useEffect(() => {
    if (!enabled || activeTab !== 'wallet') return
    const controller = new AbortController()
    void tradingJournalClient.getWalletTransactions(walletFilters, controller.signal).then((page) => {
      if (!controller.signal.aborted) setWalletResult({ key: walletKey, page, status: page.items.length ? 'success' : 'empty' })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && !isJournalAbort(error)) setWalletResult({ key: walletKey, page: null, status: 'error' })
    })
    return () => controller.abort()
  }, [activeTab, enabled, walletFilters, walletKey])

  return {
    ledger: ledgerResult.key === ledgerKey ? ledgerResult.page : null,
    ledgerStatus: ledgerResult.key === ledgerKey ? ledgerResult.status : 'loading' as JournalLoadStatus,
    reloadLedger: () => setLedgerReloadKey((value) => value + 1),
    reloadWallet: () => setWalletReloadKey((value) => value + 1),
    walletStatus: walletResult.key === walletKey ? walletResult.status : 'loading' as JournalLoadStatus,
    walletTransactions: walletResult.key === walletKey ? walletResult.page : null,
  }
}
