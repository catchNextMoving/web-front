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
    dataLayer?: DataLayerEvent[]
  }
}

const gtmId = import.meta.env.VITE_GTM_ID?.trim() ?? ''

let isInitialized = false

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
