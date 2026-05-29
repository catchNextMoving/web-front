import type { LocalizedMessages } from './schema'

export type WorkspaceMessageKey =
  | 'workspace.title'
  | 'workspace.subtitle'
  | 'workspace.history'
  | 'workspace.newSearch'
  | 'workspace.noHistory'
  | 'workspace.historyLoading'
  | 'workspace.historyError'
  | 'workspace.messagesLoading'
  | 'workspace.messagesError'
  | 'workspace.userRequest'
  | 'workspace.assistantResult'
  | 'workspace.readyTitle'
  | 'workspace.readyDescription'
  | 'workspace.composerPlaceholder'
  | 'workspace.attach'
  | 'workspace.send'
  | 'workspace.sending'
  | 'workspace.sendError'
  | 'workspace.currentFile'
  | 'workspace.filePreparing'
  | 'workspace.loginRequiredTitle'
  | 'workspace.loginRequiredDescription'
  | 'workspace.threadActions'
  | 'workspace.threadSave'
  | 'workspace.threadDelete'
  | 'workspace.questionLimitExceeded'
  | 'workspace.threadLimitExceeded'
  | 'workspace.preferences.title'
  | 'workspace.preferences.description'
  | 'workspace.preferences.resultLimit'
  | 'workspace.preferences.resultLimit.description'
  | 'workspace.preferences.timeframe'
  | 'workspace.preferences.timeframe.description'
  | 'workspace.preferences.timeframe.exact'
  | 'workspace.preferences.timeframe.sameUnit'
  | 'workspace.preferences.symbol'
  | 'workspace.preferences.symbol.description'
  | 'workspace.preferences.symbol.same'
  | 'workspace.preferences.assetClass'
  | 'workspace.preferences.assetClass.description'
  | 'workspace.preferences.assetClass.same'
  | 'workspace.preferences.instrumentType'
  | 'workspace.preferences.instrumentType.description'
  | 'workspace.preferences.instrumentType.same'
  | 'workspace.preferences.any'
  | 'workspace.results.title'
  | 'workspace.results.countSuffix'
  | 'workspace.results.more'
  | 'workspace.results.running'
  | 'workspace.results.failed'
  | 'workspace.results.failedDescription'

