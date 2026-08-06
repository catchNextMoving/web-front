export function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

export function readBoolean(value: unknown) {
  return typeof value === 'boolean' ? value : null
}

export function readNumber(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  if (typeof value !== 'string' || !value.trim()) {
    return null
  }

  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function readString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value : null
}

export function readStringList(value: unknown) {
  if (!Array.isArray(value)) {
    return null
  }

  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
}

export function readDateTime(value: unknown) {
  if (typeof value === 'string' && value.trim() && !Number.isNaN(Date.parse(value))) {
    return value
  }

  const timestamp = readNumber(value)
  if (timestamp === null) {
    return null
  }

  const milliseconds = timestamp > 10_000_000_000 ? timestamp : timestamp * 1000
  const date = new Date(milliseconds)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export function readTimestamp(value: unknown) {
  const numericValue = readNumber(value)
  if (numericValue !== null) {
    return numericValue
  }

  if (typeof value !== 'string' || !value.trim()) {
    return null
  }

  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? null : Math.floor(parsed / 1000)
}

export function readOptionalTimestamp(value: unknown) {
  return readTimestamp(value) ?? undefined
}
