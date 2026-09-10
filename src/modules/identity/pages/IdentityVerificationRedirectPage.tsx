import { Link, useSearchParams } from 'react-router-dom'
import { useIdentityVerificationRedirectResult } from '../model/useIdentityVerificationRedirectResult'
import type { Translator } from '../../../shared/types'
import styles from './IdentityVerificationRedirectPage.module.css'

type IdentityVerificationRedirectPageProps = {
  onAuthUserRefresh: () => Promise<void>
  t: Translator
}

export function IdentityVerificationRedirectPage({
  onAuthUserRefresh,
  t,
}: IdentityVerificationRedirectPageProps) {
  const [searchParams] = useSearchParams()
  const { message, status } = useIdentityVerificationRedirectResult({
    onAuthUserRefresh,
    searchParams,
    t,
  })
  const title = status === 'pending'
    ? t('identity.redirect.checkingTitle')
    : status === 'success'
      ? t('identity.redirect.completedTitle')
      : t('identity.redirect.attentionTitle')

  return (
    <section className={styles.page}>
      <div className={styles.card}>
        <p className="eyebrow">{t('identity.redirect.eyebrow')}</p>
        <h1>{title}</h1>
        <p>{message}</p>
        <div className={styles.actions}>
          <Link to="/account">{t('identity.redirect.accountLink')}</Link>
          <Link to="/">{t('identity.redirect.homeLink')}</Link>
        </div>
      </div>
    </section>
  )
}
