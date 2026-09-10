import type { ChangeEvent } from 'react'
export type { Translator } from './i18n/schema'

export type Page =
  | 'account'
  | 'admin'
  | 'adminBatch'
  | 'authCallback'
  | 'community'
  | 'home'
  | 'identityVerificationRedirect'
  | 'legal'
  | 'marketChart'
  | 'paymentRedirect'
  | 'pricing'
  | 'privacy'
  | 'refundPolicy'
  | 'terms'
  | 'workspace'

export type FileChangeHandler = (event: ChangeEvent<HTMLInputElement>) => void
