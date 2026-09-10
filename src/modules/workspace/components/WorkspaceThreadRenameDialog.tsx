import { type FormEvent, useEffect, useRef, useState } from 'react'
import type { ChatThread } from '../api/chat'
import type { Translator } from '../../../shared/types'
import styles from './WorkspaceThreadRenameDialog.module.css'

const maximumThreadTitleLength = 40

type WorkspaceThreadRenameDialogProps = {
  onClose: () => void
  onRename: (thread: ChatThread, title: string) => Promise<void>
  t: Translator
  thread: ChatThread
}

export function WorkspaceThreadRenameDialog({
  onClose,
  onRename,
  t,
  thread,
}: WorkspaceThreadRenameDialogProps) {
  const dialogRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const isSubmittingRef = useRef(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [title, setTitle] = useState(thread.title)
  const normalizedTitle = normalizeThreadTitle(title)
  const isUnchanged = normalizedTitle === thread.title

  useEffect(() => {
    const previouslyFocusedElement = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    inputRef.current?.focus()
    inputRef.current?.select()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmittingRef.current) {
        onClose()
        return
      }

      if (event.key !== 'Tab') return

      const focusableElements = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled)',
      )
      if (!focusableElements?.length) return

      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocusedElement?.focus()
    }
  }, [onClose])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (normalizedTitle.length === 0) {
      setErrorMessage(t('workspace.threadRenameRequired'))
      return
    }
    if (normalizedTitle.length > maximumThreadTitleLength) {
      setErrorMessage(t('workspace.threadRenameTooLong'))
      return
    }
    if (isUnchanged) return

    setErrorMessage(null)
    setIsSubmitting(true)
    isSubmittingRef.current = true

    try {
      await onRename(thread, normalizedTitle)
      onClose()
    } catch {
      setErrorMessage(t('workspace.threadRenameError'))
      setIsSubmitting(false)
      isSubmittingRef.current = false
    }
  }

  return (
    <div
      className={styles.backdrop}
      onClick={(event) => {
        if (event.currentTarget === event.target && !isSubmitting) onClose()
      }}
      role="presentation"
    >
      <section
        aria-describedby="workspace-thread-rename-description"
        aria-labelledby="workspace-thread-rename-title"
        aria-modal="true"
        className={styles.dialog}
        ref={dialogRef}
        role="dialog"
      >
        <header>
          <h2 id="workspace-thread-rename-title">{t('workspace.threadRenameTitle')}</h2>
          <p id="workspace-thread-rename-description">{t('workspace.threadRenameDescription')}</p>
        </header>
        <form onSubmit={handleSubmit}>
          <label htmlFor="workspace-thread-rename-input">{t('workspace.threadRenameLabel')}</label>
          <input
            aria-describedby={errorMessage ? 'workspace-thread-rename-error workspace-thread-rename-count' : 'workspace-thread-rename-count'}
            aria-invalid={Boolean(errorMessage)}
            disabled={isSubmitting}
            id="workspace-thread-rename-input"
            onChange={(event) => {
              setTitle(event.target.value)
              setErrorMessage(null)
            }}
            placeholder={t('workspace.threadRenamePlaceholder')}
            ref={inputRef}
            type="text"
            value={title}
          />
          <div className={styles.inputMeta}>
            <span aria-live="polite" id="workspace-thread-rename-error" role={errorMessage ? 'alert' : undefined}>
              {errorMessage}
            </span>
            <small
              className={normalizedTitle.length > maximumThreadTitleLength ? styles.countInvalid : undefined}
              id="workspace-thread-rename-count"
            >
              {normalizedTitle.length}/{maximumThreadTitleLength}
            </small>
          </div>
          <div className={styles.actions}>
            <button disabled={isSubmitting} onClick={onClose} type="button">
              {t('workspace.threadRenameCancel')}
            </button>
            <button
              className={styles.primaryButton}
              disabled={isSubmitting || isUnchanged}
              type="submit"
            >
              {t(isSubmitting ? 'workspace.threadRenaming' : 'workspace.threadRenameSubmit')}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function normalizeThreadTitle(title: string) {
  return title.replace(/\s+/g, ' ').trim()
}
