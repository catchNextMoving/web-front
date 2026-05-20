import type { LocalizedMessages } from './schema'

export type CommonMessageKey =
  | 'app.badge'
  | 'app.brand'
  | 'app.localeKo'
  | 'app.localeEn'
  | 'nav.product'
  | 'nav.research'
  | 'nav.marketChart'
  | 'nav.analysis'
  | 'nav.account'

export const commonMessages: LocalizedMessages<CommonMessageKey> = {
  ko: {
    'app.badge': 'Historical Market Chart Similarity Search',
    'app.brand': 'Catch Next Trading',
    'app.localeKo': '한국어',
    'app.localeEn': 'English',
    'nav.product': '프로덕트',
    'nav.research': '리서치',
    'nav.marketChart': '차트',
    'nav.analysis': '과거 검색',
    'nav.account': '마이페이지',
  },
  en: {
    'app.badge': 'Historical Market Chart Similarity Search',
    'app.brand': 'Catch Next Trading',
    'app.localeKo': '한국어',
    'app.localeEn': 'English',
    'nav.product': 'Product',
    'nav.research': 'Research',
    'nav.marketChart': 'Charts',
    'nav.analysis': 'History Search',
    'nav.account': 'My Page',
  },
}
