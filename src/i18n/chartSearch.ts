import type { LocalizedMessages } from './schema'

export type ChartSearchMessageKey =
  | 'upload.title'
  | 'upload.description'
  | 'upload.drop'
  | 'upload.browse'
  | 'upload.selected'
  | 'upload.requirement'
  | 'upload.remove'
  | 'search.cta'
  | 'search.loading'
  | 'state.errorTitle'
  | 'state.errorDescription'
  | 'summary.pattern'
  | 'summary.confidence'
  | 'summary.market'
  | 'summary.window'
  | 'detail.select'
  | 'detail.forwardReturn'
  | 'detail.maxDrawdown'
  | 'detail.followThrough'
  | 'detail.notes'
  | 'metric.matches'
  | 'metric.average'

export const chartSearchMessages: LocalizedMessages<ChartSearchMessageKey> = {
  ko: {
    'upload.title': '차트 이미지',
    'upload.description': '캔들 흐름이 보이는 스크린샷을 업로드하세요.',
    'upload.drop': '이미지를 여기에 놓거나',
    'upload.browse': '파일 선택',
    'upload.selected': '선택된 파일',
    'upload.requirement': 'PNG, JPG, WEBP 최대 8MB',
    'upload.remove': '제거',
    'search.cta': '유사 패턴 검색',
    'search.loading': '차트 패턴 분석 중',
    'state.errorTitle': '검색을 완료하지 못했습니다',
    'state.errorDescription': '파일 형식이나 용량을 확인한 뒤 다시 시도하세요.',
    'summary.pattern': '감지 패턴',
    'summary.confidence': '이미지 인식 신뢰도',
    'summary.market': '검색 시장',
    'summary.window': '비교 구간',
    'detail.select': '결과를 선택하면 상세 비교가 표시됩니다.',
    'detail.forwardReturn': '이후 수익률',
    'detail.maxDrawdown': '최대 하락',
    'detail.followThrough': '후속 방향',
    'detail.notes': '해석 메모',
    'metric.matches': '매칭 구간',
    'metric.average': '평균 이후 수익률',
  },
  en: {
    'upload.title': 'Chart image',
    'upload.description': 'Upload a screenshot where the candle flow is visible.',
    'upload.drop': 'Drop an image here or',
    'upload.browse': 'choose file',
    'upload.selected': 'Selected file',
    'upload.requirement': 'PNG, JPG, WEBP up to 8MB',
    'upload.remove': 'Remove',
    'search.cta': 'Search similar patterns',
    'search.loading': 'Analyzing chart pattern',
    'state.errorTitle': 'Search could not be completed',
    'state.errorDescription': 'Check the file type or size, then try again.',
    'summary.pattern': 'Detected pattern',
    'summary.confidence': 'Image confidence',
    'summary.market': 'Search market',
    'summary.window': 'Comparison window',
    'detail.select': 'Select a result to view the detailed comparison.',
    'detail.forwardReturn': 'Forward return',
    'detail.maxDrawdown': 'Max drawdown',
    'detail.followThrough': 'Follow-through',
    'detail.notes': 'Interpretation notes',
    'metric.matches': 'Matches',
    'metric.average': 'Avg. forward return',
  },
}

