import styles from './Summary.module.css'

type SummaryTone = 'dark' | 'light'

export function SummaryItem({ label, value }: { label: string; value: string }) {
  return <SummaryItemView label={label} tone="light" value={value} />
}

export function SummaryItemView({
  label,
  tone = 'light',
  value,
}: {
  label: string
  tone?: SummaryTone
  value: string
}) {
  return (
    <div className={tone === 'dark' ? `${styles.summaryItem} ${styles.dark}` : styles.summaryItem}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

export function Metric({ label, value }: { label: string; value: string }) {
  return <MetricView label={label} tone="light" value={value} />
}

export function MetricView({
  label,
  tone = 'light',
  value,
}: {
  label: string
  tone?: SummaryTone
  value: string
}) {
  return (
    <div className={tone === 'dark' ? `${styles.metric} ${styles.dark}` : styles.metric}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
