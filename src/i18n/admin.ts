import type { LocalizedMessages } from './schema'

export type AdminMessageKey = keyof typeof adminKo

const adminKo = {
  'admin.nav': '관리자',
  'admin.badge': '관리자 센터',
  'admin.title': '운영 관리',
  'admin.subtitle': '서비스 운영에 필요한 대시보드와 관리 도구로 이동합니다.',
  'admin.sectionsTitle': '관리 도구',
  'admin.batchTitle': 'Binance 일일 배치',
  'admin.batchDescription': '날짜별 수집, 파일 적재, 집계, feature 생성 및 심볼 생명주기를 확인합니다.',
  'admin.openDashboard': '대시보드 열기',
} as const

const adminEn: Record<AdminMessageKey, string> = {
  'admin.nav': 'Admin',
  'admin.badge': 'Admin center',
  'admin.title': 'Operations administration',
  'admin.subtitle': 'Open dashboards and tools used to operate the service.',
  'admin.sectionsTitle': 'Administration tools',
  'admin.batchTitle': 'Binance daily batch',
  'admin.batchDescription': 'Review daily collection, file ingestion, aggregation, feature generation, and symbol lifecycle.',
  'admin.openDashboard': 'Open dashboard',
}

export const adminMessages: LocalizedMessages<AdminMessageKey> = {
  en: adminEn,
  ko: adminKo,
}
