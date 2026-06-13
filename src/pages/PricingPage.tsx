import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BusinessFooter } from '../components/BusinessFooter'
import { getPricingPlans, type PricingCategory, type PricingPlan } from '../features/payment/pricingPlans'
import { usePricingPayment } from '../features/payment/usePricingPayment'
import type { Locale } from '../i18n/messages'
import type { AuthUser } from '../lib/api/auth'
import type { Translator } from '../types'
import styles from './PricingPage.module.css'

type PricingPageProps = {
  locale: Locale
  onAuthUserRefresh: () => Promise<void>
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  showToast: (message: string, tone?: 'error' | 'info' | 'success') => void
  t: Translator
  user: AuthUser | null
}

function PricingPlanCard({
  disabled,
  isProcessing,
  onSelect,
  plan,
  processingLabel,
}: {
  disabled: boolean
  isProcessing: boolean
  onSelect: (plan: PricingPlan) => void
  plan: PricingPlan
  processingLabel: string
}) {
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
      <button
        className={styles.planButton}
        disabled={disabled}
        onClick={() => onSelect(plan)}
        type="button"
      >
        {isProcessing ? processingLabel : plan.cta}
      </button>
    </article>
  )
}

export function PricingPage({
  locale,
  onAuthUserRefresh,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onWorkspaceClick,
  showToast,
  t,
  user,
}: PricingPageProps) {
  const { oneTimePlans, subscriptionPlans } = useMemo(() => getPricingPlans(t), [t])
  const [activeCategory, setActiveCategory] = useState<PricingCategory>('oneTime')
  const isOneTimeActive = activeCategory === 'oneTime'
  const activePlans = isOneTimeActive ? oneTimePlans : subscriptionPlans
  const {
    handlePlanSelect,
    oneTimeAgreements,
    processingCode,
    setOneTimeAgreement,
  } = usePricingPayment({
    onAuthUserRefresh,
    showToast,
    t,
    user,
  })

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
          <p className="eyebrow">{t('payment.pricing.heroEyebrow')}</p>
          <h1>{t('payment.pricing.heroTitle')}</h1>
          <p>{t('payment.pricing.heroDescription')}</p>
        </section>

        <section className={styles.planChooser} aria-label={t('payment.pricing.heroEyebrow')}>
          <div className={styles.categoryTabs} role="tablist" aria-label={t('payment.pricing.heroEyebrow')}>
            <button
              aria-selected={isOneTimeActive}
              className={isOneTimeActive ? styles.categoryTabActive : ''}
              onClick={() => setActiveCategory('oneTime')}
              role="tab"
              type="button"
            >
              {t('payment.pricing.oneTimeTab')}
            </button>
            <button
              aria-selected={!isOneTimeActive}
              className={!isOneTimeActive ? styles.categoryTabActive : ''}
              onClick={() => setActiveCategory('subscription')}
              role="tab"
              type="button"
            >
              {t('payment.pricing.subscriptionTab')}
            </button>
          </div>

          <div className={styles.planGroup}>
            <div className={styles.groupHeader}>
              <p>{t(isOneTimeActive ? 'payment.pricing.oneTimeDescription' : 'payment.pricing.subscriptionDescription')}</p>
            </div>
            {isOneTimeActive ? (
              <div className={styles.agreementBox} aria-label={t('payment.pricing.agreementLabel')}>
                <label>
                  <input
                    checked={oneTimeAgreements.expiration}
                    onChange={(event) => setOneTimeAgreement('expiration', event.target.checked)}
                    type="checkbox"
                  />
                  <span>{t('payment.pricing.agreementExpiration')}</span>
                </label>
                <label>
                  <input
                    checked={oneTimeAgreements.refund}
                    onChange={(event) => setOneTimeAgreement('refund', event.target.checked)}
                    type="checkbox"
                  />
                  <span>{t('payment.pricing.agreementRefund')}</span>
                </label>
                <label>
                  <input
                    checked={oneTimeAgreements.immediateGrant}
                    onChange={(event) => setOneTimeAgreement('immediateGrant', event.target.checked)}
                    type="checkbox"
                  />
                  <span>{t('payment.pricing.agreementImmediateGrant')}</span>
                </label>
              </div>
            ) : null}
            <div className={`${styles.planGrid} ${isOneTimeActive ? '' : styles.subscriptionGrid}`}>
              {activePlans.map((plan) => (
                <PricingPlanCard
                  disabled={Boolean(processingCode)}
                  isProcessing={processingCode === (plan.productCode ?? plan.planCode)}
                  key={plan.name}
                  onSelect={handlePlanSelect}
                  plan={plan}
                  processingLabel={t('payment.common.processing')}
                />
              ))}
            </div>
          </div>
        </section>

        <section className={styles.notice}>
          <div>
            <h2>{t('payment.pricing.noticeTitle')}</h2>
            <p>{t('payment.pricing.noticeDescription')}</p>
          </div>
          <div className={styles.policyLinks}>
            <Link to="/terms">{t('payment.pricing.termsLink')}</Link>
            <Link to="/refund-policy">{t('payment.pricing.refundPolicyLink')}</Link>
          </div>
        </section>

        <BusinessFooter />
      </div>
    </section>
  )
}
