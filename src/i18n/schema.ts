export type Locale = 'ko' | 'en'

export type LocalizedMessages<T extends string> = Record<Locale, Record<T, string>>

