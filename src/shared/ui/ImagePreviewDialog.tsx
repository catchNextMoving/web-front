import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import styles from './ImagePreviewDialog.module.css'

type ImagePreviewDialogProps = {
  alt: string
  closeLabel: string
  onClose: () => void
  src: string
  title: string
}

export function ImagePreviewDialog({ alt, closeLabel, onClose, src, title }: ImagePreviewDialogProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previouslyFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === 'Tab') {
        event.preventDefault()
        closeButtonRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocusedElement?.focus()
    }
  }, [onClose])

  return createPortal(
    <div
      className={styles.backdrop}
      onClick={(event) => { if (event.currentTarget === event.target) onClose() }}
      role="presentation"
    >
      <section
        aria-label={title}
        aria-modal="true"
        className={styles.dialog}
        onClick={(event) => { if (event.currentTarget === event.target) onClose() }}
        role="dialog"
      >
        <button aria-label={closeLabel} className={styles.close} onClick={onClose} ref={closeButtonRef} type="button">
          <span aria-hidden="true">×</span>
        </button>
        <img alt={alt} src={src} />
      </section>
    </div>,
    document.body,
  )
}
