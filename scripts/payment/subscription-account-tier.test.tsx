// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createTranslator } from '../../src/app/i18n'
import {
  cancelSubscriptionAndRefresh,
  changeSubscriptionPlanAndRefresh,
  startSubscriptionAndRefresh,
} from '../../src/modules/payment/model/subscriptionActions'
import { usePricingPayment } from '../../src/modules/payment/model/usePricingPayment'
import { usePaymentRedirectResult } from '../../src/modules/payment/model/usePaymentRedirectResult'
import { getPricingPlans } from '../../src/modules/payment/model/pricingPlans'
import { PricingPage } from '../../src/modules/payment/pages/PricingPage'

const api = vi.hoisted(() => ({
  startSubscription: vi.fn(), cancelSubscription: vi.fn(), changeSubscriptionPlan: vi.fn(),
  prepareSubscription: vi.fn(),
}))
const portone = vi.hoisted(() => ({ requestSubscriptionBillingKey: vi.fn(), clearPendingSubscription: vi.fn() }))
vi.mock('../../src/modules/payment/api/payment', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/modules/payment/api/payment')>(), ...api,
}))
vi.mock('../../src/modules/payment/model/portone', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/modules/payment/model/portone')>(), ...portone,
}))

const t = createTranslator('ko')
beforeEach(() => {
  vi.resetAllMocks()
  api.startSubscription.mockResolvedValue({ subscriptionActivated: true })
  api.cancelSubscription.mockResolvedValue({ status: 'CANCELED', accessActive: true })
  api.changeSubscriptionPlan.mockResolvedValue({ scheduledPlanCode: 'plus_x2' })
  api.prepareSubscription.mockResolvedValue({})
  portone.requestSubscriptionBillingKey.mockResolvedValue({ billingKey: 'billing-key' })
})
afterEach(cleanup)

describe('subscription account refresh', () => {
  const actions = [
    { name: 'start', mutation: api.startSubscription, run: (refresh: () => Promise<void>) => startSubscriptionAndRefresh({ planCode: 'plus', billingKey: 'key' }, refresh) },
    { name: 'cancel', mutation: api.cancelSubscription, run: cancelSubscriptionAndRefresh },
    { name: 'change plan', mutation: api.changeSubscriptionPlan, run: (refresh: () => Promise<void>) => changeSubscriptionPlanAndRefresh('plus_x2', refresh) },
  ]

  test.each(actions)('$name refreshes auth only after the successful response and waits for refresh', async ({ mutation, run }) => {
    const order: string[] = []
    const response = { status: 'CANCELED', accessActive: true }
    mutation.mockImplementation(async () => { order.push('mutation'); return response })
    const refresh = vi.fn(async () => { order.push('auth/me') })
    expect(await run(refresh)).toEqual(response)
    expect(order).toEqual(['mutation', 'auth/me'])
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  test.each(actions)('$name does not refresh or retry on mutation failure', async ({ mutation, run }) => {
    mutation.mockRejectedValue(new Error('request failed'))
    const refresh = vi.fn()
    await expect(run(refresh)).rejects.toThrow('request failed')
    expect(refresh).not.toHaveBeenCalled()
    expect(mutation).toHaveBeenCalledTimes(1)
  })

  test.each(actions)('$name propagates refresh failure without repeating the mutation', async ({ mutation, run }) => {
    const refresh = vi.fn().mockRejectedValue(new Error('refresh failed'))
    await expect(run(refresh)).rejects.toThrow('refresh failed')
    expect(mutation).toHaveBeenCalledTimes(1)
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  test('clears pending billing data before refresh even when auth refresh fails', async () => {
    const refresh = vi.fn(async () => {
      expect(portone.clearPendingSubscription).toHaveBeenCalledTimes(1)
      throw new Error('refresh failed')
    })
    await expect(startSubscriptionAndRefresh({ planCode: 'plus', billingKey: 'key' }, refresh)).rejects.toThrow()
  })
})

test('the subscription payment window refreshes user info and never sends tier', async () => {
  const refresh = vi.fn().mockResolvedValue(undefined)
  const showToast = vi.fn()
  const { result } = renderHook(() => usePricingPayment({
    onAuthUserRefresh: refresh, showToast, t,
    user: { accountTier: 'FREE', id: '1', email: 'test@example.com', emailVerified: true, name: 'Test', provider: 'google' },
  }))
  await act(async () => { await result.current.handlePlanSelect(getPricingPlans(t).subscriptionPlans[0]!) })
  expect(api.startSubscription).toHaveBeenCalledWith({ planCode: 'plus', billingKey: 'billing-key' })
  expect(refresh).toHaveBeenCalledTimes(1)
  expect(showToast).toHaveBeenCalledWith(t('payment.pricing.subscriptionActive'), 'success')
  expect(result.current.processingCode).toBeNull()
})

test.each([true, false])('subscription redirect refreshes user info for activation=%s', async (subscriptionActivated) => {
  api.startSubscription.mockResolvedValue({ subscriptionActivated })
  const refresh = vi.fn().mockResolvedValue(undefined)
  const { result } = renderHook(() => usePaymentRedirectResult({
    onAuthUserRefresh: refresh, t,
    searchParams: new URLSearchParams({ billingKey: 'redirect-key', planCode: 'plus' }),
  }))
  await waitFor(() => expect(result.current.status).toBe(subscriptionActivated ? 'success' : 'error'))
  expect(api.startSubscription).toHaveBeenCalledWith({ planCode: 'plus', billingKey: 'redirect-key' })
  expect(api.startSubscription).toHaveBeenCalledTimes(1)
  expect(refresh).toHaveBeenCalledTimes(1)
})

test.each(['ko', 'en'] as const)('pricing shows localized server-owned tier in %s', (locale) => {
  const translate = createTranslator(locale)
  render(<MemoryRouter><PricingPage
    locale={locale} t={translate} onAuthUserRefresh={vi.fn()} onGoogleLogin={vi.fn()}
    onLocaleChange={vi.fn()} onLogout={vi.fn()} onWorkspaceClick={vi.fn()} showToast={vi.fn()}
    user={{ accountTier: 'PAID', id: '1', email: 'test@example.com', emailVerified: true, name: 'Test', provider: 'google', role: 'user', tokenBalance: 0 }}
  /></MemoryRouter>)
  expect(screen.getByText(`${translate('account.tier')}: ${translate('account.tier.paid')}`)).not.toBeNull()
})
