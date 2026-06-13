import type { LocalizedMessages } from './schema'

export type AuthMessageKey =
  | 'auth.callbackLoading'
  | 'auth.google'
  | 'auth.loginFailed'
  | 'auth.loginRequired'
  | 'auth.logout'
  | 'auth.logoutFailed'
  | 'auth.phoneVerificationPromptBadge'
  | 'auth.phoneVerificationPromptClose'
  | 'auth.phoneVerificationPromptDescription'
  | 'auth.phoneVerificationPromptLater'
  | 'auth.phoneVerificationPromptStart'
  | 'auth.phoneVerificationPromptTitleSuffix'
  | 'auth.phoneVerificationStartFailed'
  | 'auth.phoneVerificationStartPending'
  | 'auth.signedInAs'

export const authMessages: LocalizedMessages<AuthMessageKey> = {
  ko: {
    'auth.callbackLoading': '로그인 상태를 확인하고 있습니다.',
    'auth.google': 'Google로 로그인',
    'auth.loginFailed': '로그인을 완료하지 못했습니다. 잠시 후 다시 시도하세요.',
    'auth.loginRequired': '로그인이 필요한 기능입니다.',
    'auth.logout': '로그아웃',
    'auth.logoutFailed': '로그아웃을 완료하지 못했습니다. 잠시 후 다시 시도하세요.',
    'auth.phoneVerificationPromptBadge': 'Welcome reward',
    'auth.phoneVerificationPromptClose': '닫기',
    'auth.phoneVerificationPromptDescription':
      '휴대폰 본인인증을 완료하면 차트 검색에 사용할 수 있는 무료 토큰을 지급해 드립니다. 지금 하지 않아도 마이페이지에서 언제든 다시 진행할 수 있어요.',
    'auth.phoneVerificationPromptLater': '나중에 하기',
    'auth.phoneVerificationPromptStart': '지금 인증하기',
    'auth.phoneVerificationPromptTitleSuffix': '님, 본인인증하고 무료 토큰 3개를 받으세요.',
    'auth.phoneVerificationStartFailed': '본인인증을 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    'auth.phoneVerificationStartPending': '본인인증 요청을 시작했습니다. 인증창 연동은 백엔드 응답이 확정되면 바로 연결됩니다.',
    'auth.signedInAs': '로그인 계정',
  },
  en: {
    'auth.callbackLoading': 'Checking your login status.',
    'auth.google': 'Continue with Google',
    'auth.loginFailed': 'Could not complete login. Please try again shortly.',
    'auth.loginRequired': 'Sign in to use this feature.',
    'auth.logout': 'Log out',
    'auth.logoutFailed': 'Could not log out. Please try again shortly.',
    'auth.phoneVerificationPromptBadge': 'Welcome reward',
    'auth.phoneVerificationPromptClose': 'Close',
    'auth.phoneVerificationPromptDescription':
      'Complete phone verification to receive free tokens for chart searches. You can also do this later from My Page.',
    'auth.phoneVerificationPromptLater': 'Later',
    'auth.phoneVerificationPromptStart': 'Verify now',
    'auth.phoneVerificationPromptTitleSuffix': ', verify your identity and get 3 free tokens.',
    'auth.phoneVerificationStartFailed': 'Could not start identity verification. Please try again shortly.',
    'auth.phoneVerificationStartPending':
      'Identity verification has started. The verification window will be connected once the backend response is finalized.',
    'auth.signedInAs': 'Signed in as',
  },
}
