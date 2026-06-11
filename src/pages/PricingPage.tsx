import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BusinessFooter } from '../components/BusinessFooter'
import type { Locale } from '../i18n/messages'
import type { AuthUser } from '../lib/api/auth'
import type { Translator } from '../types'
import styles from './PricingPage.module.css'

type PricingPageProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}

type PricingPlan = {
  badge: string
  billing: string
  cta: string
  description: string
  features: string[]
  highlighted?: boolean
  kind: 'subscription' | 'oneTime'
  name: string
  price: string
}

const koPlans: PricingPlan[] = [
  {
    badge: 'One-time',
    billing: '1회 결제',
    cta: '개별 토큰 선택',
    description: '정기결제가 아닌 개별 토큰 단건 결제 상품입니다.',
    features: [
      '필요할 때만 구매하는 단건 결제',
      '유효기간 1년',
      '미사용 시 결제일로부터 7일 이내 전액 환불 가능',
      '결제 완료 후 계정에 토큰 반영 예정',
    ],
    kind: 'oneTime',
    name: '개별 토큰',
    price: '4,900원',
  },
  {
    badge: 'Monthly',
    billing: '매달 자동 갱신',
    cta: 'Plus 선택',
    description: '개인 사용자를 위한 기본 월 정기결제권입니다.',
    features: [
      '차트 유사도 분석 기능 이용',
      '월 단위 이용권 관리',
      '결제 완료 후 계정에 권한 반영 예정',
    ],
    kind: 'subscription',
    name: 'Plus',
    price: '9,900원',
  },
  {
    badge: 'Monthly',
    billing: '매달 자동 갱신',
    cta: 'Plus x2 선택',
    description: 'Plus보다 더 넉넉하게 사용할 사용자를 위한 월 정기결제권입니다.',
    features: [
      'Plus 대비 확장된 이용량 제공 예정',
      '월 단위 이용권 관리',
      '결제 완료 후 계정에 권한 반영 예정',
    ],
    highlighted: true,
    kind: 'subscription',
    name: 'Plus x2',
    price: '21,900원',
  },
]

const enPlans: PricingPlan[] = [
  {
    badge: 'One-time',
    billing: 'One-time payment',
    cta: 'Choose single token',
    description: 'A one-time individual token payment product without renewal.',
    features: [
      'Buy only when needed',
      'Valid for 1 year',
      'Full refund within 7 days if unused',
      'Token balance updates after payment',
    ],
    kind: 'oneTime',
    name: 'Single token',
    price: 'KRW 4,900',
  },
  {
    badge: 'Monthly',
    billing: 'Renews monthly',
    cta: 'Choose Plus',
    description: 'The base monthly subscription for individual users.',
    features: [
      'Access chart similarity analysis',
      'Monthly subscription management',
      'Account access updates after payment',
    ],
    kind: 'subscription',
    name: 'Plus',
    price: 'KRW 9,900',
  },
  {
    badge: 'Monthly',
    billing: 'Renews monthly',
    cta: 'Choose Plus x2',
    description: 'A larger monthly subscription for users who need more room.',
    features: [
      'Expanded usage compared with Plus',
      'Monthly subscription management',
      'Account access updates after payment',
    ],
    highlighted: true,
    kind: 'subscription',
    name: 'Plus x2',
    price: 'KRW 21,900',
  },
]

export function PricingPage({
  locale,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onWorkspaceClick,
  t,
  user,
}: PricingPageProps) {
  const plans = locale === 'en' ? enPlans : koPlans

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

        <section className={styles.hero}>
          <p className="eyebrow">{locale === 'en' ? 'Pricing' : '요금제'}</p>
          <h1>{locale === 'en' ? 'Choose the right plan.' : '필요에 맞는 이용권을 선택하세요.'}</h1>
          <p>
            {locale === 'en'
              ? 'Monthly Plus plans are prepared for regular use, with a one-time token product available when needed.'
              : '정기적으로 사용할 수 있는 Plus 이용권 2종과 필요할 때 구매하는 단건 토큰 상품을 준비했습니다.'}
          </p>
        </section>

        <section className={styles.planGrid} aria-label={locale === 'en' ? 'Pricing plans' : '요금제 목록'}>
          {plans.map((plan, index) => (
            <Fragment key={plan.name}>
              <article
                className={[
                  styles.planCard,
                  plan.highlighted ? styles.highlighted : '',
                  plan.kind === 'oneTime' ? styles.oneTime : '',
                ].filter(Boolean).join(' ')}
              >
                <div className={styles.planTop}>
                  <span className={styles.badge}>{plan.badge}</span>
                  <h2>{plan.name}</h2>
                  <p>{plan.description}</p>
                </div>
                <div className={styles.priceBlock}>
                  <strong>{plan.price}</strong>
                  <span>{plan.billing}</span>
                </div>
                <ul className={styles.featureList}>
                  {plan.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
                <button className={styles.planButton} disabled type="button">
                  {plan.cta}
                </button>
              </article>
              {index === 0 ? (
                <div className={styles.subscriptionDivider} aria-hidden="true">
                  <span>{locale === 'en' ? 'Monthly plans' : '월정액'}</span>
                </div>
              ) : null}
            </Fragment>
          ))}
        </section>

        <section className={styles.notice}>
          <div>
            <h2>{locale === 'en' ? 'Before payment opens' : '결제 오픈 전 안내'}</h2>
            <p>
              {locale === 'en'
                ? 'The visible products are ready for frontend review. Actual payment, subscription renewal, and refund handling will be connected after the backend and PortOne contracts are finalized.'
                : '현재 상품은 프론트 노출 확인용입니다. 실제 결제, 정기 갱신, 환불 처리는 백엔드와 PortOne 계약이 확정된 뒤 연결됩니다.'}
            </p>
          </div>
          <div className={styles.policyLinks}>
            <Link to="/terms">{locale === 'en' ? 'Terms' : '이용약관'}</Link>
            <Link to="/refund-policy">{locale === 'en' ? 'Refund policy' : '환불정책'}</Link>
          </div>
        </section>

        <BusinessFooter />
      </div>
    </section>
  )
}
