import styles from './PhoneVerificationPromptModal.module.css'

type PhoneVerificationPromptModalProps = {
  onClose: () => void
  onStart: () => void
  userName: string
}

export function PhoneVerificationPromptModal({
  onClose,
  onStart,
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
          aria-label="닫기"
          className={styles.closeButton}
          onClick={onClose}
          type="button"
        >
          <span aria-hidden="true" />
        </button>
        <p className="eyebrow">Welcome reward</p>
        <h2 id="phone-verification-title">
          {userName}님, 본인인증하고 무료 토큰 3개를 받으세요.
        </h2>
        <p>
          휴대폰 본인인증을 완료하면 차트 검색에 사용할 수 있는 무료 토큰을 지급해 드립니다.
          <br />
          지금 하지 않아도 마이페이지에서 언제든 다시 진행할 수
          있어요.
        </p>
        <div className={styles.actions}>
          <button className={styles.primaryButton} onClick={onStart} type="button">
            지금 인증하기
          </button>
          <button className={styles.ghostButton} onClick={onClose} type="button">
            나중에 하기
          </button>
        </div>
      </section>
    </div>
  )
}
