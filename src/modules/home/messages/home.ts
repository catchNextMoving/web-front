import type { LocalizedMessages } from '../../../shared/i18n/schema'

export type HomeMessageKey =
  | 'home.slogan'
  | 'app.title'
  | 'app.description'
  | 'home.motion.upload'
  | 'home.motion.fileName'
  | 'home.motion.fileReady'
  | 'home.motion.analysis'
  | 'home.motion.extracting'
  | 'home.motion.featuresReady'
  | 'home.motion.historySearch'
  | 'home.motion.searching'
  | 'home.motion.scanned'
  | 'home.motion.matches'
  | 'home.motion.matchesFound'
  | 'home.motion.similar'
  | 'home.motion.result'

export const homeMessages: LocalizedMessages<HomeMessageKey> = {
  ko: {
    'home.slogan': '과거를 보고, 다음을 잡다',
    'app.title': '업로드한 차트와 닮은 과거 흐름을 찾습니다',
    'app.description':
      '차트 스크린샷을 올리면 패턴을 추출하고 과거 시장 데이터에서 유사 구간을 찾아 이후 움직임을 비교합니다.',
    'home.motion.upload': '차트 업로드',
    'home.motion.fileName': 'chart_capture.png',
    'home.motion.fileReady': '분석할 차트가 준비되었습니다',
    'home.motion.analysis': '패턴 분석',
    'home.motion.extracting': '차트의 형태와 흐름 추출 중',
    'home.motion.featuresReady': '형태·추세·변동 특징 추출',
    'home.motion.historySearch': '과거 구간 탐색',
    'home.motion.searching': '다수의 과거 구간 비교 중',
    'home.motion.scanned': '과거 시장 데이터 탐색',
    'home.motion.matches': '유사 구간 발견',
    'home.motion.matchesFound': '닮은 과거 흐름을 찾았습니다',
    'home.motion.similar': '유사',
    'home.motion.result': '유사 과거 구간',
  },
  en: {
    'home.slogan': 'Look Back. Catch Next.',
    'app.title': 'Find historical moves that resemble your chart',
    'app.description':
      'Upload a chart screenshot, extract the pattern, and compare similar market history with what happened next.',
    'home.motion.upload': 'Chart upload',
    'home.motion.fileName': 'chart_capture.png',
    'home.motion.fileReady': 'Chart ready for analysis',
    'home.motion.analysis': 'Pattern analysis',
    'home.motion.extracting': 'Extracting shape and movement',
    'home.motion.featuresReady': 'Shape, trend, and volatility extracted',
    'home.motion.historySearch': 'Historical search',
    'home.motion.searching': 'Comparing many historical windows',
    'home.motion.scanned': 'Searching historical market data',
    'home.motion.matches': 'Similar windows found',
    'home.motion.matchesFound': 'Similar historical moves found',
    'home.motion.similar': 'match',
    'home.motion.result': 'Similar historical window',
  },
}
