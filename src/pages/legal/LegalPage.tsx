import { Link } from 'react-router-dom'
import { AppHeader } from '../../components/AppHeader'
import { BusinessFooter } from '../../components/BusinessFooter'
import type { Locale } from '../../i18n/messages'
import type { AuthUser } from '../../lib/api/auth'
import type { Page, Translator } from '../../types'
import styles from './LegalPage.module.css'

type LegalSection = 'privacy' | 'refundPolicy' | 'terms'

type LegalPageProps = {
  activePage: Page
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}

const legalTabs: Array<{
  id: LegalSection
  label: string
  page: Page
}> = [
  { id: 'terms', label: '이용약관', page: 'terms' },
  { id: 'privacy', label: '개인정보처리방침', page: 'privacy' },
  { id: 'refundPolicy', label: '환불정책', page: 'refundPolicy' },
]

const privacyContact = {
  privacyOfficer: '심경보',
  email: 'support@catchnexttrading.com',
}

export function LegalPage({
  activePage,
  locale,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onWorkspaceClick,
  t,
  user,
}: LegalPageProps) {
  const activeSection = getActiveLegalSection(activePage)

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

        <div className={styles.content}>
          <header className={styles.hero}>
            <p className="eyebrow">Legal notice</p>
            <h1>약관 및 정책</h1>
            <p>
              서비스 이용, 개인정보 처리, 결제 취소 및 환불 기준을 한 곳에서
              확인할 수 있습니다.
            </p>
          </header>

          <nav className={styles.tabs} aria-label="약관 및 정책">
            {legalTabs.map((tab) => (
              <Link
                aria-current={activeSection === tab.id ? 'page' : undefined}
                className={activeSection === tab.id ? styles.tabActive : ''}
                key={tab.id}
                to={pathFromLegalPage(tab.page)}
              >
                {tab.label}
              </Link>
            ))}
          </nav>

          <article className={styles.document}>
            {activeSection === 'privacy' ? (
              <PrivacyPolicy />
            ) : activeSection === 'refundPolicy' ? (
              <RefundPolicy />
            ) : (
              <TermsOfService />
            )}
          </article>

          <BusinessFooter t={t} />
        </div>
      </div>
    </section>
  )
}

function getActiveLegalSection(page: Page): LegalSection {
  if (page === 'privacy') {
    return 'privacy'
  }

  if (page === 'refundPolicy') {
    return 'refundPolicy'
  }

  return 'terms'
}

function pathFromLegalPage(page: Page) {
  if (page === 'privacy') {
    return '/privacy'
  }

  if (page === 'refundPolicy') {
    return '/refund-policy'
  }

  return '/terms'
}

