import { authMessages, type AuthMessageKey } from './auth'
import { chartSearchMessages, type ChartSearchMessageKey } from './chartSearch'
import { commonMessages, type CommonMessageKey } from './common'
import { homeMessages, type HomeMessageKey } from './home'
import { marketChartMessages, type MarketChartMessageKey } from './marketChart'
import type { Locale } from './schema'
import { workspaceMessages, type WorkspaceMessageKey } from './workspace'

export type { Locale } from './schema'

type MessageKey =
  | CommonMessageKey
  | AuthMessageKey
  | HomeMessageKey
  | MarketChartMessageKey
  | ChartSearchMessageKey
  | WorkspaceMessageKey

export const messages: Record<Locale, Record<MessageKey, string>> = {
  ko: {
    ...commonMessages.ko,
    ...authMessages.ko,
    ...homeMessages.ko,
    ...marketChartMessages.ko,
    ...chartSearchMessages.ko,
    ...workspaceMessages.ko,
  },
  en: {
    ...commonMessages.en,
    ...authMessages.en,
    ...homeMessages.en,
    ...marketChartMessages.en,
    ...chartSearchMessages.en,
    ...workspaceMessages.en,
  },
}

export function createTranslator(locale: Locale) {
  return (key: MessageKey) => messages[locale][key]
}
