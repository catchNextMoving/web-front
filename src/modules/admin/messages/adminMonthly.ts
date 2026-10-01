const ko = {
  'adminMonthly.resultUnknown': '실행 요청 결과를 확인하지 못했습니다.',
  'adminMonthly.description': '일일 배치 또는 월별 누락분 복구를 요청하고, 공통 요청 이력에서 진행 상태를 확인합니다.',
  'adminMonthly.periodType': '실행 종류',
  'adminMonthly.daily': '일일 배치',
  'adminMonthly.monthly': '월별 누락분 복구',
  'adminMonthly.targetMonth': 'UTC 대상 월',
  'adminMonthly.targetHint': '현재 UTC 월보다 이전의 월만 선택할 수 있습니다.',
  'adminMonthly.fixedIntervals': 'USDT 기준으로 원본 5m·1h·1d와 파생봉을 복구하고 Feature를 생성합니다. 기준봉과 처리 단계는 서버 정책에 따라 고정됩니다.',
  'adminMonthly.allWarning': '선택 시장의 과거 카탈로그 전체를 검사합니다. 현재 비거래 심볼도 포함되며, 대상 월 원본이 있는 범위만 복구합니다. 실행 범위가 클 수 있습니다.',
  'adminMonthly.submit': '월별 복구 요청',
  'adminMonthly.monthRequired': '복구할 UTC 대상 월을 선택하세요.',
  'adminMonthly.monthInvalid': '현재 UTC 월보다 이전의 유효한 월을 선택하세요.',
  'adminMonthly.uncertainRequest': '요청이 저장되었을 수 있습니다. 다시 제출하기 전에 요청 이력을 새로고침해 같은 범위의 요청이 있는지 확인하세요.',
  'adminMonthly.waitingForLock': '다른 월별 복구 작업의 잠금 해제를 기다리고 있습니다. 호스트 재시도 대상이며 아직 실행이 시작되지 않았습니다.',
  'adminMonthly.progress': '월별 복구 진행 확인',
  'adminMonthly.inspect': '연결된 실행 및 복구 상태 조회',
  'adminMonthly.noExecution': '연결된 실행이 아직 없습니다',
  'adminMonthly.noExecutionHint': '실행 시작 전이거나 잠금 대기 중일 수 있습니다. 요청 상태를 확인하고 새로고침하세요.',
  'adminMonthly.latestExecution': '이 요청과 연결된 가장 최근 실행입니다. 실행 당시 처리 결과와 현재 월 전체 복구 상태를 구분해서 확인하세요.',
  'adminMonthly.refresh': '복구 상태 새로고침',
  'adminMonthly.retryHint': '실패 단계와 오류를 확인한 뒤 같은 범위로 새 요청을 보내면 완료된 단계는 보존하고 미완료 단계부터 재개합니다. 원본 부재나 재시도 한도 소진은 원인 조치가 필요할 수 있습니다.',
} as const

export type AdminMonthlyMessageKey = keyof typeof ko
export const adminMonthlyMessages = ko
