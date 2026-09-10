import styles from './PhoneVerificationPromptModal.module.css'
import type { Translator } from '../../../shared/types'

type PhoneVerificationPromptModalProps = {
  onClose: () => void
  onStart: () => void
  t: Translator
  userName: string
}

export function PhoneVerificationPromptModal({
  onClose,
  onStart,
  t,
  userName,
}: PhoneVerificationPromptModalProps) {
  return (
    <div className={styles.backdrop} role="presentation">
      <section
        aria-labelledby="phone-verification-title"
        aria-modal="true"
        className={styles.modal}
        role="dialog"
      >
        <button
          aria-label={t('auth.phoneVerificationPromptClose')}
          className={styles.closeButton}
          onClick={onClose}
          type="button"
        >
          <span aria-hidden="true" />
        </button>
        <p className="eyebrow">{t('auth.phoneVerificationPromptBadge')}</p>
        <h2 id="phone-verification-title">
          {userName}
          {t('auth.phoneVerificationPromptTitleSuffix')}
        </h2>
        <p>
          {t('auth.phoneVerificationPromptDescription')}
        </p>
        <div className={styles.actions}>
          <button className={styles.primaryButton} onClick={onStart} type="button">
            {t('auth.phoneVerificationPromptStart')}
          </button>
          <button className={styles.ghostButton} onClick={onClose} type="button">
            {t('auth.phoneVerificationPromptLater')}
          </button>
        </div>
      </section>
    </div>
  )
}
