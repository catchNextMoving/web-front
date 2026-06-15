import type { LocalizedMessages } from './schema'

export type AccountMessageKey =
  | 'account.title'
  | 'account.loginRequiredDescription'
  | 'account.heroEyebrow'
  | 'account.heroDescription'
  | 'account.tokenBalance'
  | 'account.verificationEyebrow'
  | 'account.verificationTitle'
  | 'account.verificationCompleteDescription'
  | 'account.verificationIncompleteDescription'
  | 'account.verificationCompleteStatus'
  | 'account.verificationIncompleteStatus'
  | 'account.verificationCta'
  | 'account.profileEyebrow'
  | 'account.profileTitle'
  | 'account.name'
  | 'account.email'
  | 'account.phoneNumber'
  | 'account.noData'
  | 'account.status'
  | 'account.defaultStatus'
  | 'account.paymentEyebrow'
  | 'account.paymentTitle'
  | 'account.paymentDescription'
  | 'account.paymentPreparing'
  | 'account.usageEyebrow'
  | 'account.usageTitle'
  | 'account.usageEmpty'

export const accountMessages: LocalizedMessages<AccountMessageKey> = {
  ko: {
    'account.title': '마이페이지',
    'account.loginRequiredDescription': '본인 정보와 결제 내역을 확인하려면 로그인이 필요합니다.',
    'account.heroEyebrow': 'My account',
    'account.heroDescription': '인증 상태, 보유 토큰, 결제 정보를 한 곳에서 확인합니다.',
    'account.tokenBalance': '보유 토큰',
    'account.verificationEyebrow': 'Phone verification',
    'account.verificationTitle': '휴대폰 본인인증',
    'account.verificationCompleteDescription': '본인인증이 완료된 계정입니다.',
    'account.verificationIncompleteDescription': '인증을 완료하면 무료 토큰 3개를 받을 수 있습니다.',
    'account.verificationCompleteStatus': '인증 완료',
    'account.verificationIncompleteStatus': '미인증',
    'account.verificationCta': '본인인증하고 토큰 받기',
    'account.profileEyebrow': 'Profile',
    'account.profileTitle': '기본 정보',
    'account.name': '이름',
    'account.email': '이메일',
    'account.phoneNumber': '휴대전화번호',
    'account.noData': '데이터가 없습니다.',
    'account.status': '계정 상태',
    'account.defaultStatus': 'active',
    'account.paymentEyebrow': 'Payment',
    'account.paymentTitle': '결제 정보',
    'account.paymentDescription': 'PortOne 결제 연동이 확정되면 토큰 충전, 결제 내역, 환불 상태가 이 영역에 표시됩니다.',
    'account.paymentPreparing': '결제 내역 준비 중',
    'account.usageEyebrow': 'Usage',
    'account.usageTitle': '토큰 사용 내역',
    'account.usageEmpty': '아직 표시할 토큰 사용 내역이 없습니다.',
  },
  en: {
    'account.title': 'My Page',
    'account.loginRequiredDescription': 'Sign in to review your profile and payment history.',
    'account.heroEyebrow': 'My account',
    'account.heroDescription': 'Review verification status, token balance, and payment information in one place.',
    'account.tokenBalance': 'Token balance',
    'account.verificationEyebrow': 'Phone verification',
    'account.verificationTitle': 'Phone verification',
    'account.verificationCompleteDescription': 'Identity verification is complete for this account.',
    'account.verificationIncompleteDescription': 'Complete verification to receive 3 free tokens.',
    'account.verificationCompleteStatus': 'Verified',
    'account.verificationIncompleteStatus': 'Not verified',
    'account.verificationCta': 'Verify and receive tokens',
    'account.profileEyebrow': 'Profile',
    'account.profileTitle': 'Profile',
    'account.name': 'Name',
    'account.email': 'Email',
    'account.phoneNumber': 'Phone number',
    'account.noData': 'No data.',
    'account.status': 'Account status',
    'account.defaultStatus': 'active',
    'account.paymentEyebrow': 'Payment',
    'account.paymentTitle': 'Payment information',
    'account.paymentDescription':
      'Token top-ups, payment history, and refund status will appear here after the PortOne payment integration is finalized.',
    'account.paymentPreparing': 'Payment history coming soon',
    'account.usageEyebrow': 'Usage',
    'account.usageTitle': 'Token usage history',
    'account.usageEmpty': 'There is no token usage history to display yet.',
  },
}
