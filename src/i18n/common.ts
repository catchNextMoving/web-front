import type { LocalizedMessages } from './schema'

export type CommonMessageKey =
  | 'app.badge'
  | 'app.brand'
  | 'app.localeKo'
  | 'app.localeEn'
  | 'nav.product'
  | 'nav.markets'
  | 'nav.research'
  | 'nav.dashboard'
  | 'nav.account'

export const commonMessages: LocalizedMessages<CommonMessageKey> = {
  ko: {
    'app.badge': 'Historical Market Chart Similarity Search',
    'app.brand': 'Catch Next Trading',
    'app.localeKo': '한국어',
    'app.localeEn': 'English',
    'nav.product': '프로덕트',
    'nav.markets': '마켓',
    'nav.research': '리서치',
    'nav.dashboard': '대시보드',
    'nav.account': '마이페이지',
  },
  en: {
    'app.badge': 'Historical Market Chart Similarity Search',
    'app.brand': 'Catch Next Trading',
    'app.localeKo': '한국어',
    'app.localeEn': 'English',
    'nav.product': 'Product',
    'nav.markets': 'Markets',
    'nav.research': 'Research',
    'nav.dashboard': 'Dashboard',
    'nav.account': 'My Page',
  },
}
