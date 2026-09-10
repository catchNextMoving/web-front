import type { LocalizedMessages } from '../../shared/i18n/schema'

export type PaymentMessageKey =
  | 'payment.common.processing'
  | 'payment.pricing.heroEyebrow'
  | 'payment.pricing.heroTitle'
  | 'payment.pricing.heroDescription'
  | 'payment.pricing.oneTimeTab'
  | 'payment.pricing.subscriptionTab'
  | 'payment.pricing.oneTimeDescription'
  | 'payment.pricing.subscriptionDescription'
  | 'payment.pricing.noticeTitle'
  | 'payment.pricing.noticeDescription'
  | 'payment.pricing.termsLink'
  | 'payment.pricing.refundPolicyLink'
  | 'payment.pricing.paymentWindowPending'
  | 'payment.pricing.billingWindowPending'
  | 'payment.pricing.paymentCompleted'
  | 'payment.pricing.paymentConfirmPending'
  | 'payment.pricing.subscriptionActive'
  | 'payment.pricing.subscriptionPending'
  | 'payment.pricing.errorFallback'
  | 'payment.pricing.agreementRequired'
  | 'payment.pricing.agreementLabel'
  | 'payment.pricing.agreementDialogTitle'
  | 'payment.pricing.agreementDialogDescription'
  | 'payment.pricing.agreementDialogCancel'
  | 'payment.pricing.agreementDialogConfirm'
  | 'payment.pricing.agreementExpiration'
  | 'payment.pricing.agreementRefund'
  | 'payment.pricing.agreementImmediateGrant'
  | 'payment.plan.token500.badge'
  | 'payment.plan.token500.billing'
  | 'payment.plan.token500.cta'
  | 'payment.plan.token500.description'
  | 'payment.plan.token500.feature1'
  | 'payment.plan.token500.feature2'
  | 'payment.plan.token500.feature3'
  | 'payment.plan.token500.feature4'
  | 'payment.plan.token500.name'
  | 'payment.plan.token500.price'
  | 'payment.plan.token500.valueNote'
  | 'payment.plan.tokenPlus.badge'
  | 'payment.plan.tokenPlus.billing'
  | 'payment.plan.tokenPlus.cta'
  | 'payment.plan.tokenPlus.description'
  | 'payment.plan.tokenPlus.feature1'
  | 'payment.plan.tokenPlus.feature2'
  | 'payment.plan.tokenPlus.feature3'
  | 'payment.plan.tokenPlus.feature4'
  | 'payment.plan.tokenPlus.name'
  | 'payment.plan.tokenPlus.price'
  | 'payment.plan.tokenPlus.valueNote'
  | 'payment.plan.tokenMax.badge'
  | 'payment.plan.tokenMax.billing'
  | 'payment.plan.tokenMax.cta'
  | 'payment.plan.tokenMax.description'
  | 'payment.plan.tokenMax.feature1'
  | 'payment.plan.tokenMax.feature2'
  | 'payment.plan.tokenMax.feature3'
  | 'payment.plan.tokenMax.feature4'
  | 'payment.plan.tokenMax.name'
  | 'payment.plan.tokenMax.price'
  | 'payment.plan.tokenMax.valueNote'
  | 'payment.plan.plus.badge'
  | 'payment.plan.plus.billing'
  | 'payment.plan.plus.cta'
  | 'payment.plan.plus.description'
  | 'payment.plan.plus.feature1'
  | 'payment.plan.plus.feature2'
  | 'payment.plan.plus.feature3'
  | 'payment.plan.plus.feature4'
  | 'payment.plan.plus.name'
  | 'payment.plan.plus.price'
  | 'payment.plan.plus.valueNote'
  | 'payment.plan.plusX2.badge'
  | 'payment.plan.plusX2.billing'
  | 'payment.plan.plusX2.cta'
  | 'payment.plan.plusX2.description'
  | 'payment.plan.plusX2.feature1'
  | 'payment.plan.plusX2.feature2'
  | 'payment.plan.plusX2.feature3'
  | 'payment.plan.plusX2.feature4'
  | 'payment.plan.plusX2.name'
  | 'payment.plan.plusX2.price'
  | 'payment.plan.plusX2.valueNote'
  | 'payment.account.historyTitle'
  | 'payment.account.subscriptionLoading'
  | 'payment.account.subscriptionError'
  | 'payment.account.noData'
  | 'payment.account.noActiveSubscription'
  | 'payment.account.choosePlan'
  | 'payment.account.plan'
  | 'payment.account.periodTokens'
  | 'payment.account.nextPayment'
  | 'payment.account.scheduledPlan'
  | 'payment.account.upgradePlusX2'
  | 'payment.account.changeToPlus'
  | 'payment.account.cancelSubscription'
  | 'payment.account.cancelSubscriptionConfirm'
  | 'payment.account.subscriptionCanceled'
  | 'payment.account.subscriptionPlanUpdated'
  | 'payment.account.canceled'
  | 'payment.account.historyLoading'
  | 'payment.account.historyError'
  | 'payment.account.historyEmpty'
  | 'payment.account.refund'
  | 'payment.account.refundConfirm'
  | 'payment.account.refundCompleted'
  | 'payment.account.refundRequested'
  | 'payment.account.requestFailed'
  | 'payment.redirect.eyebrow'
  | 'payment.redirect.checkingTitle'
  | 'payment.redirect.completedTitle'
  | 'payment.redirect.attentionTitle'
  | 'payment.redirect.checkingMessage'
  | 'payment.redirect.notCompleted'
  | 'payment.redirect.notFound'
  | 'payment.redirect.completed'
  | 'payment.redirect.confirmPending'
  | 'payment.redirect.confirmFailed'
  | 'payment.redirect.noSubscriptionPlan'
  | 'payment.redirect.subscriptionActive'
  | 'payment.redirect.subscriptionPending'
  | 'payment.redirect.subscriptionFailed'
  | 'payment.redirect.accountLink'
  | 'payment.redirect.pricingLink'

