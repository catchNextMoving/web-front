import type { AdminBatchPagination } from './adminBatchTypes.ts'

export function parseAdminBatchPagination(value: unknown): AdminBatchPagination {
  const record = readRecord(value, 'pagination')
  assertNumbers(record, ['page', 'size', 'totalElements', 'totalPages'])
  return {
    page: readNumber(record.page, 'pagination.page'),
    size: readNumber(record.size, 'pagination.size'),
    totalElements: readNumber(record.totalElements, 'pagination.totalElements'),
    totalPages: readNumber(record.totalPages, 'pagination.totalPages'),
  }
}

export function readRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Invalid ${label}`)
  }
  return value as Record<string, unknown>
}

export function readArray(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`Invalid ${label}`)
  return value
}

export function readStringArray(value: unknown, label: string): string[] {
  return readArray(value, label).map((item, index) => readString(item, `${label}[${index}]`))
}

export function readNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`Invalid ${label}`)
  return value
}

export function readBoolean(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') throw new Error(`Invalid ${label}`)
  return value
}

export function readNullableNumber(value: unknown, label: string): number | null {
  return value === null ? null : readNumber(value, label)
}

export function readString(value: unknown, label: string): string {
  if (typeof value !== 'string') throw new Error(`Invalid ${label}`)
  return value
}

export function readNullableString(value: unknown, label: string): string | null {
  return value === null ? null : readString(value, label)
}

export function readStringRecord(value: unknown, label: string): Record<string, string> {
  const record = readRecord(value, label)
  return Object.fromEntries(
    Object.entries(record).map(([key, item]) => [key, readString(item, `${label}.${key}`)]),
  )
}

export function readNumberRecord(value: unknown, label: string): Record<string, number> {
  const record = readRecord(value, label)
  return Object.fromEntries(
    Object.entries(record).map(([key, item]) => [key, readNumber(item, `${label}.${key}`)]),
  )
}

export function assertNumbers(record: Record<string, unknown>, keys: string[]) {
  keys.forEach((key) => readNumber(record[key], key))
}

export function assertNullableNumbers(record: Record<string, unknown>, keys: string[]) {
  keys.forEach((key) => readNullableNumber(record[key], key))
}

export function assertStrings(record: Record<string, unknown>, keys: string[]) {
  keys.forEach((key) => readString(record[key], key))
}

export function assertNullableStrings(record: Record<string, unknown>, keys: string[]) {
  keys.forEach((key) => readNullableString(record[key], key))
}

export function assertMember<T extends string>(
  value: string,
  values: readonly T[],
  label: string,
): asserts value is T {
  if (!(values as readonly string[]).includes(value)) throw new Error(`Invalid ${label}`)
}
