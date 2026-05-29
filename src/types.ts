import type { ChangeEvent } from 'react'
import type { createTranslator } from './i18n/messages'

export const acceptedImageTypes = ['image/png', 'image/jpeg', 'image/webp']

export type Translator = ReturnType<typeof createTranslator>

export type Page =
  | 'account'
  | 'authCallback'
  | 'home'
  | 'legal'
  | 'marketChart'
  | 'pricing'
  | 'privacy'
  | 'refundPolicy'
  | 'terms'
  | 'workspace'

export type FileChangeHandler = (event: ChangeEvent<HTMLInputElement>) => void
