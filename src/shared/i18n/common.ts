import type { LocalizedMessages } from './schema'

export type CommonMessageKey =
  | 'app.openMenu'
  | 'app.closeMenu'
  | 'app.mobileMenu'
  | 'app.badge'
  | 'app.brand'
  | 'app.beta'
  | 'app.routeLoading'
  | 'app.localeKo'
  | 'app.localeEn'
  | 'footer.disclaimer'
  | 'footer.chartCreator'
  | 'footer.chartCopyright'
  | 'footer.chartLicense'
  | 'footer.chartNotice'
  | 'nav.product'
  | 'nav.research'
  | 'nav.pricing'
  | 'nav.marketChart'
  | 'nav.analysis'
  | 'nav.community'
  | 'nav.tradingJournal'
  | 'nav.account'
  | 'landing.switch.label'

export const commonMessages: LocalizedMessages<CommonMessageKey> = {
  ko: {
    'app.openMenu': '메뉴 열기',
    'app.closeMenu': '메뉴 닫기',
    'app.mobileMenu': '계정 및 언어 메뉴',
    'footer.chartCreator': 'TradingView Lightweight Charts™',
    'footer.chartCopyright': 'Copyright (с) 2025 TradingView, Inc.',
    'footer.chartLicense': '차트 라이선스 (Apache 2.0)',
    'footer.chartNotice': '저작권 고지',
    'app.badge': 'Historical Market Chart Similarity Search',
    'app.brand': 'Catch Next Trading',
    'app.beta': 'Beta',
    'app.routeLoading': '화면을 불러오는 중입니다.',
    'app.localeKo': '한국어',
    'app.localeEn': 'English',
    'footer.disclaimer': '본 서비스는 유사한 과거 차트 구간을 검색하고 사용자의 거래 내역을 복기하는 데이터 도구입니다. 특정 자산의 매수·매도 추천, 투자 자문, 수익 예측을 제공하지 않습니다.',
    'nav.product': '프로덕트',
    'nav.research': '리서치',
    'nav.pricing': '요금제',
    'nav.marketChart': '차트',
    'nav.analysis': '차트 검색',
    'nav.community': '커뮤니티',
    'nav.tradingJournal': '매매일지',
    'nav.account': '마이페이지',
    'landing.switch.label': '서비스 둘러보기',
  },
  en: {
    'app.openMenu': 'Open menu',
    'app.closeMenu': 'Close menu',
    'app.mobileMenu': 'Account and language menu',
    'footer.chartCreator': 'TradingView Lightweight Charts™',
    'footer.chartCopyright': 'Copyright (с) 2025 TradingView, Inc.',
    'footer.chartLicense': 'Chart license (Apache 2.0)',
    'footer.chartNotice': 'Copyright notice',
    'app.badge': 'Historical Market Chart Similarity Search',
    'app.brand': 'Catch Next Trading',
    'app.beta': 'Beta',
    'app.routeLoading': 'Loading page.',
    'app.localeKo': '한국어',
    'app.localeEn': 'English',
    'footer.disclaimer': 'This service is a data tool for finding historical chart segments similar to uploaded charts and reviewing your trading history. It does not provide buy or sell recommendations, investment advice, or profit forecasts.',
    'nav.product': 'Product',
    'nav.research': 'Research',
    'nav.pricing': 'Pricing',
    'nav.marketChart': 'Charts',
    'nav.analysis': 'Chart search',
    'nav.community': 'Community',
    'nav.tradingJournal': 'Journal',
    'nav.account': 'My Page',
    'landing.switch.label': 'Explore the service',
  },
}
