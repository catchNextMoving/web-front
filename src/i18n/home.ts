import type { LocalizedMessages } from './schema'

export type HomeMessageKey = 'home.slogan' | 'app.title' | 'app.description'

export const homeMessages: LocalizedMessages<HomeMessageKey> = {
  ko: {
    'home.slogan': '과거를 보고, 다음을 잡다',
    'app.title': '업로드한 차트와 닮은 과거 흐름을 찾습니다',
    'app.description':
      '차트 스크린샷을 올리면 패턴을 추출하고 과거 시장 데이터에서 유사 구간을 찾아\n이후 움직임을 비교합니다.',
  },
  en: {
    'home.slogan': 'Look Back. Catch Next.',
    'app.title': 'Find historical moves that resemble your chart',
    'app.description':
      'Upload a chart screenshot, extract the pattern, and compare similar market history with what happened next.',
  },
}
