import { AppHeader } from '../components/AppHeader'
import type { Locale } from '../i18n/messages'
import type { AuthUser } from '../lib/api/auth'
import type { Translator } from '../types'
import styles from './AccountPage.module.css'

type AccountPageProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onStartPhoneVerification: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}

export function AccountPage({
  locale,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onStartPhoneVerification,
  onWorkspaceClick,
  t,
  user,
}: AccountPageProps) {
  return (
    <section className={styles.page}>
      <div className={styles.shell}>
        <AppHeader
          locale={locale}
          onGoogleLogin={onGoogleLogin}
          onLocaleChange={onLocaleChange}
          onLogout={onLogout}
          onWorkspaceClick={onWorkspaceClick}
          t={t}
          user={user}
        />

        {user ? (
          <AccountDashboard
            onStartPhoneVerification={onStartPhoneVerification}
            user={user}
          />
        ) : (
          <section className={styles.emptyState}>
            <h1>마이페이지</h1>
            <p>본인 정보와 결제 내역을 확인하려면 로그인이 필요합니다.</p>
            <button className={styles.googleButton} onClick={onGoogleLogin} type="button">
              <span aria-hidden="true">G</span>
              Google로 로그인
            </button>
          </section>
        )}
      </div>
    </section>
  )
}

function AccountDashboard({
  onStartPhoneVerification,
  user,
}: {
  onStartPhoneVerification: () => void
  user: AuthUser
}) {
  const tokenBalance = user.tokenBalance ?? 0
  const identityVerified = Boolean(user.identityVerified)

  return (
    <div className={styles.content}>
      <section className={styles.hero}>
        <div>
          <p className="eyebrow">My account</p>
          <h1>마이페이지</h1>
          <p>{user.name}님의 인증 상태, 보유 토큰, 결제 정보를 한 곳에서 확인합니다.</p>
        </div>
        <div className={styles.tokenBalance}>
          <span>보유 토큰</span>
          <strong>{tokenBalance.toLocaleString('ko-KR')}</strong>
        </div>
      </section>

      <section className={styles.grid}>
        <article className={`${styles.panel} ${styles.verificationPanel}`}>
          <div>
            <p className="eyebrow">Phone verification</p>
            <h2>휴대폰 본인인증</h2>
            <p>
              {identityVerified
                ? '본인인증이 완료된 계정입니다.'
                : '인증을 완료하면 무료 토큰 3개를 받을 수 있습니다.'}
            </p>
          </div>
          <span className={identityVerified ? `${styles.statusPill} ${styles.statusSuccess}` : styles.statusPill}>
            {identityVerified ? '인증 완료' : '미인증'}
          </span>
          {!identityVerified ? (
            <button className={styles.primaryButton} onClick={onStartPhoneVerification} type="button">
              본인인증하고 토큰 받기
            </button>
          ) : null}
        </article>

        <article className={styles.panel}>
          <p className="eyebrow">Profile</p>
          <h2>기본 정보</h2>
          <dl className={styles.dataList}>
            <div>
              <dt>이름</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>이메일</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>계정 상태</dt>
              <dd>{user.status ?? 'active'}</dd>
            </div>
          </dl>
        </article>

        <article className={styles.panel}>
          <p className="eyebrow">Payment</p>
          <h2>결제 정보</h2>
          <p className={styles.muted}>
            PortOne 결제 연동이 확정되면 토큰 충전, 결제 내역, 환불 상태가 이
            영역에 표시됩니다.
          </p>
          <button className={styles.ghostButton} type="button">
            결제 내역 준비 중
          </button>
        </article>

        <article className={styles.panel}>
          <p className="eyebrow">Usage</p>
          <h2>토큰 사용 내역</h2>
          <p className={styles.muted}>
            아직 표시할 토큰 사용 내역이 없습니다.
          </p>
        </article>
      </section>
    </div>
  )
}
