import type { LocalizedMessages } from '../../../shared/i18n/schema'
export type GuestSearchMessageKey =
  | 'guestSearch.limitNotice' | 'guestSearch.memoryNotice' | 'guestSearch.rateLimit'
  | 'guestSearch.alreadyRunning' | 'guestSearch.capacity' | 'guestSearch.sessionError'
  | 'guestSearch.timeout' | 'guestSearch.invalidImage' | 'guestSearch.unavailable'
  | 'guestSearch.networkError' | 'guestSearch.needsInputTitle' | 'guestSearch.needsInput'
  | 'guestSearch.retryAfter' | 'guestSearch.minutes' | 'guestSearch.warning'

export const guestSearchMessages: LocalizedMessages<GuestSearchMessageKey> = {
  ko: {
    'guestSearch.limitNotice': '이미지 한 장으로 검색합니다. 최근 1시간 동안 브라우저 및 접속 네트워크별로 최대 10회 검색할 수 있으며, 같은 네트워크에서는 한도를 공유합니다.',
    'guestSearch.memoryNotice': '결과는 현재 화면에서만 유지됩니다. 페이지를 떠나거나 새로고침하면 사라집니다.',
    'guestSearch.rateLimit': '최근 1시간 검색 한도에 도달했습니다. 같은 네트워크의 검색도 함께 계산됩니다. 잠시 기다린 뒤 다시 검색해 주세요.',
    'guestSearch.alreadyRunning': '이 브라우저에서 이미 검색이 진행 중입니다. 기존 검색이 끝난 뒤 다시 시도해 주세요.',
    'guestSearch.capacity': '현재 검색 요청이 많습니다. 잠시 기다린 뒤 검색 버튼을 다시 눌러 주세요.',
    'guestSearch.sessionError': '검색 준비 정보를 확인할 수 없습니다. 쿠키를 허용하고 검색 버튼을 다시 눌러 주세요. 계속되면 새로고침해 주세요.',
    'guestSearch.timeout': '검색 대기 시간이 초과되었습니다. 검색 버튼을 눌러 다시 시도해 주세요. 이전 요청이 아직 처리 중일 수 있습니다.',
    'guestSearch.invalidImage': '이 이미지를 처리할 수 없습니다. PNG 또는 JPEG 형식, 8MB 이하, 1,600만 픽셀 이하의 선명한 차트 이미지로 다시 검색해 주세요.',
    'guestSearch.unavailable': '검색 서비스에 잠시 연결할 수 없습니다. 잠시 후 검색 버튼을 다시 눌러 주세요.',
    'guestSearch.networkError': '검색 결과를 받지 못했습니다. 네트워크 연결을 확인하고 검색 버튼을 다시 눌러 주세요. 이전 요청이 아직 처리 중일 수 있습니다.',
    'guestSearch.needsInputTitle': '더 선명한 차트 이미지가 필요합니다',
    'guestSearch.needsInput': '종목, 봉 단위, 가격 축과 캔들이 잘 보이는 이미지로 교체한 뒤 다시 검색해 주세요.',
    'guestSearch.retryAfter': '다시 검색까지 약',
    'guestSearch.minutes': '분',
    'guestSearch.warning': '일부 차트 정보를 충분히 확인하지 못했습니다. 입력 패턴과 결과를 확인해 주세요.',
  },
  en: {
    'guestSearch.limitNotice': 'Search with one image. Up to 10 searches per browser and network in a rolling hour. People on the same network share the network limit.',
    'guestSearch.memoryNotice': 'Results stay on this screen only. Leaving the page or refreshing clears them.',
    'guestSearch.rateLimit': 'The search limit for the last hour has been reached. Searches on the same network also count. Wait before searching again.',
    'guestSearch.alreadyRunning': 'A search is already running in this browser. Wait for it to finish before trying again.',
    'guestSearch.capacity': 'Search traffic is currently high. Wait a moment, then press the search button again.',
    'guestSearch.sessionError': 'Search setup could not be confirmed. Allow cookies and press the search button again. Refresh the page if this continues.',
    'guestSearch.timeout': 'The search took too long. Press the search button to try again. The previous request may still be running.',
    'guestSearch.invalidImage': 'This image could not be processed. Try a clear PNG or JPEG chart of up to 8 MB and 16 million pixels.',
    'guestSearch.unavailable': 'The search service is temporarily unavailable. Wait a moment, then press the search button again.',
    'guestSearch.networkError': 'The search result could not be received. Check your connection and press the search button again. The previous request may still be running.',
    'guestSearch.needsInputTitle': 'A clearer chart image is needed',
    'guestSearch.needsInput': 'Replace the image with one that clearly shows the symbol, timeframe, price axis, and candles, then search again.',
    'guestSearch.retryAfter': 'Try again in about',
    'guestSearch.minutes': 'min',
    'guestSearch.warning': 'Some chart details could not be fully confirmed. Check the input pattern and results.',
  },
}
