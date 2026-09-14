import type { LocalizedMessages } from '../../shared/i18n/schema'

export type IdentityMessageKey =
  | 'identity.redirect.eyebrow'
  | 'identity.redirect.checkingTitle'
  | 'identity.redirect.completedTitle'
  | 'identity.redirect.attentionTitle'
  | 'identity.redirect.checkingMessage'
  | 'identity.redirect.failed'
  | 'identity.redirect.notFound'
  | 'identity.redirect.completed'
  | 'identity.redirect.completedWithTrial'
  | 'identity.redirect.completedDuplicate'
  | 'identity.redirect.notVerified'
  | 'identity.redirect.confirmFailed'
  | 'identity.redirect.accountLink'
  | 'identity.redirect.homeLink'
  | 'identity.toast.completed'
  | 'identity.toast.completedWithTrial'
  | 'identity.toast.completedDuplicate'
  | 'identity.toast.windowPending'
  | 'identity.toast.failed'

export const identityMessages: LocalizedMessages<IdentityMessageKey> = {
  ko: {
    'identity.redirect.eyebrow': '본인인증',
    'identity.redirect.checkingTitle': '본인인증 확인 중',
    'identity.redirect.completedTitle': '본인인증 완료',
    'identity.redirect.attentionTitle': '확인이 필요합니다',
    'identity.redirect.checkingMessage': '본인인증 결과를 확인하고 있습니다.',
    'identity.redirect.failed': '본인인증이 완료되지 않았습니다.',
    'identity.redirect.notFound': '확인할 본인인증 결과가 없습니다.',
    'identity.redirect.completed': '본인인증이 완료되었습니다.',
    'identity.redirect.completedWithTrial': '본인인증이 완료되었고 무료 토큰 3개가 지급되었습니다.',
    'identity.redirect.completedDuplicate': '본인인증은 완료되었지만 이미 무료 토큰을 받은 인증 정보입니다.',
    'identity.redirect.notVerified': '본인인증 결과가 완료 상태가 아닙니다.',
    'identity.redirect.confirmFailed': '본인인증 결과 확인에 실패했습니다.',
    'identity.redirect.accountLink': '마이페이지',
    'identity.redirect.homeLink': '홈으로',
    'identity.toast.completed': '본인인증이 완료되었습니다.',
    'identity.toast.completedWithTrial': '본인인증이 완료되어 무료 토큰 3개가 지급되었습니다.',
    'identity.toast.completedDuplicate': '본인인증은 완료되었지만 이미 무료 토큰을 받은 인증 정보입니다.',
    'identity.toast.windowPending': '인증창에서 본인인증을 계속 진행해 주세요.',
    'identity.toast.failed': '본인인증에 실패했습니다. 다시 시도해 주세요.',
  },
  en: {
    'identity.redirect.eyebrow': 'Identity verification',
    'identity.redirect.checkingTitle': 'Checking identity verification',
    'identity.redirect.completedTitle': 'Identity verified',
    'identity.redirect.attentionTitle': 'Needs attention',
    'identity.redirect.checkingMessage': 'Checking the identity verification result.',
    'identity.redirect.failed': 'Identity verification was not completed.',
    'identity.redirect.notFound': 'No identity verification result was found.',
    'identity.redirect.completed': 'Identity verification is complete.',
    'identity.redirect.completedWithTrial': 'Identity verification is complete and 3 free tokens were granted.',
    'identity.redirect.completedDuplicate': 'Identity verification is complete, but this identity already received free tokens.',
    'identity.redirect.notVerified': 'The identity verification result is not verified.',
    'identity.redirect.confirmFailed': 'Could not confirm identity verification.',
    'identity.redirect.accountLink': 'My account',
    'identity.redirect.homeLink': 'Home',
    'identity.toast.completed': 'Identity verification is complete.',
    'identity.toast.completedWithTrial': 'Identity verification is complete and 3 free tokens were granted.',
    'identity.toast.completedDuplicate': 'Identity verification is complete, but this identity already received free tokens.',
    'identity.toast.windowPending': 'Continue identity verification in the verification window.',
    'identity.toast.failed': 'Identity verification failed. Please try again.',
  },
}
