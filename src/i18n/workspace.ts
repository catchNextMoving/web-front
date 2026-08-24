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
  | 'workspace.searchPendingAnalyzing'
  | 'workspace.searchPendingSearching'
  | 'workspace.userRequest'
  | 'workspace.assistantResult'
  | 'workspace.readyTitle'
  | 'workspace.readyDescription'
  | 'workspace.composerPlaceholder'
  | 'workspace.attach'
  | 'workspace.send'
  | 'workspace.sending'
  | 'workspace.sendError'
  | 'workspace.authRequired'
  | 'workspace.csrfUnavailable'
  | 'workspace.filePreparing'
  | 'workspace.imagePreview.alt'
  | 'workspace.imagePreview.close'
  | 'workspace.imagePreview.open'
  | 'workspace.imagePreview.title'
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
  | 'workspace.preferences.resultLimit.summary'
  | 'workspace.preferences.timeframe'
  | 'workspace.preferences.timeframe.description'
  | 'workspace.preferences.timeframe.exact'
  | 'workspace.preferences.timeframe.exact.summary'
  | 'workspace.preferences.timeframe.sameUnit'
  | 'workspace.preferences.timeframe.sameUnit.summary'
  | 'workspace.preferences.timeframe.any.summary'
  | 'workspace.preferences.symbol'
  | 'workspace.preferences.symbol.description'
  | 'workspace.preferences.symbol.same'
  | 'workspace.preferences.symbol.same.summary'
  | 'workspace.preferences.symbol.any.summary'
  | 'workspace.preferences.assetClass'
  | 'workspace.preferences.assetClass.description'
  | 'workspace.preferences.assetClass.same'
  | 'workspace.preferences.assetClass.same.summary'
  | 'workspace.preferences.assetClass.any.summary'
  | 'workspace.preferences.instrumentType'
  | 'workspace.preferences.instrumentType.description'
  | 'workspace.preferences.instrumentType.same'
  | 'workspace.preferences.instrumentType.same.summary'
  | 'workspace.preferences.instrumentType.any.summary'
  | 'workspace.preferences.productForm'
  | 'workspace.preferences.productForm.description'
  | 'workspace.preferences.productForm.same'
  | 'workspace.preferences.productForm.same.summary'
  | 'workspace.preferences.productForm.any.summary'
  | 'workspace.preferences.any'
  | 'workspace.inputPattern.title'
  | 'workspace.inputPattern.details'
  | 'workspace.inputPattern.pointCount'
  | 'workspace.inputPattern.pointUnit'
  | 'workspace.inputPattern.confidence'
  | 'workspace.inputPattern.dateRange'
  | 'workspace.inputPattern.instrument'
  | 'workspace.inputPattern.equityInstrumentType'
  | 'workspace.inputPattern.extractionMethod.database'
  | 'workspace.inputPattern.extractionMethod.databaseWithImageTail'
  | 'workspace.inputPattern.extractionMethod.imageFallback'
  | 'workspace.inputPattern.unknown'
  | 'workspace.results.title'
  | 'workspace.results.countSuffix'
  | 'workspace.results.more'
  | 'workspace.results.needsInput'
  | 'workspace.results.needsInputDescription'
  | 'workspace.results.missingFields'
  | 'workspace.results.empty'
  | 'workspace.results.emptyDescription'
  | 'workspace.results.failed'
  | 'workspace.results.error.searchEngineUnavailable'
  | 'workspace.results.error.searchEngineTimeout'
  | 'workspace.results.error.imageAnalysisFailed'
  | 'workspace.results.error.patternExtractionFailed'
  | 'workspace.results.error.invalidRequest'
  | 'workspace.results.error.unknownSearchError'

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
    'workspace.searchPendingAnalyzing': '검색에 사용할 차트 패턴을 추출하고 있습니다.',
    'workspace.searchPendingSearching': '입력 패턴 분석을 마쳤습니다. 유사 구간을 검색하고 있습니다.',
    'workspace.userRequest': '사용자 요청',
    'workspace.assistantResult': '분석 응답',
    'workspace.readyTitle': '새 분석을 시작하세요',
    'workspace.readyDescription': '차트 이미지와 요청을 함께 보내면 이 작업실에 메시지로 저장됩니다.',
    'workspace.composerPlaceholder': '분석 요청을 입력하세요. 예: 최근 급등 이후 눌림목과 비슷한 구간을 찾아줘.',
    'workspace.attach': '이미지 첨부',
    'workspace.send': '보내기',
    'workspace.sending': '전송 중',
    'workspace.sendError': '전송에 실패했습니다. 입력 내용과 이미지는 유지되니 다시 시도하세요.',
    'workspace.authRequired': '로그인이 만료되었습니다. 다시 로그인해 주세요.',
    'workspace.csrfUnavailable': '보안 요청 정보를 준비하지 못했습니다. 페이지를 새로고침한 뒤 다시 시도하세요.',
    'workspace.filePreparing': '첨부 준비 중',
    'workspace.imagePreview.alt': '사용자 요청에 첨부된 차트 이미지',
    'workspace.imagePreview.close': '확대 이미지 닫기',
    'workspace.imagePreview.open': '첨부 이미지 크게 보기',
    'workspace.imagePreview.title': '첨부 이미지 미리보기',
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
    'workspace.preferences.resultLimit.summary': '최대 {count}개의 결과를 표시합니다.',
    'workspace.preferences.timeframe': '봉 단위',
    'workspace.preferences.timeframe.description': '업로드한 차트와 비교할 봉 단위 범위입니다.',
    'workspace.preferences.timeframe.exact': '완전 동일',
    'workspace.preferences.timeframe.exact.summary': '동일한 봉 사이즈 안에서만 검색합니다.',
    'workspace.preferences.timeframe.sameUnit': '같은 단위',
    'workspace.preferences.timeframe.sameUnit.summary': '같은 분/시간/일 단위 안에서 검색합니다.',
    'workspace.preferences.timeframe.any.summary': '모든 봉 단위를 함께 비교합니다.',
    'workspace.preferences.symbol': '심볼',
    'workspace.preferences.symbol.description': '같은 종목 안에서만 찾을지 정합니다.',
    'workspace.preferences.symbol.same': '같은 심볼',
    'workspace.preferences.symbol.same.summary': '같은 종목 안에서만 검색합니다.',
    'workspace.preferences.symbol.any.summary': '모든 심볼을 비교합니다.',
    'workspace.preferences.assetClass': '자산군',
    'workspace.preferences.assetClass.description': '주식, 코인 같은 자산군 범위를 정합니다.',
    'workspace.preferences.assetClass.same': '같은 자산군',
    'workspace.preferences.assetClass.same.summary': '같은 자산군 안에서만 검색합니다.',
    'workspace.preferences.assetClass.any.summary': '모든 자산군을 비교합니다.',
    'workspace.preferences.instrumentType': '정확한 상품 유형',
    'workspace.preferences.instrumentType.description': '보통주, 현물 페어, 무기한 선물처럼 정확한 상품 유형을 맞출지 정합니다.',
    'workspace.preferences.instrumentType.same': '정확한 유형 동일',
    'workspace.preferences.instrumentType.same.summary': '정확한 상품 유형이 같은 차트만 검색합니다.',
    'workspace.preferences.instrumentType.any.summary': '정확한 상품 유형을 제한하지 않습니다.',
    'workspace.preferences.productForm': '현물/선물 구분',
    'workspace.preferences.productForm.description': '현물성 상품과 파생상품을 같은 형태 안에서 찾을지 정합니다.',
    'workspace.preferences.productForm.same': '현물/선물 동일',
    'workspace.preferences.productForm.same.summary': '현물 또는 파생상품 형태가 같은 차트만 검색합니다.',
    'workspace.preferences.productForm.any.summary': '현물과 파생상품을 모두 비교합니다.',
    'workspace.preferences.any': '상관없음',
    'workspace.inputPattern.title': '검색에 사용된 입력 패턴',
    'workspace.inputPattern.details': '자세히 보기',
    'workspace.inputPattern.pointCount': '점 개수',
    'workspace.inputPattern.pointUnit': 'points',
    'workspace.inputPattern.confidence': '추출 신뢰도',
    'workspace.inputPattern.dateRange': '날짜 범위',
    'workspace.inputPattern.instrument': '종목',
    'workspace.inputPattern.equityInstrumentType': '종목 유형',
    'workspace.inputPattern.extractionMethod.database': 'DB 원본 데이터 기반',
    'workspace.inputPattern.extractionMethod.databaseWithImageTail': 'DB 데이터 + 이미지 보강',
    'workspace.inputPattern.extractionMethod.imageFallback': '이미지 인식 기반',
    'workspace.inputPattern.unknown': '확인 필요',
    'workspace.results.title': '유사 구간 검색 결과',
    'workspace.results.countSuffix': '개',
    'workspace.results.more': '5위 이후 결과 보기',
    'workspace.results.needsInput': '추가 정보가 필요합니다.',
    'workspace.results.needsInputDescription': '심볼, 봉 단위, 기간 정보를 보완한 뒤 다시 검색하세요.',
    'workspace.results.missingFields': '필요한 항목',
    'workspace.results.empty': '검색 결과가 없습니다.',
    'workspace.results.emptyDescription': '검색 범위를 넓히거나 다른 차트 이미지로 다시 시도하세요.',
    'workspace.results.failed': '검색에 실패했습니다.',
    'workspace.results.error.searchEngineUnavailable': '검색 엔진 서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.',
    'workspace.results.error.searchEngineTimeout': '검색 엔진의 응답 시간이 초과되었습니다. 잠시 후 다시 시도하세요.',
    'workspace.results.error.imageAnalysisFailed': '차트 이미지를 분석하지 못했습니다. 이미지가 선명한지 확인한 뒤 다시 시도하세요.',
    'workspace.results.error.patternExtractionFailed': '검색에 사용할 차트 패턴을 추출하지 못했습니다. 다른 차트 이미지로 다시 시도하세요.',
    'workspace.results.error.invalidRequest': '검색 요청이 올바르지 않습니다. 첨부 이미지와 검색 설정을 확인한 뒤 다시 시도하세요.',
    'workspace.results.error.unknownSearchError': '검색 중 알 수 없는 오류가 발생했습니다. 잠시 후 다시 시도하세요.',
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
    'workspace.searchPendingAnalyzing': 'Extracting the chart pattern to use for the search.',
    'workspace.searchPendingSearching': 'Input pattern analysis is complete. Searching for similar windows.',
    'workspace.userRequest': 'User request',
    'workspace.assistantResult': 'Analysis response',
    'workspace.readyTitle': 'Start a new analysis',
    'workspace.readyDescription': 'Send a chart image and request together to save them in this workspace.',
    'workspace.composerPlaceholder': 'Describe what to search for. Example: find similar pullbacks after a sharp impulse move.',
    'workspace.attach': 'Attach image',
    'workspace.send': 'Send',
    'workspace.sending': 'Sending',
    'workspace.sendError': 'Send failed. Your text and image are still here so you can retry.',
    'workspace.authRequired': 'Your session has expired. Please sign in again.',
    'workspace.csrfUnavailable': 'Could not prepare the secure request. Refresh the page and try again.',
    'workspace.filePreparing': 'Preparing attachment',
    'workspace.imagePreview.alt': 'Chart image attached to the user request',
    'workspace.imagePreview.close': 'Close enlarged image',
    'workspace.imagePreview.open': 'View attached image at full size',
    'workspace.imagePreview.title': 'Attached image preview',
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
    'workspace.preferences.resultLimit.summary': 'Shows up to {count} results.',
    'workspace.preferences.timeframe': 'Timeframe',
    'workspace.preferences.timeframe.description': 'Controls which timeframes are compared with the uploaded chart.',
    'workspace.preferences.timeframe.exact': 'Exact',
    'workspace.preferences.timeframe.exact.summary': 'Searches only matching candle sizes.',
    'workspace.preferences.timeframe.sameUnit': 'Same unit',
    'workspace.preferences.timeframe.sameUnit.summary': 'Searches within the same minute/hour/day unit.',
    'workspace.preferences.timeframe.any.summary': 'Compares all timeframes together.',
    'workspace.preferences.symbol': 'Symbol',
    'workspace.preferences.symbol.description': 'Choose whether to search only within the same symbol.',
    'workspace.preferences.symbol.same': 'Same symbol',
    'workspace.preferences.symbol.same.summary': 'Searches only within the same symbol.',
    'workspace.preferences.symbol.any.summary': 'Compares all symbols.',
    'workspace.preferences.assetClass': 'Asset class',
    'workspace.preferences.assetClass.description': 'Controls whether results stay within the same asset class.',
    'workspace.preferences.assetClass.same': 'Same asset class',
    'workspace.preferences.assetClass.same.summary': 'Searches only within the same asset class.',
    'workspace.preferences.assetClass.any.summary': 'Compares all asset classes.',
    'workspace.preferences.instrumentType': 'Exact instrument type',
    'workspace.preferences.instrumentType.description': 'Controls exact types such as common stock, spot pair, or perpetual future.',
    'workspace.preferences.instrumentType.same': 'Same exact type',
    'workspace.preferences.instrumentType.same.summary': 'Searches only the same exact instrument type.',
    'workspace.preferences.instrumentType.any.summary': 'Does not restrict the exact instrument type.',
    'workspace.preferences.productForm': 'Cash/derivative form',
    'workspace.preferences.productForm.description': 'Controls whether cash instruments and derivatives must stay within the same form.',
    'workspace.preferences.productForm.same': 'Same cash/derivative',
    'workspace.preferences.productForm.same.summary': 'Searches only the same cash or derivative form.',
    'workspace.preferences.productForm.any.summary': 'Compares cash instruments and derivatives.',
    'workspace.preferences.any': 'Any',
    'workspace.inputPattern.title': 'Input pattern used for search',
    'workspace.inputPattern.details': 'Details',
    'workspace.inputPattern.pointCount': 'Points',
    'workspace.inputPattern.pointUnit': 'points',
    'workspace.inputPattern.confidence': 'Extraction confidence',
    'workspace.inputPattern.dateRange': 'Date range',
    'workspace.inputPattern.instrument': 'Instrument',
    'workspace.inputPattern.equityInstrumentType': 'Instrument type',
    'workspace.inputPattern.extractionMethod.database': 'Based on original DB data',
    'workspace.inputPattern.extractionMethod.databaseWithImageTail': 'DB data + image enhancement',
    'workspace.inputPattern.extractionMethod.imageFallback': 'Based on image recognition',
    'workspace.inputPattern.unknown': 'Needs review',
    'workspace.results.title': 'Similar chart results',
    'workspace.results.countSuffix': 'results',
    'workspace.results.more': 'Show results after rank 4',
    'workspace.results.needsInput': 'More information is needed.',
    'workspace.results.needsInputDescription': 'Add the symbol, timeframe, or date range and search again.',
    'workspace.results.missingFields': 'Required fields',
    'workspace.results.empty': 'No search results.',
    'workspace.results.emptyDescription': 'Try a wider scope or another chart image.',
    'workspace.results.failed': 'Search failed.',
    'workspace.results.error.searchEngineUnavailable': 'Unable to connect to the search engine. Please try again in a moment.',
    'workspace.results.error.searchEngineTimeout': 'The search engine took too long to respond. Please try again in a moment.',
    'workspace.results.error.imageAnalysisFailed': "We couldn't analyze the chart image. Check that the image is clear and try again.",
    'workspace.results.error.patternExtractionFailed': "We couldn't extract a chart pattern for the search. Try again with a different chart image.",
    'workspace.results.error.invalidRequest': 'The search request is invalid. Check the attached image and search settings, then try again.',
    'workspace.results.error.unknownSearchError': 'An unexpected error occurred during the search. Please try again in a moment.',
  },
}
