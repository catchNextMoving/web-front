export type AdminBatchViewFormatters = {
  formatDateTime: (value: string | null | undefined) => string
  formatDetailDateTime: (value: string | null | undefined) => readonly [string, string | null]
  formatDuration: (value: number | null | undefined) => string
  formatLifecycleDateTime: (value: string | null | undefined) => string
  formatNumber: (value: number | null | undefined) => string
}