function TermsOfService() {
  return (
    <>
      <DocumentHeader
        description="Catch Next Trading 서비스 이용과 관련한 기본 조건을 안내합니다."
        title="이용약관"
      />

      <LegalSectionBlock title="제1조 목적">
        <p>
          본 약관은 Catch Next Trading이 제공하는 차트 유사 패턴 검색 및 관련
          부가 서비스의 이용 조건, 절차, 권리와 의무를 정하는 것을 목적으로
          합니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="제2조 서비스의 내용">
        <p>
          회사는 사용자가 업로드한 차트 이미지 또는 입력 정보를 바탕으로 유사
          패턴 분석 결과를 제공합니다. 분석 결과는 투자 참고 자료이며, 특정
          금융상품의 매수, 매도, 보유를 권유하지 않습니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="제3조 회원가입 및 계정">
        <p>
          회원은 회사가 제공하는 소셜 로그인 또는 향후 제공되는 인증 절차를
          통해 계정을 생성할 수 있습니다. 회원은 계정 정보를 최신 상태로
          유지해야 하며, 계정 관리 책임은 회원에게 있습니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="제4조 유료 서비스와 토큰">
        <p>
          회사는 차트 분석 이용권 또는 토큰 등 유료 상품을 제공할 수 있습니다.
          상품명, 가격, 제공 수량, 사용 조건은 상품 상세 화면과 결제 화면에
          표시합니다. 단건 토큰 상품의 유효기간은 결제일 또는 지급일로부터
          1년이며, 유효기간이 지난 토큰은 사용할 수 없습니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="제5조 월정액 이용권의 자동결제와 변경">
        <p>
          월정액 이용권은 최초 결제일과 같은 날짜에 매월 자동 결제됩니다. 다만
          해당 월에 같은 날짜가 없는 경우에는 그 달의 마지막 날에 결제되며,
          다음 달부터는 다시 최초 결제일과 같은 날짜를 기준으로 결제됩니다.
          예를 들어 30일에 결제한 경우 2월에는 28일 또는 29일에 결제되고,
          이후에는 다시 매월 30일에 결제됩니다.
        </p>
        <p>
          월정액 이용권은 언제든 해지할 수 있으며, 해지하더라도 현재 결제기간
          종료일까지는 기존 이용권을 사용할 수 있습니다. 해지한 경우 다음
          결제일부터 자동결제가 중단됩니다.
        </p>
        <p>
          월정액 이용권을 다운그레이드하는 경우 변경 사항은 다음 결제일부터
          적용되며, 현재 결제기간에는 기존 플랜이 유지됩니다. 업그레이드는 즉시
          적용될 수 있으며, 남은 결제기간을 기준으로 산정한 차액이 결제됩니다.
          업그레이드로 제공되는 추가 토큰은 차액에 해당하는 수량을 전체
          지급하는 방식으로 처리합니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="제6조 서비스 이용 제한">
        <p>
          회원이 관계 법령, 본 약관, 서비스 운영 정책을 위반하거나 타인의
          권리를 침해하는 경우 회사는 서비스 이용을 제한할 수 있습니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="제7조 책임의 제한">
        <p>
          회사는 서비스 결과의 정확성, 완전성, 수익성 또는 투자 성과를 보장하지
          않습니다. 투자 판단과 그 결과에 대한 책임은 이용자 본인에게 있습니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="제8조 약관의 변경">
        <p>
          회사는 필요한 경우 관련 법령을 위반하지 않는 범위에서 본 약관을
          변경할 수 있습니다. 중요한 변경 사항은 서비스 내 공지 또는 이메일 등
          합리적인 방법으로 안내합니다.
        </p>
      </LegalSectionBlock>

    </>
  )
}

function PrivacyPolicy() {
  return (
    <>
      <DocumentHeader
        description="서비스 제공을 위해 처리하는 개인정보 항목과 보호 조치를 안내합니다."
        title="개인정보처리방침"
      />

      <LegalSectionBlock title="1. 수집하는 개인정보">
        <p>
          회사는 회원가입, 로그인, 본인인증, 결제, 고객문의 처리를 위해 이메일,
          이름 또는 닉네임, 소셜 로그인 식별자, 결제 및 환불 처리에 필요한 정보,
          서비스 이용 기록을 처리할 수 있습니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="2. 개인정보의 이용 목적">
        <p>
          개인정보는 회원 식별, 서비스 제공, 본인인증, 결제 처리, 부정 이용
          방지, 고객 지원, 법령상 의무 이행을 위해 이용합니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="3. 보유 및 이용 기간">
        <p>
          회사는 개인정보 수집 및 이용 목적이 달성되면 지체 없이 파기합니다.
          다만 전자상거래 등 관계 법령에 따라 거래 기록, 결제 기록, 소비자 분쟁
          처리 기록은 법정 기간 동안 보관할 수 있습니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="4. 제3자 제공 및 처리 위탁">
        <p>
          회사는 원칙적으로 이용자의 개인정보를 제3자에게 제공하지 않습니다.
          결제, 본인인증, 클라우드 인프라 등 서비스 운영에 필요한 업무는
          전문 업체에 위탁할 수 있으며, 위탁 현황은 서비스 운영 과정에서
          구체화되는 대로 고지합니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="5. 이용자의 권리">
        <p>
          이용자는 개인정보 열람, 정정, 삭제, 처리정지를 요청할 수 있습니다.
          요청은 고객센터 이메일을 통해 접수할 수 있으며, 회사는 관계 법령에
          따라 지체 없이 처리합니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="6. 개인정보 보호책임자">
        <dl className={styles.dataList}>
          <div>
            <dt>개인정보 보호책임자</dt>
            <dd>{privacyContact.privacyOfficer}</dd>
          </div>
          <div>
            <dt>이메일</dt>
            <dd>{privacyContact.email}</dd>
          </div>
        </dl>
      </LegalSectionBlock>

    </>
  )
}

