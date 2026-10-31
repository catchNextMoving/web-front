import type { LocalizedMessages } from '../../shared/i18n/schema'

export type ChartSearchMessageKey =
  | 'upload.title'
  | 'upload.description'
  | 'upload.cleanChartHint'
  | 'upload.drop'
  | 'upload.browse'
  | 'upload.selected'
  | 'upload.requirement'
  | 'upload.remove'
  | 'upload.preview.open'
  | 'upload.preview.close'
  | 'upload.preview.title'
  | 'upload.errorInvalidType'
  | 'upload.errorFileTooLarge'
  | 'search.cta'
  | 'search.loading'
  | 'search.preview.error'
  | 'search.preview.empty'
  | 'realtime.fallback.connectionLimit'
  | 'realtime.fallback.connectionLimitHint'
  | 'realtime.fallback.serviceUnavailable'
  | 'realtime.fallback.transportError'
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
    'upload.cleanChartHint': '추세선이나 도형 표시가 없는 깨끗한 차트 원본을 첨부하면 이미지 인식 정확도가 높아집니다.',
    'upload.drop': '이미지를 여기에 놓거나',
    'upload.browse': '파일 선택',
    'upload.selected': '선택된 파일',
    'upload.requirement': 'PNG, JPG 최대 8MB',
    'upload.remove': '제거',
    'upload.preview.open': '첨부 이미지 크게 보기',
    'upload.preview.close': '확대 이미지 닫기',
    'upload.preview.title': '첨부 이미지 미리보기',
    'upload.errorInvalidType': 'PNG 또는 JPG 이미지만 업로드할 수 있습니다.',
    'upload.errorFileTooLarge': '8MB 이하의 이미지를 업로드해 주세요.',
    'search.cta': '유사 패턴 검색',
    'search.loading': '차트 패턴 분석 중',
    'search.preview.error': '미리보기를 불러오지 못했습니다. 선택하여 차트에서 다시 확인하세요.',
    'search.preview.empty': '이 구간의 캔들 데이터가 없습니다. 선택하여 차트에서 확인하세요.',
    'realtime.fallback.connectionLimit': '실시간 연결이 제한되어 상태 조회 방식으로 전환되었습니다.',
    'realtime.fallback.connectionLimitHint': '다른 탭의 분석 화면을 닫으면 실시간 연결을 다시 사용할 수 있습니다.',
    'realtime.fallback.serviceUnavailable': '실시간 연결 서비스에 일시적인 문제가 있어 상태 조회 방식으로 전환되었습니다.',
    'realtime.fallback.transportError': '실시간 연결이 불안정하여 상태 조회 방식으로 전환되었습니다.',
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
    'upload.cleanChartHint': 'For better image recognition, upload a clean original chart without trendlines or drawing overlays.',
    'upload.drop': 'Drop an image here or',
    'upload.browse': 'choose file',
    'upload.selected': 'Selected file',
    'upload.requirement': 'PNG, JPG up to 8MB',
    'upload.remove': 'Remove',
    'upload.preview.open': 'View attached image at full size',
    'upload.preview.close': 'Close enlarged image',
    'upload.preview.title': 'Attached image preview',
    'upload.errorInvalidType': 'Upload a PNG or JPG image.',
    'upload.errorFileTooLarge': 'Upload an image up to 8MB.',
    'search.cta': 'Search similar patterns',
    'search.loading': 'Analyzing chart',
    'search.preview.error': 'Preview unavailable. Select to try again on the chart page.',
    'search.preview.empty': 'No candles in this range. Select to check the chart page.',
    'realtime.fallback.connectionLimit': 'The live connection limit was reached, so updates switched to status polling.',
    'realtime.fallback.connectionLimitHint': 'Close an analysis view in another tab to make a live connection available again.',
    'realtime.fallback.serviceUnavailable': 'The live connection service is temporarily unavailable, so updates switched to status polling.',
    'realtime.fallback.transportError': 'The live connection is unstable, so updates switched to status polling.',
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
export { guestSearchMessages, type GuestSearchMessageKey } from './messages/guestSearch'
