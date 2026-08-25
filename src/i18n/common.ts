import type { LocalizedMessages } from './schema'

export type CommonMessageKey =
  | 'app.badge'
  | 'app.brand'
  | 'app.beta'
  | 'app.routeLoading'
  | 'app.localeKo'
  | 'app.localeEn'
  | 'nav.product'
  | 'nav.research'
  | 'nav.pricing'
  | 'nav.marketChart'
  | 'nav.analysis'
  | 'nav.community'
  | 'nav.account'

export const commonMessages: LocalizedMessages<CommonMessageKey> = {
  ko: {
    'app.badge': 'Historical Market Chart Similarity Search',
    'app.brand': 'Catch Next Trading',
    'app.beta': 'Beta',
    'app.routeLoading': '화면을 불러오는 중입니다.',
    'app.localeKo': '한국어',
    'app.localeEn': 'English',
    'nav.product': '프로덕트',
    'nav.research': '리서치',
    'nav.pricing': '요금제',
    'nav.marketChart': '차트',
    'nav.analysis': '작업실',
    'nav.community': '커뮤니티',
    'nav.account': '마이페이지',
  },
  en: {
    'app.badge': 'Historical Market Chart Similarity Search',
    'app.brand': 'Catch Next Trading',
    'app.beta': 'Beta',
    'app.routeLoading': 'Loading page.',
    'app.localeKo': '한국어',
    'app.localeEn': 'English',
    'nav.product': 'Product',
    'nav.research': 'Research',
    'nav.pricing': 'Pricing',
    'nav.marketChart': 'Charts',
    'nav.analysis': 'work space',
    'nav.community': 'Community',
    'nav.account': 'My Page',
  },
}