function RefundPolicy() {
  return (
    <>
      <DocumentHeader
        description="단건 토큰 상품과 월정액 이용권의 결제 취소, 환불, 구독 변경 기준을 안내합니다."
        title="환불정책"
      />

      <LegalSectionBlock title="1. 기본 원칙">
        <p>
          단건 토큰 상품의 유효기간은 결제일 또는 지급일로부터 1년입니다.
          월정액 이용권은 결제기간 동안 정해진 이용량을 사용할 수 있는 상품이며,
          결제 취소와 환불은 사용 여부, 남은 기간, 남은 토큰, 부정 이용 여부를
          기준으로 처리합니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="2. 결제 직후 환불">
        <p>
          결제 후 7일 이내이고 지급된 토큰을 사용하지 않았거나 분석 서비스를
          이용하지 않은 경우 전액 환불을 요청할 수 있습니다. 환불은 원 결제수단
          취소를 원칙으로 하며, 환불이 완료되면 해당 결제로 지급된 토큰과
          이용권은 회수됩니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="3. 사용 후 환불">
        <p>
          지급된 토큰을 일부 사용했거나 분석 결과가 제공된 경우에는 사용분을
          차감한 뒤 환불 가능 여부를 검토합니다. 월정액 이용권은 남은 결제기간과
          남은 토큰을 기준으로 부분 환불이 가능할 수 있습니다. 다만 제공량을
          이미 전부 사용했거나 비정상적 이용, 반복 환불 등 남용이 의심되는
          경우 환불이 제한될 수 있습니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="4. 구독 해지">
        <p>
          월정액 이용권은 언제든 해지할 수 있습니다. 해지 후에도 현재 결제기간
          종료일까지는 기존 이용권을 사용할 수 있으며, 다음 결제일부터 자동결제가
          중단됩니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="5. 플랜 변경">
        <p>
          다운그레이드는 다음 결제일부터 적용되며, 별도 환불 없이 현재
          결제기간까지 기존 플랜이 유지됩니다. 업그레이드는 즉시 적용될 수
          있으며, 남은 기간을 기준으로 산정한 차액을 결제합니다. 업그레이드로
          제공되는 추가 토큰은 남은 기간 비례가 아니라 차액에 해당하는 수량을
          전체 지급하는 방식으로 처리합니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="6. 환불이 어려운 경우">
        <ul>
          <li>토큰을 사용해 분석 결과가 제공된 경우</li>
          <li>단건 토큰 상품의 유효기간 1년이 지난 경우</li>
          <li>지급된 토큰 또는 월정액 제공량을 이미 전부 사용한 경우</li>
          <li>이용자의 요청에 따라 서비스 제공이 이미 시작된 경우</li>
          <li>부정 이용, 약관 위반, 타인 명의 결제 등 문제가 확인된 경우</li>
          <li>반복 환불 요청 등 환불 정책 남용이 의심되는 경우</li>
        </ul>
      </LegalSectionBlock>

      <LegalSectionBlock title="7. 회사 귀책 및 장애">
        <p>
          회사의 귀책 사유나 서비스 장애로 유료 서비스가 정상 제공되지 않은
          경우, 회사는 토큰 재지급, 결제 취소, 환불 등 합리적인 방법으로
          보상합니다.
        </p>
      </LegalSectionBlock>

      <LegalSectionBlock title="8. 환불 접수 방법">
        <p>
          환불 요청은 결제 계정 정보, 결제일, 결제 금액, 요청 사유를 포함해
          고객센터 이메일로 접수해 주세요. 회사는 접수 후 관계 법령과 결제사
          정책에 따라 처리합니다.
        </p>
      </LegalSectionBlock>

    </>
  )
}

function DocumentHeader({
  description,
  title,
}: {
  description: string
  title: string
}) {
  return (
    <header className={styles.documentHeader}>
      <p className="eyebrow">Catch Next Trading</p>
      <h2>{title}</h2>
      <p>{description}</p>
      <span>시행일: 2026년 5월 22일</span>
    </header>
  )
}

function LegalSectionBlock({
  children,
  title,
}: {
  children: React.ReactNode
  title: string
}) {
  return (
    <section className={styles.sectionBlock}>
      <h3>{title}</h3>
      {children}
    </section>
  )
}
