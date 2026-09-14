import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { Translator } from '../../../shared/types'
import styles from './AppHeader.module.css'

export function AppHeaderMobileMenu({ children, t }: { children: ReactNode; t: Translator }) {
  const [isOpen, setIsOpen] = useState(false)
  const menuId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return
    panelRef.current?.querySelector<HTMLElement>('button, a')?.focus()

    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) setIsOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setIsOpen(false)
      buttonRef.current?.focus()
    }
    const media = window.matchMedia?.('(max-width: 680px)')
    const onResize = () => { if (!media?.matches) setIsOpen(false) }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    media?.addEventListener('change', onResize)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      media?.removeEventListener('change', onResize)
    }
  }, [isOpen])

  return (
    <div className={styles.mobileMenu} ref={containerRef} onBlur={(event) => {
      if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) setIsOpen(false)
    }}>
      <button
        aria-controls={menuId}
        aria-expanded={isOpen}
        aria-label={t(isOpen ? 'app.closeMenu' : 'app.openMenu')}
        className={styles.mobileMenuToggle}
        onClick={() => setIsOpen((current) => !current)}
        ref={buttonRef}
        type="button"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          {isOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
        </svg>
      </button>
      {isOpen ? (
        <div aria-label={t('app.mobileMenu')} className={styles.mobileMenuPanel} id={menuId} ref={panelRef} role="region"
          onClick={(event) => {
            if (event.target instanceof Element && event.target.closest('a, button')) {
              setIsOpen(false)
              buttonRef.current?.focus()
            }
          }}>
          {children}
        </div>
      ) : null}
    </div>
  )
}
