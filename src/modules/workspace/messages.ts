import type { LocalizedMessages } from '../../shared/i18n/schema'

export type WorkspaceMessageKey =
  | 'workspace.title'
  | 'workspace.subtitle'
  | 'workspace.history'
  | 'workspace.closeSessions'
  | 'workspace.promptLabel'
  | 'workspace.mobileComposerPlaceholder'
  | 'workspace.newSearch'
  | 'workspace.noHistory'
  | 'workspace.historyLoading'
  | 'workspace.historyError'
  | 'workspace.messagesLoading'
  | 'workspace.messagesError'
  | 'workspace.searchPendingAnalyzing'
  | 'workspace.searchPendingSearching'
  | 'workspace.userRequest'
  | 'workspace.userRequestImageNames'
  | 'workspace.assistantResult'
  | 'workspace.readyTitle'
  | 'workspace.readyDescription'
  | 'workspace.searchRateLimitNotice'
  | 'workspace.betaTitle'
  | 'workspace.betaDescription'
  | 'workspace.cleanChartTitle'
  | 'workspace.cleanChartDescription'
  | 'workspace.preferenceGuideTitle'
  | 'workspace.coverageTitle'
  | 'workspace.coverageMarkets'
  | 'workspace.coverageTimeframes'
  | 'workspace.coverageFuture'
  | 'workspace.coverageStockInput'
  | 'workspace.composerPlaceholder'
  | 'workspace.attach'
  | 'workspace.send'
  | 'workspace.sending'
  | 'workspace.sendError'
  | 'workspace.searchRateLimitExceeded'
  | 'workspace.searchRateLimitRetryAfter'
  | 'workspace.authRequired'
  | 'workspace.csrfUnavailable'
  | 'workspace.searchEngineVersionForbidden'
  | 'workspace.searchEngineVersionUnavailable'
  | 'workspace.filePreparing'
  | 'workspace.removeAttachment'
  | 'workspace.imagePreview.alt'
  | 'workspace.imagePreview.close'
  | 'workspace.imagePreview.open'
  | 'workspace.imagePreview.title'
  | 'workspace.loginRequiredTitle'
  | 'workspace.loginRequiredDescription'
  | 'workspace.threadActions'
  | 'workspace.threadRename'
  | 'workspace.threadRenameTitle'
  | 'workspace.threadRenameDescription'
  | 'workspace.threadRenameLabel'
  | 'workspace.threadRenamePlaceholder'
  | 'workspace.threadRenameCancel'
  | 'workspace.threadRenameSubmit'
  | 'workspace.threadRenaming'
  | 'workspace.threadRenameRequired'
  | 'workspace.threadRenameTooLong'
  | 'workspace.threadRenameError'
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
  | 'workspace.preferences.engineVersion'
  | 'workspace.preferences.engineVersion.description'
  | 'workspace.preferences.engineVersion.loading'
  | 'workspace.preferences.engineVersion.loadError'
  | 'workspace.preferences.engineVersion.retry'
  | 'workspace.preferences.engineVersion.selectedSummary'
  | 'workspace.preferences.engineVersion.unavailableSummary'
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
  | 'workspace.results.imageReplacement'
  | 'workspace.results.imageReplacementDescription'
  | 'workspace.results.missingFields'
  | 'workspace.results.missingField.symbol'
  | 'workspace.results.missingField.timeframe'
  | 'workspace.results.missingField.assetClass'
  | 'workspace.results.missingField.instrumentType'
  | 'workspace.results.missingField.productForm'
  | 'workspace.results.missingField.image'
  | 'workspace.results.empty'
  | 'workspace.results.emptyDescription'
  | 'workspace.results.failed'
  | 'workspace.results.error.searchCapacityExceeded'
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
    'workspace.closeSessions': '분석 세션 닫기',
    'workspace.promptLabel': '검색 요청',
    'workspace.mobileComposerPlaceholder': '요청을 입력하세요',
    'workspace.newSearch': '새 분석',
    'workspace.noHistory': '저장된 분석 세션이 없습니다.',
    'workspace.historyLoading': '분석 세션을 불러오는 중입니다.',
    'workspace.historyError': '분석 세션을 불러오지 못했습니다.',
    'workspace.messagesLoading': '메시지를 불러오는 중입니다.',
    'workspace.messagesError': '메시지를 불러오지 못했습니다.',
    'workspace.searchPendingAnalyzing': '검색에 사용할 차트 패턴을 추출하고 있습니다.',
    'workspace.searchPendingSearching': '입력 패턴 분석을 마쳤습니다. 유사 구간을 검색하고 있습니다.',
    'workspace.userRequest': '사용자 요청',
    'workspace.userRequestImageNames': '첨부 이미지 원본 파일명',
    'workspace.assistantResult': '분석 응답',
    'workspace.readyTitle': '새 분석을 시작하세요',
    'workspace.readyDescription': '차트 이미지와 요청을 함께 보내면 이 작업실에 메시지로 저장됩니다.',
    'workspace.searchRateLimitNotice': '현재 검색은 1시간에 20회로 제한합니다.',
    'workspace.betaTitle': '베타 버전 안내',
    'workspace.betaDescription': '현재 베타 버전으로 운영 중이며 검색 품질이 매끄럽지 않을 수 있습니다.',
    'workspace.cleanChartTitle': '깨끗한 원본 차트를 사용해 주세요',
    'workspace.cleanChartDescription': '추세선이나 도형 표시가 없는 차트 이미지를 첨부하면 패턴 인식 정확도가 높아집니다.',
    'workspace.preferenceGuideTitle': '검색 옵션 안내',
    'workspace.coverageTitle': '현재 검색 결과 지원 범위',
    'workspace.coverageMarkets': '검색 결과는 Binance 현물과 USDT-M 무기한 선물 차트를 지원합니다.',
    'workspace.coverageTimeframes': '지원 봉은 1시간봉, 4시간봉, 1일봉, 3일봉, 1주봉이며, BTCUSDT와 ETHUSDT는 5분봉, 15분봉, 30분봉도 추가로 지원합니다.',
    'workspace.coverageFuture': '그 밖의 봉 단위와 한국·미국 주식 차트 결과는 추후 지원할 예정입니다.',
    'workspace.coverageStockInput': '주식 차트 이미지도 검색 이미지로 첨부하여 유사한 코인 차트를 찾을 수 있습니다. 다만 현재 결과에는 주식 차트가 반환되지 않고 지원 범위 내 Binance 코인 차트만 표시됩니다.',
    'workspace.composerPlaceholder': '이미지를 붙여넣거나(Ctrl+V / ⌘V) 분석 요청을 입력하세요.',
    'workspace.attach': '이미지 첨부',
    'workspace.send': '보내기',
    'workspace.sending': '전송 중',
    'workspace.sendError': '전송에 실패했습니다. 입력 내용과 이미지는 유지되니 다시 시도하세요.',
    'workspace.searchRateLimitExceeded': '최근 검색 요청 한도를 초과했습니다. 입력한 문구와 이미지는 그대로 유지됩니다.',
    'workspace.searchRateLimitRetryAfter': '{time} 후 다시 시도할 수 있습니다.',
    'workspace.authRequired': '로그인이 만료되었습니다. 다시 로그인해 주세요.',
    'workspace.csrfUnavailable': '보안 요청 정보를 준비하지 못했습니다. 페이지를 새로고침한 뒤 다시 시도하세요.',
    'workspace.searchEngineVersionForbidden': '이 계정에서는 선택한 검색 엔진 버전을 사용할 수 없습니다. 페이지를 새로고침해 권한을 확인해 주세요.',
    'workspace.searchEngineVersionUnavailable': '선택한 검색 엔진 버전을 현재 사용할 수 없습니다. 다른 버전을 선택한 뒤 다시 시도해 주세요.',
    'workspace.filePreparing': '첨부 준비 중',
    'workspace.removeAttachment': '첨부 이미지 제거',
    'workspace.imagePreview.alt': '사용자 요청에 첨부된 차트 이미지',
    'workspace.imagePreview.close': '확대 이미지 닫기',
    'workspace.imagePreview.open': '첨부 이미지 크게 보기',
    'workspace.imagePreview.title': '첨부 이미지 미리보기',
    'workspace.loginRequiredTitle': '작업실은 로그인이 필요합니다',
    'workspace.loginRequiredDescription': '차트 이미지 검색 세션과 메시지는 로그인한 계정에 저장됩니다.',
    'workspace.threadActions': '세션 작업',
    'workspace.threadRename': '이름변경',
    'workspace.threadRenameTitle': '세션 이름변경',
    'workspace.threadRenameDescription': '목록에서 알아보기 쉽도록 분석 세션의 이름을 변경합니다.',
    'workspace.threadRenameLabel': '새 세션 이름',
    'workspace.threadRenamePlaceholder': '세션 이름을 입력하세요.',
    'workspace.threadRenameCancel': '취소',
    'workspace.threadRenameSubmit': '변경하기',
    'workspace.threadRenaming': '변경 중',
    'workspace.threadRenameRequired': '세션 이름을 입력해 주세요.',
    'workspace.threadRenameTooLong': '세션 이름은 40자 이하여야 합니다.',
    'workspace.threadRenameError': '세션 이름을 변경하지 못했습니다. 잠시 후 다시 시도하세요.',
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
    'workspace.preferences.timeframe.exact.summary': '동일한 봉 사이즈 안에서만 검색합니다. 예: 1시간봉 → 1시간봉',
    'workspace.preferences.timeframe.sameUnit': '같은 단위',
    'workspace.preferences.timeframe.sameUnit.summary': '같은 분/시간/일 단위 안에서 검색합니다. 예: 1시간봉 → 모든 시간봉',
    'workspace.preferences.timeframe.any.summary': '입력 봉과 상관없이 모든 지원 봉을 비교합니다. 예: 전체 지원 봉',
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
    'workspace.preferences.any': '상관 없음',
    'workspace.preferences.engineVersion': '검색 엔진 버전',
    'workspace.preferences.engineVersion.description': '관리자 검색에 사용할 검색 엔진 버전을 선택합니다.',
    'workspace.preferences.engineVersion.loading': '사용 가능한 검색 엔진 버전을 확인하고 있습니다.',
    'workspace.preferences.engineVersion.loadError': '검색 엔진 버전을 불러오지 못했습니다.',
    'workspace.preferences.engineVersion.retry': '다시 불러오기',
    'workspace.preferences.engineVersion.selectedSummary': '이 엔진으로 검색합니다.',
    'workspace.preferences.engineVersion.unavailableSummary': '현재 선택할 수 없습니다.',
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
    'workspace.results.needsInputDescription': '검색에 필요한 차트 정보를 보완한 뒤 다시 검색하세요.',
    'workspace.results.imageReplacement': '다른 차트 이미지를 첨부해 주세요',
    'workspace.results.imageReplacementDescription': '차트정보를 인식할 수 없습니다. 다른 이미지를 첨부해 주세요.',
    'workspace.results.missingFields': '필요한 항목',
    'workspace.results.missingField.symbol': '종목(심볼)',
    'workspace.results.missingField.timeframe': '봉 단위',
    'workspace.results.missingField.assetClass': '자산군',
    'workspace.results.missingField.instrumentType': '상품 유형',
    'workspace.results.missingField.productForm': '현물/파생상품 구분',
    'workspace.results.missingField.image': '차트 이미지',
    'workspace.results.empty': '검색 결과가 없습니다.',
    'workspace.results.emptyDescription': '검색 범위를 넓히거나 다른 차트 이미지로 다시 시도하세요.',
    'workspace.results.failed': '검색에 실패했습니다.',
    'workspace.results.error.searchCapacityExceeded': '현재 검색 요청이 많습니다. 잠시 후 다시 시도해 주세요.',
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
    'workspace.closeSessions': 'Close analysis sessions',
    'workspace.promptLabel': 'Search request',
    'workspace.mobileComposerPlaceholder': 'Enter your request',
    'workspace.newSearch': 'New analysis',
    'workspace.noHistory': 'No saved analysis sessions.',
    'workspace.historyLoading': 'Loading analysis sessions.',
    'workspace.historyError': 'Could not load analysis sessions.',
    'workspace.messagesLoading': 'Loading messages.',
    'workspace.messagesError': 'Could not load messages.',
    'workspace.searchPendingAnalyzing': 'Extracting the chart pattern to use for the search.',
    'workspace.searchPendingSearching': 'Input pattern analysis is complete. Searching for similar windows.',
    'workspace.userRequest': 'User request',
    'workspace.userRequestImageNames': 'Original uploaded image filenames',
    'workspace.assistantResult': 'Analysis response',
    'workspace.readyTitle': 'Start a new analysis',
    'workspace.readyDescription': 'Send a chart image and request together to save them in this workspace.',
    'workspace.searchRateLimitNotice': 'Searches are currently limited to 20 per hour.',
    'workspace.betaTitle': 'Beta version notice',
    'workspace.betaDescription': 'This service is currently in beta, so search quality may not always be smooth or consistent.',
    'workspace.cleanChartTitle': 'Use a clean original chart',
    'workspace.cleanChartDescription': 'For more accurate pattern recognition, attach a chart image without trendlines or drawing overlays.',
    'workspace.preferenceGuideTitle': 'Search option guide',
    'workspace.coverageTitle': 'Current search-result coverage',
    'workspace.coverageMarkets': 'Search results currently support Binance Spot and USDT-M perpetual futures charts.',
    'workspace.coverageTimeframes': 'Supported timeframes are 1h, 4h, 1d, 3d, and 1w. BTCUSDT and ETHUSDT additionally support 5m, 15m, and 30m.',
    'workspace.coverageFuture': 'Other timeframes and Korean or U.S. stock-chart results are planned for future support.',
    'workspace.coverageStockInput': 'You can upload a stock chart image to find similarly shaped crypto charts. However, current results return only supported Binance crypto charts, not stock charts.',
    'workspace.composerPlaceholder': 'Paste an image (Ctrl+V / ⌘V) or describe what to search for.',
    'workspace.attach': 'Attach image',
    'workspace.send': 'Send',
    'workspace.sending': 'Sending',
    'workspace.sendError': 'Send failed. Your text and image are still here so you can retry.',
    'workspace.searchRateLimitExceeded': 'You have reached the recent search request limit. Your text and image have been kept.',
    'workspace.searchRateLimitRetryAfter': 'You can try again in {time}.',
    'workspace.authRequired': 'Your session has expired. Please sign in again.',
    'workspace.csrfUnavailable': 'Could not prepare the secure request. Refresh the page and try again.',
    'workspace.searchEngineVersionForbidden': 'This account cannot use the selected search engine version. Refresh the page to check your access.',
    'workspace.searchEngineVersionUnavailable': 'The selected search engine version is currently unavailable. Choose another version and try again.',
    'workspace.filePreparing': 'Preparing attachment',
    'workspace.removeAttachment': 'Remove attached image',
    'workspace.imagePreview.alt': 'Chart image attached to the user request',
    'workspace.imagePreview.close': 'Close enlarged image',
    'workspace.imagePreview.open': 'View attached image at full size',
    'workspace.imagePreview.title': 'Attached image preview',
    'workspace.loginRequiredTitle': 'Sign in to use the workspace',
    'workspace.loginRequiredDescription': 'Chart image search sessions and messages are saved to your account.',
    'workspace.threadActions': 'Session actions',
    'workspace.threadRename': 'Rename',
    'workspace.threadRenameTitle': 'Rename session',
    'workspace.threadRenameDescription': 'Change the analysis session name so it is easier to recognize in the list.',
    'workspace.threadRenameLabel': 'New session name',
    'workspace.threadRenamePlaceholder': 'Enter a session name.',
    'workspace.threadRenameCancel': 'Cancel',
    'workspace.threadRenameSubmit': 'Save name',
    'workspace.threadRenaming': 'Saving',
    'workspace.threadRenameRequired': 'Enter a session name.',
    'workspace.threadRenameTooLong': 'Session names must be 40 characters or fewer.',
    'workspace.threadRenameError': 'Could not rename the session. Please try again in a moment.',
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
    'workspace.preferences.timeframe.exact.summary': 'Searches only matching candle sizes. Example: 1h → 1h.',
    'workspace.preferences.timeframe.sameUnit': 'Same unit',
    'workspace.preferences.timeframe.sameUnit.summary': 'Searches within the same minute/hour/day unit. Example: 1h → all supported hourly timeframes.',
    'workspace.preferences.timeframe.any.summary': 'Compares all supported timeframes regardless of the input. Example: all supported timeframes.',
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
    'workspace.preferences.engineVersion': 'Search engine version',
    'workspace.preferences.engineVersion.description': 'Selects the search engine version used for administrator searches.',
    'workspace.preferences.engineVersion.loading': 'Checking available search engine versions.',
    'workspace.preferences.engineVersion.loadError': 'Could not load search engine versions.',
    'workspace.preferences.engineVersion.retry': 'Try again',
    'workspace.preferences.engineVersion.selectedSummary': 'Uses this engine for the search.',
    'workspace.preferences.engineVersion.unavailableSummary': 'This engine is currently unavailable.',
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
    'workspace.results.needsInputDescription': 'Add the required chart details and search again.',
    'workspace.results.imageReplacement': 'Attach another chart image',
    'workspace.results.imageReplacementDescription': "We couldn't recognize chart information. Please attach another image.",
    'workspace.results.missingFields': 'Required fields',
    'workspace.results.missingField.symbol': 'Symbol',
    'workspace.results.missingField.timeframe': 'Timeframe',
    'workspace.results.missingField.assetClass': 'Asset class',
    'workspace.results.missingField.instrumentType': 'Instrument type',
    'workspace.results.missingField.productForm': 'Cash/derivative form',
    'workspace.results.missingField.image': 'Chart image',
    'workspace.results.empty': 'No search results.',
    'workspace.results.emptyDescription': 'Try a wider scope or another chart image.',
    'workspace.results.failed': 'Search failed.',
    'workspace.results.error.searchCapacityExceeded': 'Search traffic is currently high. Please try again shortly.',
    'workspace.results.error.searchEngineUnavailable': 'Unable to connect to the search engine. Please try again in a moment.',
    'workspace.results.error.searchEngineTimeout': 'The search engine took too long to respond. Please try again in a moment.',
    'workspace.results.error.imageAnalysisFailed': "We couldn't analyze the chart image. Check that the image is clear and try again.",
    'workspace.results.error.patternExtractionFailed': "We couldn't extract a chart pattern for the search. Try again with a different chart image.",
    'workspace.results.error.invalidRequest': 'The search request is invalid. Check the attached image and search settings, then try again.',
    'workspace.results.error.unknownSearchError': 'An unexpected error occurred during the search. Please try again in a moment.',
  },
}
