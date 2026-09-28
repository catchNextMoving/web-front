import type { KeyboardEvent, MouseEvent } from 'react'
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

export function JournalEpisodeFlagActions({ hidden, important, onUpdate, pending, t }: JournalEpisodeFlagActionsProps) {
  const importantLabel = t(important ? 'journal.flags.unmarkImportant' : 'journal.flags.markImportant')
  const hiddenLabel = t(hidden ? 'journal.flags.unhide' : 'journal.flags.hide')
  function stopCardNavigation(event: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>) {
    event.stopPropagation()
  }

  return <div className={styles.episodeFlagActions} onClick={stopCardNavigation} onKeyDown={stopCardNavigation}>
    <button aria-label={importantLabel} aria-pressed={important} className={styles.flagActionButton} disabled={pending}
      onClick={() => void onUpdate({ important: !important })} title={importantLabel} type="button">
      <svg aria-hidden="true" className={styles.flagIcon} fill={important ? 'currentColor' : 'none'} stroke="currentColor"
        strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24">
        <path d="m12 2.5 2.9 6.1 6.7.9-4.8 4.7 1.2 6.8-6-3.5-6 3.5 1.2-6.8-4.8-4.7 6.7-.9Z" />
      </svg>
    </button>
    <button aria-label={hiddenLabel} aria-pressed={hidden} className={styles.flagActionButton} disabled={pending}
      onClick={() => void onUpdate({ hidden: !hidden })} title={hiddenLabel} type="button">
      <svg aria-hidden="true" className={styles.flagIcon} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24">
        <path d="M2.5 12c2.4-4.1 5.6-6.2 9.5-6.2s7.1 2.1 9.5 6.2c-2.4 4.1-5.6 6.2-9.5 6.2S4.9 16.1 2.5 12Z" />
        <circle cx="12" cy="12" r="3" />
        {hidden ? <path d="m3 21 18-18" /> : null}
      </svg>
    </button>
  </div>
}
