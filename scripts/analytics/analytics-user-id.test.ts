// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('VITE_GTM_ID', 'GTM-TEST')
  delete window.dataLayer
})

afterEach(() => {
  vi.unstubAllEnvs()
  delete window.dataLayer
})

describe('GA4 User-ID queue', () => {
  test('queues a Google set command before subsequent events without loading a second tag', async () => {
    const { initializeAnalytics, setAnalyticsUserId, pushAnalyticsEvent } = await import('../../src/shared/lib/analytics.ts')
    setAnalyticsUserId('42')
    initializeAnalytics()
    pushAnalyticsEvent('login_complete', { method: 'google' })

    const command = window.dataLayer?.[0] as IArguments
    expect(Object.prototype.toString.call(command)).toBe('[object Arguments]')
    expect(Array.from(command)).toEqual(['set', { user_id: '42' }])
    expect(window.dataLayer?.[1]).toEqual({ event: 'login_complete', method: 'google' })
    expect(document.querySelectorAll('script')).toHaveLength(0)
  })

  test('omits anonymous initial identity and deduplicates repeated account updates', async () => {
    const { setAnalyticsUserId } = await import('../../src/shared/lib/analytics.ts')
    setAnalyticsUserId(undefined)
    setAnalyticsUserId(null)
    expect(window.dataLayer).toBeUndefined()
    setAnalyticsUserId('42')
    setAnalyticsUserId('42')
    setAnalyticsUserId('43')
    setAnalyticsUserId(null)
    setAnalyticsUserId(undefined)
    expect(window.dataLayer?.map((entry) => Array.from(entry as IArguments))).toEqual([
      ['set', { user_id: '42' }],
      ['set', { user_id: '43' }],
      ['set', { user_id: null }],
    ])
  })

  test('clears an existing identity when a response has no usable account ID', async () => {
    const { setAnalyticsUserId } = await import('../../src/shared/lib/analytics.ts')
    setAnalyticsUserId('42')
    setAnalyticsUserId('   ')
    expect(Array.from(window.dataLayer?.[1] as IArguments)).toEqual(['set', { user_id: null }])
  })

  test('leaves local tracking disabled when the GTM environment variable is empty', async () => {
    vi.stubEnv('VITE_GTM_ID', '')
    const { initializeAnalytics, setAnalyticsUserId, pushAnalyticsEvent } = await import('../../src/shared/lib/analytics.ts')
    initializeAnalytics()
    setAnalyticsUserId('42')
    pushAnalyticsEvent('login_complete')
    setAnalyticsUserId(null)
    expect(window.dataLayer).toBeUndefined()
  })
})
