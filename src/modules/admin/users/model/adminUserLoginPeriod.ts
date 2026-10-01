export type AdminUserLoginPeriod = 7 | 30
export type AdminUserListView = AdminUserLoginPeriod | 'all'

export function readLoginPeriod(value: string | null): AdminUserLoginPeriod | null {
  return value === '7' ? 7 : value === '30' ? 30 : null
}

export function createLoginRange(days: AdminUserLoginPeriod, asOf: string) {
  const end = Date.parse(asOf)
  if (!Number.isFinite(end)) return null
  const fractionalSeconds = asOf.match(/\.(\d+)Z$/)?.[1]
  let start = new Date(end - days * 24 * 60 * 60 * 1000).toISOString()
  // Preserve the server's UTC sub-millisecond precision at both inclusive boundaries.
  if (fractionalSeconds) start = start.replace(/\.\d{3}Z$/, `.${fractionalSeconds}Z`)
  return { lastLoginFrom: start, lastLoginTo: asOf }
}
