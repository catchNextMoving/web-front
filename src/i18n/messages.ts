import { accountMessages, type AccountMessageKey } from './account'
import { adminMessages, type AdminMessageKey } from './admin'
import { adminBatchMessages, type AdminBatchMessageKey } from './adminBatch'
import { adminMonthlyMessages, type AdminMonthlyMessageKey } from './adminMonthly'
import { authMessages, type AuthMessageKey } from './auth'
import { chartSearchMessages, type ChartSearchMessageKey } from './chartSearch'
import { commonMessages, type CommonMessageKey } from './common'
import { communityMessages, type CommunityMessageKey } from './community'
import { homeMessages, type HomeMessageKey } from './home'
import { homeStoryMessages, type HomeStoryMessageKey } from './homeStory'
import { identityMessages, type IdentityMessageKey } from './identity'
import { marketChartMessages, type MarketChartMessageKey } from './marketChart'
import { paymentMessages, type PaymentMessageKey } from './payment'
import type { Locale } from './schema'
import { workspaceMessages, type WorkspaceMessageKey } from './workspace'

export type { Locale } from './schema'

type MessageKey =
  | AccountMessageKey
  | AdminMessageKey
  | AdminBatchMessageKey
  | AdminMonthlyMessageKey
  | CommonMessageKey
  | CommunityMessageKey
  | AuthMessageKey
  | HomeMessageKey
  | HomeStoryMessageKey
  | IdentityMessageKey
  | MarketChartMessageKey
  | PaymentMessageKey
  | ChartSearchMessageKey
  | WorkspaceMessageKey

export const messages: Record<Locale, Record<MessageKey, string>> = {
  ko: {
    ...accountMessages.ko,
    ...adminMessages.ko,
    ...adminBatchMessages.ko,
    ...adminMonthlyMessages.ko,
    ...commonMessages.ko,
    ...communityMessages.ko,
    ...authMessages.ko,
    ...homeMessages.ko,
    ...homeStoryMessages.ko,
    ...identityMessages.ko,
    ...marketChartMessages.ko,
    ...paymentMessages.ko,
    ...chartSearchMessages.ko,
    ...workspaceMessages.ko,
  },
  en: {
    ...accountMessages.en,
    ...adminMessages.en,
    ...adminBatchMessages.en,
    ...adminMonthlyMessages.en,
    ...commonMessages.en,
    ...communityMessages.en,
    ...authMessages.en,
    ...homeMessages.en,
    ...homeStoryMessages.en,
    ...identityMessages.en,
    ...marketChartMessages.en,
    ...paymentMessages.en,
    ...chartSearchMessages.en,
    ...workspaceMessages.en,
  },
}

export function createTranslator(locale: Locale) {
  return (key: MessageKey) => messages[locale][key]
}
