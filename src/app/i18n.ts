import { accountMessages, type AccountMessageKey } from '../modules/account/messages'
import { adminMessages, type AdminMessageKey } from '../modules/admin/messages'
import { adminBatchMessages, type AdminBatchMessageKey } from '../modules/admin/messages'
import { adminMonthlyMessages, type AdminMonthlyMessageKey } from '../modules/admin/messages'
import { adminUsersMessages, type AdminUsersMessageKey } from '../modules/admin/messages'
import { authMessages, type AuthMessageKey } from '../modules/auth/messages'
import { chartSearchMessages, type ChartSearchMessageKey } from '../modules/search/messages'
import { commonMessages, type CommonMessageKey } from '../shared/i18n/common'
import { communityMessages, type CommunityMessageKey } from '../modules/community/messages'
import { homeMessages, type HomeMessageKey } from '../modules/home/messages'
import { guestSearchMessages, type GuestSearchMessageKey } from '../modules/search/messages'
import { homeStoryMessages, type HomeStoryMessageKey } from '../modules/home/messages'
import { identityMessages, type IdentityMessageKey } from '../modules/identity/messages'
import { marketChartMessages, type MarketChartMessageKey } from '../modules/market/messages'
import { paymentMessages, type PaymentMessageKey } from '../modules/payment/messages'
import type { Locale } from '../shared/i18n/schema'
import { workspaceMessages, type WorkspaceMessageKey } from '../modules/workspace/messages'
import {
  tradingJournalMessages,
  type TradingJournalMessageKey,
} from '../modules/trading-journal/messages'

export type { Locale } from '../shared/i18n/schema'

type MessageKey =
  | AccountMessageKey
  | AdminMessageKey
  | AdminBatchMessageKey
  | AdminMonthlyMessageKey
  | AdminUsersMessageKey
  | CommonMessageKey
  | CommunityMessageKey
  | AuthMessageKey
  | GuestSearchMessageKey
  | HomeMessageKey
  | HomeStoryMessageKey
  | IdentityMessageKey
  | MarketChartMessageKey
  | PaymentMessageKey
  | ChartSearchMessageKey
  | WorkspaceMessageKey
  | TradingJournalMessageKey

export const messages: Record<Locale, Record<MessageKey, string>> = {
  ko: {
    ...accountMessages.ko,
    ...adminMessages,
    ...adminBatchMessages,
    ...adminMonthlyMessages,
    ...adminUsersMessages,
    ...commonMessages.ko,
    ...communityMessages.ko,
    ...authMessages.ko,
    ...homeMessages.ko,
    ...guestSearchMessages.ko,
    ...homeStoryMessages.ko,
    ...identityMessages.ko,
    ...marketChartMessages.ko,
    ...paymentMessages.ko,
    ...chartSearchMessages.ko,
    ...workspaceMessages.ko,
    ...tradingJournalMessages.ko,
  },
  en: {
    ...accountMessages.en,
    ...adminMessages,
    ...adminBatchMessages,
    ...adminMonthlyMessages,
    ...adminUsersMessages,
    ...commonMessages.en,
    ...communityMessages.en,
    ...authMessages.en,
    ...homeMessages.en,
    ...guestSearchMessages.en,
    ...homeStoryMessages.en,
    ...identityMessages.en,
    ...marketChartMessages.en,
    ...paymentMessages.en,
    ...chartSearchMessages.en,
    ...workspaceMessages.en,
    ...tradingJournalMessages.en,
  },
}

export function createTranslator(locale: Locale) {
  return (key: MessageKey) => messages[locale][key]
}

// Keep the complete key union without making shared or domain code import the app.
declare module '../shared/i18n/schema' {
  interface MessageCatalog {
    application: MessageKey
  }
}
