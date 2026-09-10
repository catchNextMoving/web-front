import { useCallback } from 'react'
import { useAuthFlow, type UseAuthFlowOptions } from '../modules/auth/hooks'
import { useIdentityVerificationPrompt } from '../modules/identity/hooks'

type ApplicationSessionOptions = Omit<UseAuthFlowOptions, 'onLoginCompleted' | 'onSessionCleared'>

/** Connect login and identity verification here so neither feature orchestrates the other. */
export function useApplicationSession(options: ApplicationSessionOptions) {
  const identity = useIdentityVerificationPrompt({ showToast: options.showToast, t: options.t })
  const showPromptForUser = identity.showPromptForUser
  const onLoginCompleted = useCallback<NonNullable<UseAuthFlowOptions['onLoginCompleted']>>((user) => {
    showPromptForUser({ id: user.id, identityVerified: user.identityVerified })
  }, [showPromptForUser])
  const auth = useAuthFlow({
    ...options,
    onLoginCompleted,
    onSessionCleared: identity.resetIdentityVerificationPrompt,
  })

  return {
    ...auth,
    dismissPhoneVerificationPrompt: identity.dismissPhoneVerificationPrompt,
    showPhoneVerificationPrompt: identity.showPhoneVerificationPrompt,
    handleStartPhoneVerification: () => identity.handleStartPhoneVerification(auth.refreshCurrentUser),
  }
}
