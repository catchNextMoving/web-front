import { useCallback } from 'react'
import { useEffect, useRef, useState } from 'react'
import type { WorkspaceFlowStatus } from '../model/workspaceFlowTypes'

import { type ChatThread } from '../api/chat'
import type { Translator } from '../../../shared/types'

import styles from './Workspace.module.css'

import { WorkspaceThreadRenameDialog } from './WorkspaceThreadRenameDialog'

import { formatTimestamp, formatWorkspaceErrorMessage } from '../model/workspacePresentation'

export function ThreadList({
  deletingThreadIds,
  onThreadDelete,
  onThreadRename,
  onThreadSelect,
  selectedThreadId,
  status,
  t,
  threadListErrorMessage,
  threads,
}: {
  deletingThreadIds: number[]
  onThreadDelete: (thread: ChatThread) => void
  onThreadRename: (thread: ChatThread, title: string) => Promise<void>
  onThreadSelect: (thread: ChatThread) => void
  selectedThreadId: number | null
  status: WorkspaceFlowStatus
  t: Translator
  threadListErrorMessage: string | null
  threads: ChatThread[]
}) {
  const [openThreadMenuId, setOpenThreadMenuId] = useState<number | null>(null)
  const [renamingThread, setRenamingThread] = useState<ChatThread | null>(null)
  const openThreadMenuRef = useRef<HTMLDivElement>(null)
  const closeRenameDialog = useCallback(() => setRenamingThread(null), [])

  useEffect(() => {
    if (openThreadMenuId === null) return

    const closeMenuOnOutsidePointer = (event: PointerEvent) => {
      if (
        event.target instanceof Node
        && !openThreadMenuRef.current?.contains(event.target)
      ) {
        setOpenThreadMenuId(null)
      }
    }
    const closeMenuOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenThreadMenuId(null)
    }

    document.addEventListener('pointerdown', closeMenuOnOutsidePointer)
    document.addEventListener('keydown', closeMenuOnEscape)

    return () => {
      document.removeEventListener('pointerdown', closeMenuOnOutsidePointer)
      document.removeEventListener('keydown', closeMenuOnEscape)
    }
  }, [openThreadMenuId])

  if (status === 'loading' && threads.length === 0) {
    return <div className={styles.historyList}><p>{t('workspace.historyLoading')}</p></div>
  }

  if (status === 'error' && threads.length === 0) {
    return (
      <div className={styles.historyList}>
        <p className={styles.historyError}>{t('workspace.historyError')}</p>
        {threadListErrorMessage ? (
          <small className={styles.historyErrorDetail}>{formatWorkspaceErrorMessage(threadListErrorMessage, t)}</small>
        ) : null}
      </div>
    )
  }

  return (
    <div className={styles.historyList}>
      {status === 'error' ? (
        <>
          <p className={styles.historyError}>{t('workspace.historyError')}</p>
          {threadListErrorMessage ? (
            <small className={styles.historyErrorDetail}>{formatWorkspaceErrorMessage(threadListErrorMessage, t)}</small>
          ) : null}
        </>
      ) : null}
      {status === 'loading' ? <p>{t('workspace.historyLoading')}</p> : null}
      {status !== 'error' && status !== 'loading' && threads.length === 0 ? <p>{t('workspace.noHistory')}</p> : null}
      {threads.map((thread) => {
        const isDeleting = deletingThreadIds.includes(thread.id)

        return (
          <div
            className={
              thread.id === selectedThreadId
                ? `${styles.historyItem} ${styles.historyItemActive}`
                : styles.historyItem
            }
            key={thread.id}
          >
            <button
              aria-current={thread.id === selectedThreadId ? 'true' : undefined}
              className={styles.historyItemButton}
              onClick={() => onThreadSelect(thread)}
              type="button"
            >
              <strong>{thread.title}</strong>
              <small>
                {formatTimestamp(thread.lastMessageAt)} / {thread.messageCount}
              </small>
            </button>
            <div
              className={styles.historyMenu}
              ref={openThreadMenuId === thread.id ? openThreadMenuRef : undefined}
            >
              <button
                aria-expanded={openThreadMenuId === thread.id}
                aria-label={t('workspace.threadActions')}
                className={styles.historyMenuButton}
                disabled={isDeleting}
                onClick={() => setOpenThreadMenuId(openThreadMenuId === thread.id ? null : thread.id)}
                type="button"
              >
                ...
              </button>
              {openThreadMenuId === thread.id ? (
                <div className={styles.historyMenuPanel}>
                  <button
                    disabled={isDeleting}
                    onClick={() => {
                      setOpenThreadMenuId(null)
                      setRenamingThread(thread)
                    }}
                    type="button"
                  >
                    {t('workspace.threadRename')}
                  </button>
                  <button disabled type="button">
                    {t('workspace.threadSave')}
                  </button>
                  <button
                    className={styles.historyMenuDanger}
                    disabled={isDeleting}
                    onClick={() => {
                      setOpenThreadMenuId(null)
                      onThreadDelete(thread)
                    }}
                    type="button"
                  >
                    {t('workspace.threadDelete')}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        )
      })}
      {renamingThread ? (
        <WorkspaceThreadRenameDialog
          onClose={closeRenameDialog}
          onRename={onThreadRename}
          t={t}
          thread={renamingThread}
        />
      ) : null}
    </div>
  )
}
