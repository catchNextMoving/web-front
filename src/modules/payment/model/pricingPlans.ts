import type { OneTimeProductCode, SubscriptionPlanCode } from '../api/payment'
import type { Translator } from '../../../shared/types'

export type PricingPlan = {
  badge: string
  billing: string
  cta: string
  description: string
  features: string[]
  highlighted?: boolean
  kind: 'subscription' | 'oneTime'
  name: string
  planCode?: SubscriptionPlanCode
  price: string
  productCode?: OneTimeProductCode
  valueNote?: string
}

export type PricingCategory = 'oneTime' | 'subscription'

type PricingPlans = {
  oneTimePlans: PricingPlan[]
  subscriptionPlans: PricingPlan[]
}

export function getPricingPlans(t: Translator): PricingPlans {
  return {
    oneTimePlans: [
      {
        badge: t('payment.plan.token500.badge'),
        billing: t('payment.plan.token500.billing'),
        cta: t('payment.plan.token500.cta'),
        description: t('payment.plan.token500.description'),
        features: [
          t('payment.plan.token500.feature1'),
          t('payment.plan.token500.feature2'),
          t('payment.plan.token500.feature3'),
          t('payment.plan.token500.feature4'),
        ],
        kind: 'oneTime',
        name: t('payment.plan.token500.name'),
        price: t('payment.plan.token500.price'),
        productCode: 'token_500',
        valueNote: t('payment.plan.token500.valueNote'),
      },
      {
        badge: t('payment.plan.tokenPlus.badge'),
        billing: t('payment.plan.tokenPlus.billing'),
        cta: t('payment.plan.tokenPlus.cta'),
        description: t('payment.plan.tokenPlus.description'),
        features: [
          t('payment.plan.tokenPlus.feature1'),
          t('payment.plan.tokenPlus.feature2'),
          t('payment.plan.tokenPlus.feature3'),
          t('payment.plan.tokenPlus.feature4'),
        ],
        kind: 'oneTime',
        name: t('payment.plan.tokenPlus.name'),
        price: t('payment.plan.tokenPlus.price'),
        productCode: 'token_plus',
        valueNote: t('payment.plan.tokenPlus.valueNote'),
      },
      {
        badge: t('payment.plan.tokenMax.badge'),
        billing: t('payment.plan.tokenMax.billing'),
        cta: t('payment.plan.tokenMax.cta'),
        description: t('payment.plan.tokenMax.description'),
        features: [
          t('payment.plan.tokenMax.feature1'),
          t('payment.plan.tokenMax.feature2'),
          t('payment.plan.tokenMax.feature3'),
          t('payment.plan.tokenMax.feature4'),
        ],
        kind: 'oneTime',
        name: t('payment.plan.tokenMax.name'),
        price: t('payment.plan.tokenMax.price'),
        productCode: 'token_max',
        valueNote: t('payment.plan.tokenMax.valueNote'),
      },
    ] satisfies PricingPlan[],
    subscriptionPlans: [
      {
        badge: t('payment.plan.plus.badge'),
        billing: t('payment.plan.plus.billing'),
        cta: t('payment.plan.plus.cta'),
        description: t('payment.plan.plus.description'),
        features: [
          t('payment.plan.plus.feature1'),
          t('payment.plan.plus.feature2'),
          t('payment.plan.plus.feature3'),
          t('payment.plan.plus.feature4'),
        ],
        kind: 'subscription',
        name: t('payment.plan.plus.name'),
        planCode: 'plus',
        price: t('payment.plan.plus.price'),
        valueNote: t('payment.plan.plus.valueNote'),
      },
      {
        badge: t('payment.plan.plusX2.badge'),
        billing: t('payment.plan.plusX2.billing'),
        cta: t('payment.plan.plusX2.cta'),
        description: t('payment.plan.plusX2.description'),
        features: [
          t('payment.plan.plusX2.feature1'),
          t('payment.plan.plusX2.feature2'),
          t('payment.plan.plusX2.feature3'),
          t('payment.plan.plusX2.feature4'),
        ],
        highlighted: true,
        kind: 'subscription',
        name: t('payment.plan.plusX2.name'),
        planCode: 'plus_x2',
        price: t('payment.plan.plusX2.price'),
        valueNote: t('payment.plan.plusX2.valueNote'),
      },
    ] satisfies PricingPlan[],
  }
}
