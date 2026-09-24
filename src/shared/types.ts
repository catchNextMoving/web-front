import type { ChangeEvent } from 'react'
export type { Translator } from './i18n/schema'

export type Page =
  | 'account'
  | 'admin'
  | 'adminBatch'
  | 'authCallback'
  | 'community'
  | 'home'
  | 'journalLanding'
  | 'identityVerificationRedirect'
  | 'legal'
  | 'marketChart'
  | 'paymentRedirect'
  | 'pricing'
  | 'privacy'
  | 'refundPolicy'
  | 'terms'
  | 'tradingJournal'
  | 'workspace'

export type FileChangeHandler = (event: ChangeEvent<HTMLInputElement>) => void
