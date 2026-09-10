import { useEffect, useRef, useState } from 'react'
import { completeKrIdentityVerification } from '../api/identity'
import type { Translator } from '../../../shared/types'
import { getIdentityVerificationErrorMessage } from './identityVerificationFlow'
import {
  clearPendingIdentityVerification,
  readPendingIdentityVerification,
} from './portone'

export type IdentityVerificationRedirectStatus = 'pending' | 'success' | 'error'

type UseIdentityVerificationRedirectResultOptions = {
  onAuthUserRefresh: () => Promise<void>
  searchParams: URLSearchParams
  t: Translator
}

export function useIdentityVerificationRedirectResult({
  onAuthUserRefresh,
  searchParams,
  t,
}: UseIdentityVerificationRedirectResultOptions) {
  const handledRef = useRef(false)
  const [status, setStatus] = useState<IdentityVerificationRedirectStatus>('pending')
  const [message, setMessage] = useState(t('identity.redirect.checkingMessage'))

  useEffect(() => {
    if (handledRef.current) {
      return
    }

    handledRef.current = true

    async function verifyRedirectResult() {
      const errorCode = searchParams.get('code')
      const errorMessage = searchParams.get('message')

      if (errorCode) {
        clearPendingIdentityVerification()
        setStatus('error')
        setMessage(errorMessage || t('identity.redirect.failed'))
        return
      }

      const pendingVerification = readPendingIdentityVerification()
      const identityVerificationId =
        searchParams.get('identityVerificationId') ||
        pendingVerification?.identityVerificationId

      if (!identityVerificationId) {
        setStatus('error')
        setMessage(t('identity.redirect.notFound'))
        return
      }

      try {
        const result = await completeKrIdentityVerification({ identityVerificationId })
        clearPendingIdentityVerification()
        await onAuthUserRefresh()

        if (result.verified) {
          setStatus('success')
          setMessage(identityVerificationResultMessage(result, t))
          return
        }

        setStatus('error')
        setMessage(t('identity.redirect.notVerified'))
      } catch (error) {
        setStatus('error')
        setMessage(getIdentityVerificationErrorMessage(error, t('identity.redirect.confirmFailed')))
      }
    }

    void verifyRedirectResult()
  }, [onAuthUserRefresh, searchParams, t])

  return {
    message,
    status,
  }
}

function identityVerificationResultMessage(
  result: {
    duplicateIdentity: boolean
    trialGranted: boolean
    verified: boolean
  },
  t: Translator,
) {
  if (result.trialGranted) {
    return t('identity.redirect.completedWithTrial')
  }

  if (result.duplicateIdentity) {
    return t('identity.redirect.completedDuplicate')
  }

  return t('identity.redirect.completed')
}
