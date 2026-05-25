import type { LocalizedMessages } from './schema'

export type AuthMessageKey =
  | 'auth.callbackLoading'
  | 'auth.google'
  | 'auth.loginFailed'
  | 'auth.loginRequired'
  | 'auth.logout'
  | 'auth.logoutFailed'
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
    'auth.phoneVerificationStartFailed': 'Could not start identity verification. Please try again shortly.',
    'auth.phoneVerificationStartPending':
      'Identity verification has started. The verification window will be connected once the backend response is finalized.',
    'auth.signedInAs': 'Signed in as',
  },
}
