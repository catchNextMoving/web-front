type DataLayerEvent = Record<string, unknown> & {
  event?: string
}

export type AnalyticsEventName =
  | 'page_view'
  | 'login_start'
  | 'login_complete'
  | 'login_failed'
  | 'logout_complete'
  | 'sign_up_complete'
  | 'chart_image_selected'
  | 'chart_search_start'
  | 'chart_search_success'
  | 'chart_search_failure'
  | 'chart_history_select'
  | 'phone_verification_prompt_shown'
  | 'phone_verification_prompt_dismissed'
  | 'phone_verification_start'
  | 'phone_verification_start_failed'

declare global {
  interface Window {
    dataLayer?: (DataLayerEvent | IArguments)[]
  }
}

const gtmId = import.meta.env.VITE_GTM_ID?.trim() ?? ''

let isInitialized = false
let analyticsUserId: string | null = null

// Google tags consume gtag commands as Arguments objects, not custom events/arrays.
const pushGoogleTagCommand: (command: 'set', settings: { user_id: string | null }) => void = function () {
  window.dataLayer = window.dataLayer ?? []
  // eslint-disable-next-line prefer-rest-params -- Preserve Google's documented gtag queue format.
  window.dataLayer.push(arguments)
}

export function setAnalyticsUserId(accountId: string | null | undefined) {
  if (!gtmId || typeof window === 'undefined') {
    return
  }

  // Only pass the backend's persistent account ID. Never fall back to OAuth sub or email.
  const nextUserId = accountId?.trim() || null
  if (nextUserId === analyticsUserId) {
    return
  }

  pushGoogleTagCommand('set', { user_id: nextUserId })
  analyticsUserId = nextUserId
}

export function initializeAnalytics() {
  if (!gtmId || isInitialized || typeof window === 'undefined') {
    return
  }

  isInitialized = true
  window.dataLayer = window.dataLayer ?? []
}

export function pushAnalyticsEvent(event: AnalyticsEventName, parameters: Record<string, unknown> = {}) {
  if (!gtmId || typeof window === 'undefined') {
    return
  }

  window.dataLayer = window.dataLayer ?? []
  window.dataLayer.push({
    event,
    ...parameters,
  })
}

export function trackPageView(path: string, title: string) {
  if (typeof window === 'undefined') {
    return
  }

  pushAnalyticsEvent('page_view', {
    page_location: window.location.href,
    page_path: path,
    page_title: title,
  })
}
