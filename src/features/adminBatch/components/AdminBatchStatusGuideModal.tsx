import { useEffect, useRef } from 'react'
import type { Translator } from '../../../types'
import styles from '../../../pages/AdminBinanceBatchPage.module.css'
import modalStyles from './AdminBatchStatusGuideModal.module.css'
import {
  dataFileStatuses,
  lifecycleCategories,
  runStatuses,
  sourceFileStatuses,
  statusDescription,
} from '../adminBatchPresentation'
import { StatusBadge } from './AdminBatchUi'

const focusableSelector = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export function AdminBatchStatusGuideModal({
  onClose,
  t,
}: {
  onClose: () => void
  t: Translator
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const modalRef = useRef<HTMLElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const groups = [
    { statuses: runStatuses, title: t('adminBatch.runStatusesTitle') },
    { statuses: sourceFileStatuses, title: t('adminBatch.sourceFileStatusesTitle') },
    { statuses: dataFileStatuses, title: t('adminBatch.dataFileStatusesTitle') },
    { statuses: lifecycleCategories, title: t('adminBatch.lifecycleStatusesTitle') },
  ]

  useEffect(() => {
    previousFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
    closeButtonRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }

      if (event.key !== 'Tab' || !modalRef.current) {
        return
      }

      const focusableElements = Array.from(
        modalRef.current.querySelectorAll<HTMLElement>(focusableSelector),
      )
      const first = focusableElements[0]
      const last = focusableElements.at(-1)

      if (!first || !last) {
        event.preventDefault()
        return
      }

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      previousFocusRef.current?.focus()
    }
  }, [onClose])

  return (
    <div
      className={modalStyles.modalBackdrop}
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) {
          onClose()
        }
      }}
    >
      <section
        aria-labelledby="status-guide-title"
        aria-modal="true"
        className={modalStyles.statusGuideModal}
        ref={modalRef}
        role="dialog"
      >
        <header>
          <div>
            <h2 id="status-guide-title">{t('adminBatch.statusGuideTitle')}</h2>
            <p>{t('adminBatch.statusGuideHint')}</p>
          </div>
          <button
            aria-label={t('adminBatch.closeStatusGuide')}
            className={styles.iconButton}
            onClick={onClose}
            ref={closeButtonRef}
            type="button"
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <div className={modalStyles.statusGuideGroups}>
          {groups.map((group) => (
            <section key={group.title}>
              <h3>{group.title}</h3>
              <dl>
                {group.statuses.map((status) => (
                  <div key={status}>
                    <dt><StatusBadge status={status} t={t} /></dt>
                    <dd>{statusDescription(status, t)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </section>
    </div>
  )
}
