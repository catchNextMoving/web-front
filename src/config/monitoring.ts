const localGrafanaUrl = 'http://localhost:3001'

export function resolveGrafanaUrl(configuredUrl: string | undefined, isDevelopment: boolean) {
  const candidate = configuredUrl?.trim() || (isDevelopment ? localGrafanaUrl : '')

  if (!candidate) {
    return null
  }

  try {
    const url = new URL(candidate)

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null
    }

    return url.toString()
  } catch {
    return null
  }
}

export const grafanaUrl = resolveGrafanaUrl(
  import.meta.env.VITE_GRAFANA_URL,
  import.meta.env.DEV,
)
