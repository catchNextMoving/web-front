import { useState } from 'react'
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
  valueNote?: string
}

type PricingCategory = 'oneTime' | 'subscription'

const koOneTimePlans: PricingPlan[] = [
  {
    badge: 'One-time',
    billing: '1회 결제',
    cta: '개별 토큰 선택',
    description: '가볍게 시작할 수 있는 단건 토큰 상품입니다.',
    features: [
      '필요할 때만 구매하는 단건 결제',
      '유효기간 1년',
      '미사용 시 결제일로부터 7일 이내 전액 환불 가능',
      '결제 완료 후 계정에 토큰 반영 예정',
    ],
    kind: 'oneTime',
    name: '개별 토큰',
    price: '4,900원',
    valueNote: '첫 시작으로 좋습니다',
  },
  {
    badge: 'One-time',
    billing: '1회 결제',
    cta: '토큰 Plus 선택',
    description: '여러 차례 분석이 필요할 때 선택하는 단건 토큰 상품입니다.',
    features: [
      '필요할 때만 구매하는 단건 결제',
      '유효기간 1년',
      '미사용 시 결제일로부터 7일 이내 전액 환불 가능',
      '결제 완료 후 계정에 토큰 반영 예정',
    ],
    kind: 'oneTime',
    name: '토큰 Plus',
    price: '14,900원',
    valueNote: '개별 토큰 x3보다 10% 이득',
  },
  {
    badge: 'One-time',
    billing: '1회 결제',
    cta: '토큰 Max 선택',
    description: '더 넉넉하게 보유하고 사용할 수 있는 단건 토큰 상품입니다.',
    features: [
      '필요할 때만 구매하는 단건 결제',
      '유효기간 1년',
      '미사용 시 결제일로부터 7일 이내 전액 환불 가능',
      '결제 완료 후 계정에 토큰 반영 예정',
    ],
    kind: 'oneTime',
    name: '토큰 Max',
    price: '44,900원',
    valueNote: '토큰 Plus x3보다 10% 이득',
  },
]

const koSubscriptionPlans: PricingPlan[] = [
  {
    badge: 'Monthly',
    billing: '매달 자동 갱신',
    cta: 'Plus 선택',
    description: '개인 사용자를 위한 기본 월 정기결제권입니다.',
    features: [
      '차트 유사도 분석 기능 이용',
      '최초 결제일과 같은 날짜에 매월 자동 결제',
      '해당 월에 같은 날짜가 없으면 말일 결제',
      '결제 완료 후 계정에 권한 반영 예정',
    ],
    kind: 'subscription',
    name: 'Plus',
    price: '9,900원',
    valueNote: '매달 토큰 Plus에 해당하는 양을 사용할 수 있습니다',
  },
  {
    badge: 'Monthly',
    billing: '매달 자동 갱신',
    cta: 'Plus x2 선택',
    description: 'Plus보다 더 넉넉하게 사용할 사용자를 위한 월 정기결제권입니다.',
    features: [
      'Plus 대비 확장된 이용량 제공 예정',
      '최초 결제일과 같은 날짜에 매월 자동 결제',
      '해당 월에 같은 날짜가 없으면 말일 결제',
      '결제 완료 후 계정에 권한 반영 예정',
    ],
    highlighted: true,
    kind: 'subscription',
    name: 'Plus x2',
    price: '21,900원',
    valueNote: '매달 토큰 Plus x2에 해당하는 양을 사용할 수 있습니다',
  },
]

const enOneTimePlans: PricingPlan[] = [
  {
    badge: 'One-time',
    billing: 'One-time payment',
    cta: 'Choose single token',
    description: 'A one-time token product for getting started lightly.',
    features: [
      'Buy only when needed',
      'Valid for 1 year',
      'Full refund within 7 days if unused',
      'Token balance updates after payment',
    ],
    kind: 'oneTime',
    name: 'Single token',
    price: 'KRW 4,900',
    valueNote: 'Good for getting started',
  },
  {
    badge: 'One-time',
    billing: 'One-time payment',
    cta: 'Choose Token Plus',
    description: 'A one-time token product for several analysis runs.',
    features: [
      'Buy only when needed',
      'Valid for 1 year',
      'Full refund within 7 days if unused',
      'Token balance updates after payment',
    ],
    kind: 'oneTime',
    name: 'Token Plus',
    price: 'KRW 14,900',
    valueNote: '10% better value than 3 single tokens',
  },
  {
    badge: 'One-time',
    billing: 'One-time payment',
    cta: 'Choose Token Max',
    description: 'A larger one-time token product for more room.',
    features: [
      'Buy only when needed',
      'Valid for 1 year',
      'Full refund within 7 days if unused',
      'Token balance updates after payment',
    ],
    kind: 'oneTime',
    name: 'Token Max',
    price: 'KRW 44,900',
    valueNote: '10% better value than 3 Token Plus purchases',
  },
]

