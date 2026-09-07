import {
  cancelSubscription,
  changeSubscriptionPlan,
  startSubscription,
  type SubscriptionPlanCode,
  type SubscriptionStartRequest,
} from '../../lib/api/payment'
import { clearPendingSubscription } from './portone'

type RefreshAuthUser = () => Promise<void>

export async function startSubscriptionAndRefresh(request: SubscriptionStartRequest, refreshUser: RefreshAuthUser) {
  const result = await startSubscription(request)
  clearPendingSubscription()
  await refreshUser()
  return result
}

// Management UI is disabled. Use these actions when enabling it so remaining
// paid access after cancellation or plan changes is resolved by auth/me.
export async function cancelSubscriptionAndRefresh(refreshUser: RefreshAuthUser) {
  const result = await cancelSubscription()
  await refreshUser()
  return result
}

export async function changeSubscriptionPlanAndRefresh(planCode: SubscriptionPlanCode, refreshUser: RefreshAuthUser) {
  const result = await changeSubscriptionPlan(planCode)
  await refreshUser()
  return result
}
