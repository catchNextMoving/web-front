import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { isBetaMode } from '../../../shared/config/productMode'
import type { Translator } from '../../../shared/types'
import { useCompactWorkspace } from '../model/useCompactWorkspace'
import styles from './Workspace.module.css'

type WorkspaceSessionSidebarProps = {
  children: (close: () => void) => ReactNode
  onNavigateHome: () => void
  onNewAnalysis: () => void
  t: Translator
}

export function WorkspaceSessionSidebar(props: WorkspaceSessionSidebarProps) {
  const isCompact = useCompactWorkspace()
  return <SessionSidebarLayout {...props} isCompact={isCompact} key={isCompact ? 'compact' : 'desktop'} />
}

function SessionSidebarLayout({ children, isCompact, onNavigateHome, onNewAnalysis, t }: WorkspaceSessionSidebarProps & { isCompact: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dialogId = useId()
  const close = useCallback(() => setIsOpen(false), [])

  useEffect(() => {
    if (!isCompact || !isOpen) return
    const dialog = dialogRef.current
    const trigger = triggerRef.current
    dialog?.showModal()
    return () => {
      dialog?.close()
      trigger?.focus()
    }
  }, [isCompact, isOpen])

  const brand = (
    <button className={styles.brand} onClick={onNavigateHome} type="button">
      <img src="/catchnexttrading_logo.png" alt="" />
      <span className={styles.brandName}>
        <span className={styles.brandTitle}>{t('app.brand')}</span>
        {isBetaMode ? <small>{t('app.beta')}</small> : null}
      </span>
    </button>
  )
  const content = (
    <>
      <div className={styles.heading}>
        <span>{t('workspace.history')}</span>
        <button className={styles.compactButton} onClick={() => { onNewAnalysis(); close() }} type="button">
          {t('workspace.newSearch')}
        </button>
        {isCompact ? <button className={styles.sessionClose} onClick={close} type="button" aria-label={t('workspace.closeSessions')}>
          <span aria-hidden="true">×</span>
        </button> : null}
      </div>
      {children(close)}
    </>
  )

  if (!isCompact) return <aside className={styles.sidebar} aria-label={t('workspace.history')}>{brand}{content}</aside>

  return (
    <>
      <header className={styles.mobileTopbar}>
        {brand}
        <button aria-controls={dialogId} aria-expanded={isOpen} aria-haspopup="dialog" aria-label={t('workspace.history')}
          className={styles.sessionToggle} onClick={() => setIsOpen(true)} ref={triggerRef} title={t('workspace.history')} type="button">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <button className={styles.compactButton} onClick={onNewAnalysis} type="button">+ {t('workspace.newSearch')}</button>
      </header>
      {isOpen ? createPortal(
        <dialog aria-label={t('workspace.history')} className={styles.sessionDrawer} id={dialogId} ref={dialogRef}
          onKeyDownCapture={(event) => {
            // Prevent the browser from also closing this drawer when Escape dismisses a child overlay.
            if (event.key === 'Escape' && event.currentTarget.querySelector('[role="dialog"], [aria-expanded="true"]')) event.preventDefault()
          }}
          onCancel={(event) => {
            event.preventDefault()
            close()
          }}
          onClick={(event) => { if (event.target === event.currentTarget) close() }}>
          <div className={styles.sessionDrawerContent}>
            {content}
          </div>
        </dialog>, document.body,
      ) : null}
    </>
  )
}
