import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useMobileMarketChart } from '../model/useMobileMarketChart'
import styles from './MarketIndicatorToolbar.module.css'

export function MarketIndicatorPickerSurface({ children, title, onClose }: {
  children: ReactNode
  title: string
  onClose: () => void
}) {
  const isMobile = useMobileMarketChart()
  const dialogRef = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!isMobile) return
    const dialog = dialogRef.current
    const previousOverflow = document.body.style.overflow
    dialog?.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog?.close()
      document.body.style.overflow = previousOverflow
    }
  }, [isMobile])

  if (isMobile) return createPortal(
    <dialog aria-label={title} className={styles.mobileIndicatorSheet} id="market-indicator-picker" ref={dialogRef}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className={styles.mobileIndicatorSheetContent}>{children}</div>
    </dialog>, document.body,
  )

  return <section aria-label={title} className={styles.indicatorPicker} id="market-indicator-picker"
    onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}>{children}</section>
}
