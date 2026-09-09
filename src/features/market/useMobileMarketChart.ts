import { useSyncExternalStore } from 'react'

export const mobileMarketChartQuery = '(max-width: 680px)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia?.(mobileMarketChartQuery)
  media?.addEventListener('change', onChange)
  return () => media?.removeEventListener('change', onChange)
}

export function useMobileMarketChart() {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(mobileMarketChartQuery).matches ?? false, () => false)
}
