import { accountMessages, type AccountMessageKey } from './account'
import { authMessages, type AuthMessageKey } from './auth'
import { chartSearchMessages, type ChartSearchMessageKey } from './chartSearch'
import { commonMessages, type CommonMessageKey } from './common'
import { homeMessages, type HomeMessageKey } from './home'
import { identityMessages, type IdentityMessageKey } from './identity'
import { marketChartMessages, type MarketChartMessageKey } from './marketChart'
import { paymentMessages, type PaymentMessageKey } from './payment'
import type { Locale } from './schema'
import { workspaceMessages, type WorkspaceMessageKey } from './workspace'

export type { Locale } from './schema'

type MessageKey =
  | AccountMessageKey
  | CommonMessageKey
  | AuthMessageKey
  | HomeMessageKey
  | IdentityMessageKey
  | MarketChartMessageKey
  | PaymentMessageKey
  | ChartSearchMessageKey
  | WorkspaceMessageKey

export const messages: Record<Locale, Record<MessageKey, string>> = {
  ko: {
    ...accountMessages.ko,
    ...commonMessages.ko,
    ...authMessages.ko,
    ...homeMessages.ko,
    ...identityMessages.ko,
    ...marketChartMessages.ko,
    ...paymentMessages.ko,
    ...chartSearchMessages.ko,
    ...workspaceMessages.ko,
  },
  en: {
    ...accountMessages.en,
    ...commonMessages.en,
    ...authMessages.en,
    ...homeMessages.en,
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
