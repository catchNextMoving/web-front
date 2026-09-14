import type { CommonMessageKey } from './common'

export type Locale = 'ko' | 'en'
export type LocalizedMessages<T extends string> = Record<Locale, Record<T, string>>

/** The app augments this catalogue when composing domain messages. */
export interface MessageCatalog {
  common: CommonMessageKey
}

export type Translator = (key: MessageCatalog[keyof MessageCatalog]) => string