const enSubscriptionPlans: PricingPlan[] = [
  {
    badge: 'Monthly',
    billing: 'Renews monthly',
    cta: 'Choose Plus',
    description: 'The base monthly subscription for individual users.',
    features: [
      'Access chart similarity analysis',
      'Renews monthly on the original payment day',
      'Renews on month-end when that date does not exist',
      'Account access updates after payment',
    ],
    kind: 'subscription',
    name: 'Plus',
    price: 'KRW 9,900',
    valueNote: 'Use the equivalent of Token Plus every month',
  },
  {
    badge: 'Monthly',
    billing: 'Renews monthly',
    cta: 'Choose Plus x2',
    description: 'A larger monthly subscription for users who need more room.',
    features: [
      'Expanded usage compared with Plus',
      'Renews monthly on the original payment day',
      'Renews on month-end when that date does not exist',
      'Account access updates after payment',
    ],
    highlighted: true,
    kind: 'subscription',
    name: 'Plus x2',
    price: 'KRW 21,900',
    valueNote: 'Use the equivalent of Token Plus x2 every month',
  },
]

function PricingPlanCard({ plan }: { plan: PricingPlan }) {
  return (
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
        {plan.valueNote ? (
          <span className={styles.valueNote}>{plan.valueNote}</span>
        ) : null}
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
  )
}

export function PricingPage({
  locale,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onWorkspaceClick,
  t,
  user,
}: PricingPageProps) {
  const oneTimePlans = locale === 'en' ? enOneTimePlans : koOneTimePlans
  const subscriptionPlans = locale === 'en' ? enSubscriptionPlans : koSubscriptionPlans
  const [activeCategory, setActiveCategory] = useState<PricingCategory>('oneTime')
  const isOneTimeActive = activeCategory === 'oneTime'
  const activePlans = isOneTimeActive ? oneTimePlans : subscriptionPlans
  const activeGroupDescription = locale === 'en'
    ? isOneTimeActive
      ? 'Valid for 1 year, refundable in full within 7 days if unused.'
      : 'Renews on the original payment date each month. If that date does not exist, it renews on that month’s last day and returns to the original date afterward.'
    : isOneTimeActive
      ? '유효기간은 1년이며, 미사용 시 결제일로부터 7일 이내 전액 환불 가능합니다.'
      : '매월 최초 결제일과 같은 날짜에 자동 결제됩니다. 해당 월에 같은 날짜가 없으면 그 달의 마지막 날에 결제되고, 이후에는 다시 최초 결제일 기준으로 결제됩니다.'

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
              ? 'Choose from one-time token products for occasional use or monthly Plus plans for regular use.'
              : '가끔 사용할 수 있는 단건 토큰 상품과 정기적으로 사용할 수 있는 Plus 이용권을 준비했습니다.'}
          </p>
        </section>

        <section className={styles.planChooser} aria-label={locale === 'en' ? 'Pricing plans' : '요금제 목록'}>
          <div className={styles.categoryTabs} role="tablist" aria-label={locale === 'en' ? 'Plan type' : '상품 유형'}>
            <button
              aria-selected={isOneTimeActive}
              className={isOneTimeActive ? styles.categoryTabActive : ''}
              onClick={() => setActiveCategory('oneTime')}
              role="tab"
              type="button"
            >
              {locale === 'en' ? 'One-time tokens' : '개별토큰'}
            </button>
            <button
              aria-selected={!isOneTimeActive}
              className={!isOneTimeActive ? styles.categoryTabActive : ''}
              onClick={() => setActiveCategory('subscription')}
              role="tab"
              type="button"
            >
              {locale === 'en' ? 'Monthly plans' : '월정액'}
            </button>
          </div>

          <div className={styles.planGroup}>
            <div className={styles.groupHeader}>
              <p>{activeGroupDescription}</p>
            </div>
            <div className={`${styles.planGrid} ${isOneTimeActive ? '' : styles.subscriptionGrid}`}>
              {activePlans.map((plan) => (
                <PricingPlanCard key={plan.name} plan={plan} />
              ))}
            </div>
          </div>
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
