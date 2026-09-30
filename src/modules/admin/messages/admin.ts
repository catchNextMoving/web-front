export type AdminMessageKey = keyof typeof adminKo

const adminKo = {
  'admin.nav': '관리자',
  'admin.grafanaNav': '모니터링',
  'admin.badge': '관리자 센터',
  'admin.title': '운영 관리',
  'admin.subtitle': '서비스 운영에 필요한 대시보드와 관리 도구로 이동합니다.',
  'admin.sectionsTitle': '관리 도구',
  'admin.batchTitle': 'Binance 배치 운영',
  'admin.batchDescription': '일일 배치와 월별 누락분 복구를 실행하고, 처리 상태와 심볼 생명주기를 확인합니다.',
  'admin.openDashboard': '대시보드 열기',
  'admin.usersTitle': '사용자 관리',
  'admin.usersDescription': '전체 사용자 통계와 이용 횟수를 확인하고 매매일지 보존 등급과 기간을 설정합니다.',
  'admin.openUsers': '사용자 관리 열기',
} as const

export const adminMessages = adminKo
