import type { LocalizedMessages } from './schema'

export type AuthMessageKey =
  | 'auth.callbackLoading'
  | 'auth.google'
  | 'auth.loginFailed'
  | 'auth.logout'
  | 'auth.logoutFailed'
  | 'auth.signedInAs'

export const authMessages: LocalizedMessages<AuthMessageKey> = {
  ko: {
    'auth.callbackLoading': '로그인 상태를 확인하고 있습니다.',
    'auth.google': 'Google로 로그인',
    'auth.loginFailed': '로그인을 완료하지 못했습니다. 잠시 후 다시 시도하세요.',
    'auth.logout': '로그아웃',
    'auth.logoutFailed': '로그아웃을 완료하지 못했습니다. 잠시 후 다시 시도하세요.',
    'auth.signedInAs': '로그인 계정',
  },
  en: {
    'auth.callbackLoading': 'Checking your login status.',
    'auth.google': 'Continue with Google',
    'auth.loginFailed': 'Could not complete login. Please try again shortly.',
    'auth.logout': 'Log out',
    'auth.logoutFailed': 'Could not log out. Please try again shortly.',
    'auth.signedInAs': 'Signed in as',
  },
}
