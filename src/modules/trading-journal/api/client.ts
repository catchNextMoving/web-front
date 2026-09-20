import { createFixtureTradingJournalClient } from './fixtures.ts'
import { tradingJournalHttpClient } from './tradingJournal.ts'

export const tradingJournalClient = import.meta.env.VITE_TRADING_JOURNAL_FIXTURES === 'true'
  ? createFixtureTradingJournalClient()
  : tradingJournalHttpClient
