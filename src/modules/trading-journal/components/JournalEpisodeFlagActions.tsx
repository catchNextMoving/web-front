import { useId, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from 'react'
import type { Translator } from '../../../shared/types'
import type { JournalEpisodeUpdate } from '../api/tradingJournal.ts'
import styles from './TradingJournal.module.css'

type JournalEpisodeFlagActionsProps = {
  hidden: boolean
  important: boolean
  onUpdate: (input: JournalEpisodeUpdate) => Promise<boolean>
  pending: boolean
  t: Translator
}

/** Keeps the card affordances compact without making the two state changes undiscoverable. */
export function JournalEpisodeFlagActions({ hidden, important, onUpdate, pending, t }: JournalEpisodeFlagActionsProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const importantLabel = t(important ? 'journal.flags.unmarkImportant' : 'journal.flags.markImportant')
  const hiddenLabel = t(hidden ? 'journal.flags.unhide' : 'journal.flags.hide')

  function stopCardNavigation(event: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>) {
    event.stopPropagation()
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    stopCardNavigation(event)
    if (event.key === 'Escape') {
      event.preventDefault()
      setMenuOpen(false)
      rootRef.current?.querySelector<HTMLButtonElement>('[data-flag-menu-trigger]')?.focus()
    }
  }

  return <div className={styles.episodeFlagActions} onBlur={handleBlur} onClick={stopCardNavigation} onKeyDown={handleKeyDown} ref={rootRef}>
    <button aria-label={importantLabel} aria-pressed={important} className={styles.flagIconButton} disabled={pending}
      onClick={() => void onUpdate({ important: !important })} title={importantLabel} type="button">
      <span aria-hidden="true">{important ? '★' : '☆'}</span>
    </button>
    <div className={styles.flagMenu}>
      <button aria-controls={menuId} aria-expanded={menuOpen} aria-haspopup="menu" aria-label={t('journal.flags.moreActions')}
        className={styles.flagIconButton} data-flag-menu-trigger disabled={pending} onClick={() => setMenuOpen((value) => !value)}
        title={t('journal.flags.moreActions')} type="button"><span aria-hidden="true">⋯</span></button>
      {menuOpen ? <div aria-label={t('journal.flags.moreActions')} className={styles.flagMenuPopover} id={menuId} role="menu">
        <button aria-checked={hidden} disabled={pending} onClick={() => {
          setMenuOpen(false)
          void onUpdate({ hidden: !hidden })
        }} role="menuitemcheckbox" title={hiddenLabel} type="button">
          <span aria-hidden="true">{hidden ? '↩' : '⊘'}</span>{hiddenLabel}
        </button>
      </div> : null}
    </div>
  </div>
}
