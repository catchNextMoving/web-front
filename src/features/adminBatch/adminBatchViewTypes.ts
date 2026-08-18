export type AdminBatchViewFormatters = {
  formatDateTime: (value: string | null | undefined) => string
  formatDuration: (value: number | null | undefined) => string
  formatLifecycleDateTime: (value: string | null | undefined) => string
  formatNumber: (value: number | null | undefined) => string
}