export const paymentMessages: LocalizedMessages<PaymentMessageKey> = {
  ko: {
    'payment.common.processing': '처리 중...',
    'payment.pricing.heroEyebrow': '요금제',
    'payment.pricing.heroTitle': '필요에 맞는 이용권을 선택하세요.',
    'payment.pricing.heroDescription': '가끔 사용할 수 있는 단건 토큰 상품과 정기적으로 사용할 수 있는 Plus 이용권을 준비했습니다.',
    'payment.pricing.oneTimeTab': '개별토큰',
    'payment.pricing.subscriptionTab': '월정액',
    'payment.pricing.oneTimeDescription': '유효기간은 1년이며, 미사용 시 결제일로부터 7일 이내 전액 환불 가능합니다.',
    'payment.pricing.subscriptionDescription': '매월 최초 결제일과 같은 날짜에 자동 결제됩니다. 해당 월에 같은 날짜가 없으면 그 달의 마지막 날에 결제되고, 이후에는 다시 최초 결제일 기준으로 결제됩니다.',
    'payment.pricing.noticeTitle': '결제 오픈 전 안내',
    'payment.pricing.noticeDescription': '현재 상품은 프론트 노출 확인용입니다. 실제 결제, 정기 갱신, 환불 처리는 백엔드와 PortOne 계약이 확정된 뒤 연결됩니다.',
    'payment.pricing.termsLink': '이용약관',
    'payment.pricing.refundPolicyLink': '환불정책',
    'payment.pricing.paymentWindowPending': '결제창에서 결제를 계속 진행해 주세요.',
    'payment.pricing.billingWindowPending': '결제수단 등록창에서 계속 진행해 주세요.',
    'payment.pricing.paymentCompleted': '결제가 완료되었습니다.',
    'payment.pricing.paymentConfirmPending': '결제 확인이 아직 완료되지 않았습니다.',
    'payment.pricing.subscriptionActive': '구독이 활성화되었습니다.',
    'payment.pricing.subscriptionPending': '구독 결제가 아직 완료되지 않았습니다.',
    'payment.pricing.errorFallback': '결제에 실패했습니다. 다시 시도해 주세요.',
    'payment.pricing.agreementRequired': '토큰 유효기간, 환불 기준, 즉시 지급 안내에 동의해 주세요.',
    'payment.pricing.agreementLabel': '단건 결제 안내 동의',
    'payment.pricing.agreementDialogTitle': '결제 전 확인',
    'payment.pricing.agreementDialogDescription': '단건 토큰 결제 전에 유효기간, 환불 기준, 토큰 지급 시점을 확인해 주세요.',
    'payment.pricing.agreementDialogCancel': '돌아가기',
    'payment.pricing.agreementDialogConfirm': '동의하고 결제하기',
    'payment.pricing.agreementExpiration': '단건 토큰 유효기간이 1년임을 확인했습니다.',
    'payment.pricing.agreementRefund': '미사용 시 결제일로부터 7일 이내 환불 가능함을 확인했습니다.',
    'payment.pricing.agreementImmediateGrant': '결제 확인 후 토큰이 즉시 지급되는 데 동의합니다.',
    'payment.plan.token500.badge': 'One-time',
    'payment.plan.token500.billing': '1회 결제',
    'payment.plan.token500.cta': '개별 토큰 선택',
    'payment.plan.token500.description': '가볍게 시작할 수 있는 단건 토큰 상품입니다.',
    'payment.plan.token500.feature1': '필요할 때만 구매하는 단건 결제',
    'payment.plan.token500.feature2': '유효기간 1년',
    'payment.plan.token500.feature3': '미사용 시 결제일로부터 7일 이내 전액 환불 가능',
    'payment.plan.token500.feature4': '결제 완료 후 계정에 토큰 반영 예정',
    'payment.plan.token500.name': '개별 토큰',
    'payment.plan.token500.price': '4,900원',
    'payment.plan.token500.valueNote': '첫 시작으로 좋습니다',
    'payment.plan.tokenPlus.badge': 'One-time',
    'payment.plan.tokenPlus.billing': '1회 결제',
    'payment.plan.tokenPlus.cta': '토큰 Plus 선택',
    'payment.plan.tokenPlus.description': '여러 차례 분석이 필요할 때 선택하는 단건 토큰 상품입니다.',
    'payment.plan.tokenPlus.feature1': '필요할 때만 구매하는 단건 결제',
    'payment.plan.tokenPlus.feature2': '유효기간 1년',
    'payment.plan.tokenPlus.feature3': '미사용 시 결제일로부터 7일 이내 전액 환불 가능',
    'payment.plan.tokenPlus.feature4': '결제 완료 후 계정에 토큰 반영 예정',
    'payment.plan.tokenPlus.name': '토큰 Plus',
    'payment.plan.tokenPlus.price': '14,900원',
    'payment.plan.tokenPlus.valueNote': '개별 토큰 x3보다 10% 이득',
    'payment.plan.tokenMax.badge': 'One-time',
    'payment.plan.tokenMax.billing': '1회 결제',
    'payment.plan.tokenMax.cta': '토큰 Max 선택',
    'payment.plan.tokenMax.description': '더 넉넉하게 보유하고 사용할 수 있는 단건 토큰 상품입니다.',
    'payment.plan.tokenMax.feature1': '필요할 때만 구매하는 단건 결제',
    'payment.plan.tokenMax.feature2': '유효기간 1년',
    'payment.plan.tokenMax.feature3': '미사용 시 결제일로부터 7일 이내 전액 환불 가능',
    'payment.plan.tokenMax.feature4': '결제 완료 후 계정에 토큰 반영 예정',
    'payment.plan.tokenMax.name': '토큰 Max',
    'payment.plan.tokenMax.price': '44,900원',
    'payment.plan.tokenMax.valueNote': '토큰 Plus x3보다 10% 이득',
    'payment.plan.plus.badge': 'Monthly',
    'payment.plan.plus.billing': '매달 자동 갱신',
    'payment.plan.plus.cta': 'Plus 선택',
    'payment.plan.plus.description': '개인 사용자를 위한 기본 월 정기결제권입니다.',
    'payment.plan.plus.feature1': '차트 유사도 분석 기능 이용',
    'payment.plan.plus.feature2': '최초 결제일과 같은 날짜에 매월 자동 결제',
    'payment.plan.plus.feature3': '해당 월에 같은 날짜가 없으면 말일 결제',
    'payment.plan.plus.feature4': '결제 완료 후 계정에 권한 반영 예정',
    'payment.plan.plus.name': 'Plus',
    'payment.plan.plus.price': '9,900원',
    'payment.plan.plus.valueNote': '매달 개별 토큰 Plus에 해당하는 양을 사용할 수 있습니다',
    'payment.plan.plusX2.badge': 'Monthly',
    'payment.plan.plusX2.billing': '매달 자동 갱신',
    'payment.plan.plusX2.cta': 'Plus x2 선택',
    'payment.plan.plusX2.description': 'Plus보다 더 넉넉하게 사용할 사용자를 위한 월 정기결제권입니다.',
    'payment.plan.plusX2.feature1': 'Plus 대비 확장된 이용량 제공 예정',
    'payment.plan.plusX2.feature2': '최초 결제일과 같은 날짜에 매월 자동 결제',
    'payment.plan.plusX2.feature3': '해당 월에 같은 날짜가 없으면 말일 결제',
    'payment.plan.plusX2.feature4': '결제 완료 후 계정에 권한 반영 예정',
    'payment.plan.plusX2.name': 'Plus x2',
    'payment.plan.plusX2.price': '21,900원',
    'payment.plan.plusX2.valueNote': '매달 개별 토큰 Plus x2에 해당하는 양을 사용할 수 있습니다',
    'payment.account.historyTitle': '결제 내역',
    'payment.account.subscriptionLoading': '구독 상태를 불러오는 중입니다.',
    'payment.account.subscriptionError': '구독 상태를 불러오지 못했습니다.',
    'payment.account.noData': '데이터가 없습니다.',
    'payment.account.noActiveSubscription': '데이터가 없습니다.',
    'payment.account.choosePlan': '요금제 선택',
    'payment.account.plan': '플랜',
    'payment.account.periodTokens': '이번 기간 토큰',
    'payment.account.nextPayment': '다음 결제',
    'payment.account.scheduledPlan': '예약 플랜',
    'payment.account.upgradePlusX2': 'Plus x2로 업그레이드',
    'payment.account.changeToPlus': 'Plus로 변경',
    'payment.account.cancelSubscription': '구독 해지',
    'payment.account.cancelSubscriptionConfirm': '구독을 해지할까요? 현재 결제기간 종료일까지 접근권은 유지됩니다.',
    'payment.account.subscriptionCanceled': '구독이 해지되었습니다.',
    'payment.account.subscriptionPlanUpdated': '구독 플랜이 변경되었습니다.',
    'payment.account.canceled': '해지됨',
    'payment.account.historyLoading': '결제 내역을 불러오는 중입니다.',
    'payment.account.historyError': '결제 내역을 불러오지 못했습니다.',
    'payment.account.historyEmpty': '데이터가 없습니다.',
    'payment.account.refund': '환불',
    'payment.account.refundConfirm': '이 결제의 환불을 요청할까요?',
    'payment.account.refundCompleted': '환불이 완료되었습니다.',
    'payment.account.refundRequested': '환불 요청이 접수되었습니다.',
    'payment.account.requestFailed': '요청에 실패했습니다. 다시 시도해 주세요.',
    'payment.redirect.eyebrow': 'Payment',
    'payment.redirect.checkingTitle': '결제 확인 중',
    'payment.redirect.completedTitle': '완료되었습니다',
    'payment.redirect.attentionTitle': '확인이 필요합니다',
    'payment.redirect.checkingMessage': '결제 결과를 확인하고 있습니다.',
    'payment.redirect.notCompleted': '결제가 완료되지 않았습니다.',
    'payment.redirect.notFound': '확인할 결제 결과가 없습니다.',
    'payment.redirect.completed': '결제가 완료되었습니다.',
    'payment.redirect.confirmPending': '결제 확인이 아직 완료되지 않았습니다.',
    'payment.redirect.confirmFailed': '결제 확인에 실패했습니다.',
    'payment.redirect.noSubscriptionPlan': '확인할 구독 플랜이 없습니다.',
    'payment.redirect.subscriptionActive': '구독이 활성화되었습니다.',
    'payment.redirect.subscriptionPending': '구독 결제가 아직 완료되지 않았습니다.',
    'payment.redirect.subscriptionFailed': '구독 확인에 실패했습니다.',
    'payment.redirect.accountLink': '마이페이지',
    'payment.redirect.pricingLink': '요금제',
  },
  en: {
    'payment.common.processing': 'Processing...',
    'payment.pricing.heroEyebrow': 'Pricing',
    'payment.pricing.heroTitle': 'Choose the right plan.',
    'payment.pricing.heroDescription': 'Choose from one-time token products for occasional use or monthly Plus plans for regular use.',
    'payment.pricing.oneTimeTab': 'One-time tokens',
    'payment.pricing.subscriptionTab': 'Monthly plans',
    'payment.pricing.oneTimeDescription': 'Valid for 1 year, refundable in full within 7 days if unused.',
    'payment.pricing.subscriptionDescription': 'Renews on the original payment date each month. If that date does not exist, it renews on that month’s last day and returns to the original date afterward.',
    'payment.pricing.noticeTitle': 'Before payment opens',
    'payment.pricing.noticeDescription': 'The visible products are ready for frontend review. Actual payment, subscription renewal, and refund handling will be connected after the backend and PortOne contracts are finalized.',
    'payment.pricing.termsLink': 'Terms',
    'payment.pricing.refundPolicyLink': 'Refund policy',
    'payment.pricing.paymentWindowPending': 'Continue in the payment window.',
    'payment.pricing.billingWindowPending': 'Continue in the billing window.',
    'payment.pricing.paymentCompleted': 'Payment completed.',
    'payment.pricing.paymentConfirmPending': 'Payment confirmation is pending.',
    'payment.pricing.subscriptionActive': 'Subscription is active.',
    'payment.pricing.subscriptionPending': 'Subscription payment is pending.',
    'payment.pricing.errorFallback': 'Payment failed. Please try again.',
    'payment.pricing.agreementRequired': 'Please accept the token expiration, refund, and immediate grant notices.',
    'payment.pricing.agreementLabel': 'One-time payment notices',
    'payment.pricing.agreementDialogTitle': 'Review before payment',
    'payment.pricing.agreementDialogDescription': 'Confirm the token expiration, refund policy, and grant timing before paying for one-time tokens.',
    'payment.pricing.agreementDialogCancel': 'Go back',
    'payment.pricing.agreementDialogConfirm': 'Agree and pay',
    'payment.pricing.agreementExpiration': 'I understand one-time tokens are valid for 1 year.',
    'payment.pricing.agreementRefund': 'I understand unused tokens are refundable within 7 days.',
    'payment.pricing.agreementImmediateGrant': 'I agree tokens are granted immediately after payment confirmation.',
    'payment.plan.token500.badge': 'One-time',
    'payment.plan.token500.billing': 'One-time payment',
    'payment.plan.token500.cta': 'Choose single token',
    'payment.plan.token500.description': 'A one-time token product for getting started lightly.',
    'payment.plan.token500.feature1': 'Buy only when needed',
    'payment.plan.token500.feature2': 'Valid for 1 year',
    'payment.plan.token500.feature3': 'Full refund within 7 days if unused',
    'payment.plan.token500.feature4': 'Token balance updates after payment',
    'payment.plan.token500.name': 'Single token',
    'payment.plan.token500.price': 'KRW 4,900',
    'payment.plan.token500.valueNote': 'Good for getting started',
    'payment.plan.tokenPlus.badge': 'One-time',
    'payment.plan.tokenPlus.billing': 'One-time payment',
    'payment.plan.tokenPlus.cta': 'Choose Token Plus',
    'payment.plan.tokenPlus.description': 'A one-time token product for several analysis runs.',
    'payment.plan.tokenPlus.feature1': 'Buy only when needed',
    'payment.plan.tokenPlus.feature2': 'Valid for 1 year',
    'payment.plan.tokenPlus.feature3': 'Full refund within 7 days if unused',
    'payment.plan.tokenPlus.feature4': 'Token balance updates after payment',
    'payment.plan.tokenPlus.name': 'Token Plus',
    'payment.plan.tokenPlus.price': 'KRW 14,900',
    'payment.plan.tokenPlus.valueNote': '10% better value than 3 single tokens',
    'payment.plan.tokenMax.badge': 'One-time',
    'payment.plan.tokenMax.billing': 'One-time payment',
    'payment.plan.tokenMax.cta': 'Choose Token Max',
    'payment.plan.tokenMax.description': 'A larger one-time token product for more room.',
    'payment.plan.tokenMax.feature1': 'Buy only when needed',
    'payment.plan.tokenMax.feature2': 'Valid for 1 year',
    'payment.plan.tokenMax.feature3': 'Full refund within 7 days if unused',
    'payment.plan.tokenMax.feature4': 'Token balance updates after payment',
    'payment.plan.tokenMax.name': 'Token Max',
    'payment.plan.tokenMax.price': 'KRW 44,900',
    'payment.plan.tokenMax.valueNote': '10% better value than 3 Token Plus purchases',
    'payment.plan.plus.badge': 'Monthly',
    'payment.plan.plus.billing': 'Renews monthly',
    'payment.plan.plus.cta': 'Choose Plus',
    'payment.plan.plus.description': 'The base monthly subscription for individual users.',
    'payment.plan.plus.feature1': 'Access chart similarity analysis',
    'payment.plan.plus.feature2': 'Renews monthly on the original payment day',
    'payment.plan.plus.feature3': 'Renews on month-end when that date does not exist',
    'payment.plan.plus.feature4': 'Account access updates after payment',
    'payment.plan.plus.name': 'Plus',
    'payment.plan.plus.price': 'KRW 9,900',
    'payment.plan.plus.valueNote': 'Use the equivalent of one-time Token Plus every month',
    'payment.plan.plusX2.badge': 'Monthly',
    'payment.plan.plusX2.billing': 'Renews monthly',
    'payment.plan.plusX2.cta': 'Choose Plus x2',
    'payment.plan.plusX2.description': 'A larger monthly subscription for users who need more room.',
    'payment.plan.plusX2.feature1': 'Expanded usage compared with Plus',
    'payment.plan.plusX2.feature2': 'Renews monthly on the original payment day',
    'payment.plan.plusX2.feature3': 'Renews on month-end when that date does not exist',
    'payment.plan.plusX2.feature4': 'Account access updates after payment',
    'payment.plan.plusX2.name': 'Plus x2',
    'payment.plan.plusX2.price': 'KRW 21,900',
    'payment.plan.plusX2.valueNote': 'Use the equivalent of one-time Token Plus x2 every month',
    'payment.account.historyTitle': 'Payment history',
    'payment.account.subscriptionLoading': 'Loading subscription status.',
    'payment.account.subscriptionError': 'Subscription status could not be loaded.',
    'payment.account.noData': 'No data.',
    'payment.account.noActiveSubscription': 'No data.',
    'payment.account.choosePlan': 'Choose a plan',
    'payment.account.plan': 'Plan',
    'payment.account.periodTokens': 'Period tokens',
    'payment.account.nextPayment': 'Next payment',
    'payment.account.scheduledPlan': 'Scheduled plan',
    'payment.account.upgradePlusX2': 'Upgrade to Plus x2',
    'payment.account.changeToPlus': 'Change to Plus',
    'payment.account.cancelSubscription': 'Cancel subscription',
    'payment.account.cancelSubscriptionConfirm': 'Cancel the subscription? Access remains until the current period ends.',
    'payment.account.subscriptionCanceled': 'Subscription canceled.',
    'payment.account.subscriptionPlanUpdated': 'Subscription plan updated.',
    'payment.account.canceled': 'Canceled',
    'payment.account.historyLoading': 'Loading payment history.',
    'payment.account.historyError': 'Payment history could not be loaded.',
    'payment.account.historyEmpty': 'No data.',
    'payment.account.refund': 'Refund',
    'payment.account.refundConfirm': 'Request a refund for this payment?',
    'payment.account.refundCompleted': 'Refund completed.',
    'payment.account.refundRequested': 'Refund request was received.',
    'payment.account.requestFailed': 'The request failed. Please try again.',
    'payment.redirect.eyebrow': 'Payment',
    'payment.redirect.checkingTitle': 'Checking result',
    'payment.redirect.completedTitle': 'Completed',
    'payment.redirect.attentionTitle': 'Needs attention',
    'payment.redirect.checkingMessage': 'Checking the payment result.',
    'payment.redirect.notCompleted': 'The payment was not completed.',
    'payment.redirect.notFound': 'No payment result was found.',
    'payment.redirect.completed': 'Payment completed.',
    'payment.redirect.confirmPending': 'Payment confirmation is pending.',
    'payment.redirect.confirmFailed': 'Payment confirmation failed.',
    'payment.redirect.noSubscriptionPlan': 'No subscription plan was found.',
    'payment.redirect.subscriptionActive': 'Subscription is active.',
    'payment.redirect.subscriptionPending': 'Subscription payment is pending.',
    'payment.redirect.subscriptionFailed': 'Subscription confirmation failed.',
    'payment.redirect.accountLink': 'My account',
    'payment.redirect.pricingLink': 'Pricing',
  },
}
