import type { ChangeEvent } from 'react'
import type { createTranslator } from './i18n/messages'

export const acceptedImageTypes = ['image/png', 'image/jpeg'] as const
export const maxImageFileBytes = 8 * 1024 * 1024

export type Translator = ReturnType<typeof createTranslator>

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
