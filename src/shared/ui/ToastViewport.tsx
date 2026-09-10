import { useEffect } from 'react'
import styles from './ToastViewport.module.css'

export type ToastMessage = {
  id: number
  message: string
  tone: 'error' | 'info' | 'success'
}

type ToastViewportProps = {
  onClose: () => void
  toast: ToastMessage | null
}

export function ToastViewport({ onClose, toast }: ToastViewportProps) {
  useEffect(() => {
    if (!toast) {
      return
    }

    const timeoutId = window.setTimeout(onClose, 3800)
    return () => window.clearTimeout(timeoutId)
  }, [onClose, toast])

  if (!toast) {
    return null
  }

  return (
    <div className={styles.viewport} role="status" aria-live="polite">
      <button
        className={`${styles.message} ${toast.tone === 'error' ? styles.error : ''} ${toast.tone === 'success' ? styles.success : ''}`}
        onClick={onClose}
        type="button"
      >
        <span>{toast.message}</span>
      </button>
    </div>
  )
}