export const workspaceMessages: LocalizedMessages<WorkspaceMessageKey> = {
  ko: {
    'workspace.title': '차트 분석 워크스페이스',
    'workspace.subtitle': '이미지와 요청을 함께 보내고, 검색 이력과 결과를 한 화면에서 확인합니다.',
    'workspace.history': '분석 세션',
    'workspace.newSearch': '새 분석',
    'workspace.noHistory': '저장된 분석 세션이 없습니다.',
    'workspace.historyLoading': '분석 세션을 불러오는 중입니다.',
    'workspace.historyError': '분석 세션을 불러오지 못했습니다.',
    'workspace.messagesLoading': '메시지를 불러오는 중입니다.',
    'workspace.messagesError': '메시지를 불러오지 못했습니다.',
    'workspace.userRequest': '사용자 요청',
    'workspace.assistantResult': '분석 응답',
    'workspace.readyTitle': '새 분석을 시작하세요',
    'workspace.readyDescription': '차트 이미지와 요청을 함께 보내면 이 작업실에 메시지로 저장됩니다.',
    'workspace.composerPlaceholder': '분석 요청을 입력하세요. 예: 최근 급등 이후 눌림목과 비슷한 구간을 찾아줘.',
    'workspace.attach': '이미지 첨부',
    'workspace.send': '보내기',
    'workspace.sending': '전송 중',
    'workspace.sendError': '전송에 실패했습니다. 입력 내용과 이미지는 유지되니 다시 시도하세요.',
    'workspace.currentFile': '첨부 파일',
    'workspace.filePreparing': '첨부 준비 중',
    'workspace.loginRequiredTitle': '작업실은 로그인이 필요합니다',
    'workspace.loginRequiredDescription': '차트 이미지 검색 세션과 메시지는 로그인한 계정에 저장됩니다.',
    'workspace.threadActions': '세션 작업',
    'workspace.threadSave': '저장하기',
    'workspace.threadDelete': '삭제하기',
    'workspace.questionLimitExceeded': '한 세션 내 최대 질문 가능 수는 40개입니다. 새 세션을 열어 작업을 시작해 주세요.',
    'workspace.threadLimitExceeded': '세션은 최대 40개까지만 저장됩니다. 세션 수를 정리해 주세요.',
    'workspace.preferences.title': '검색 환경설정',
    'workspace.preferences.description': '검색 범위와 결과 수 조정',
    'workspace.preferences.resultLimit': '검색 결과',
    'workspace.preferences.resultLimit.description': '반환할 결과 차트 수입니다.',
    'workspace.preferences.timeframe': '봉 단위',
    'workspace.preferences.timeframe.description': '업로드한 차트와 비교할 봉 단위 범위입니다.',
    'workspace.preferences.timeframe.exact': '완전 동일',
    'workspace.preferences.timeframe.sameUnit': '같은 단위',
    'workspace.preferences.symbol': '심볼',
    'workspace.preferences.symbol.description': '같은 종목 안에서만 찾을지 정합니다.',
    'workspace.preferences.symbol.same': '같은 심볼',
    'workspace.preferences.assetClass': '자산군',
    'workspace.preferences.assetClass.description': '주식, 코인 같은 자산군 범위를 정합니다.',
    'workspace.preferences.assetClass.same': '같은 자산군',
    'workspace.preferences.instrumentType': '상품 유형',
    'workspace.preferences.instrumentType.description': '현물 차트는 현물, 선물 차트는 선물 안에서 찾을지 정합니다.',
    'workspace.preferences.instrumentType.same': '현물/선물 동일',
    'workspace.preferences.any': '상관없음',
    'workspace.results.title': '유사 구간 검색 결과',
    'workspace.results.countSuffix': '개',
    'workspace.results.more': '5위 이후 결과 보기',
    'workspace.results.running': '유사 구간을 검색 중입니다.',
    'workspace.results.failed': '검색에 실패했습니다.',
    'workspace.results.failedDescription': '잠시 후 다시 시도하세요.',
  },
  en: {
    'workspace.title': 'Chart analysis workspace',
    'workspace.subtitle': 'Send images and notes together, then review search history and results in one place.',
    'workspace.history': 'Analysis sessions',
    'workspace.newSearch': 'New analysis',
    'workspace.noHistory': 'No saved analysis sessions.',
    'workspace.historyLoading': 'Loading analysis sessions.',
    'workspace.historyError': 'Could not load analysis sessions.',
    'workspace.messagesLoading': 'Loading messages.',
    'workspace.messagesError': 'Could not load messages.',
    'workspace.userRequest': 'User request',
    'workspace.assistantResult': 'Analysis response',
    'workspace.readyTitle': 'Start a new analysis',
    'workspace.readyDescription': 'Send a chart image and request together to save them in this workspace.',
    'workspace.composerPlaceholder': 'Describe what to search for. Example: find similar pullbacks after a sharp impulse move.',
    'workspace.attach': 'Attach image',
    'workspace.send': 'Send',
    'workspace.sending': 'Sending',
    'workspace.sendError': 'Send failed. Your text and image are still here so you can retry.',
    'workspace.currentFile': 'Attached file',
    'workspace.filePreparing': 'Preparing attachment',
    'workspace.loginRequiredTitle': 'Sign in to use the workspace',
    'workspace.loginRequiredDescription': 'Chart image search sessions and messages are saved to your account.',
    'workspace.threadActions': 'Session actions',
    'workspace.threadSave': 'Save',
    'workspace.threadDelete': 'Delete',
    'workspace.questionLimitExceeded': 'A session can contain up to 40 questions. Start a new session to continue.',
    'workspace.threadLimitExceeded': 'Up to 40 sessions can be saved. Please delete a session before starting a new one.',
    'workspace.preferences.title': 'Search preferences',
    'workspace.preferences.description': 'Adjust scope and result count',
    'workspace.preferences.resultLimit': 'Result count',
    'workspace.preferences.resultLimit.description': 'Number of result charts to return.',
    'workspace.preferences.timeframe': 'Timeframe',
    'workspace.preferences.timeframe.description': 'Controls which timeframes are compared with the uploaded chart.',
    'workspace.preferences.timeframe.exact': 'Exact',
    'workspace.preferences.timeframe.sameUnit': 'Same unit',
    'workspace.preferences.symbol': 'Symbol',
    'workspace.preferences.symbol.description': 'Choose whether to search only within the same symbol.',
    'workspace.preferences.symbol.same': 'Same symbol',
    'workspace.preferences.assetClass': 'Asset class',
    'workspace.preferences.assetClass.description': 'Controls whether results stay within the same asset class.',
    'workspace.preferences.assetClass.same': 'Same asset class',
    'workspace.preferences.instrumentType': 'Instrument type',
    'workspace.preferences.instrumentType.description': 'Controls whether spot/futures type must match.',
    'workspace.preferences.instrumentType.same': 'Same spot/futures',
    'workspace.preferences.any': 'Any',
    'workspace.results.title': 'Similar chart results',
    'workspace.results.countSuffix': 'results',
    'workspace.results.more': 'Show results after rank 4',
    'workspace.results.running': 'Searching similar chart windows.',
    'workspace.results.failed': 'Search failed.',
    'workspace.results.failedDescription': 'Try again in a moment.',
  },
}
