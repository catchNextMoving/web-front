import { type ChangeEvent, type ClipboardEvent, type DragEvent } from 'react'
import { useLayoutEffect, useRef } from 'react'
import { authRequiredErrorCode, searchRateLimitErrorCode } from '../model/workspaceRequestError'
import type { WorkspaceFlowStatus } from '../model/workspaceFlowTypes'
import type { WorkspaceTimelineViews } from '../model/workspaceTimelineView'
import type {
  ChartSearchStreamFallbackReason,
  SearchEngineVersionControl,
  SearchPreferences,
} from '../../search/model'

import { type ChatMessage, type ChatThread } from '../api/chat'
import type { Translator } from '../../../shared/types'
import { acceptedImageTypes } from '../../search/model.ts'
import styles from '../components/Workspace.module.css'

import { WorkspaceSessionSidebar } from '../components/WorkspaceSessionSidebar'
import { useCompactWorkspace } from '../model/useCompactWorkspace'
import { SearchPreferencePanel } from '../components/WorkspaceSearchPreferences'
import { ThreadList } from '../components/WorkspaceThreadList'
import { MessageTimeline } from '../components/WorkspaceMessageTimeline'
import { formatWorkspaceErrorMessage } from '../model/workspacePresentation'

type WorkspacePageProps = {
  timelineViews?: WorkspaceTimelineViews
  canSubmit: boolean
  deletingThreadIds: number[]
  file: File | null
  isFileAttaching: boolean
  isResponsePending: boolean
  messageListErrorMessage: string | null
  messageListStatus: WorkspaceFlowStatus
  messages: ChatMessage[]
  onDrop: (event: DragEvent<HTMLElement>) => void
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  onPaste: (event: ClipboardEvent<HTMLElement>) => void
  onRemoveFile: () => void
  onNavigateHome: () => void
  onNewAnalysis: () => void
  onPromptChange: (value: string) => void
  onSubmit: () => void
  onThreadDelete: (thread: ChatThread) => void
  onThreadRename: (thread: ChatThread, title: string) => Promise<void>
  onThreadSelect: (thread: ChatThread) => void
  previewUrl: string | null
  prompt: string
  realtimeFallbackReason?: ChartSearchStreamFallbackReason | null
  searchEngineVersions?: SearchEngineVersionControl
  searchPreferences: SearchPreferences
  searchRateLimitRemainingSeconds?: number | null
  selectedThreadId: number | null
  sendErrorMessage: string | null
  sendStatus: WorkspaceFlowStatus
  setSearchPreferences: (preferences: SearchPreferences) => void
  t: Translator
  threadListStatus: WorkspaceFlowStatus
  threadListErrorMessage: string | null
  threads: ChatThread[]
}

export function WorkspacePage({
  timelineViews,
  canSubmit,
  deletingThreadIds,
  file,
  isFileAttaching,
  isResponsePending,
  messageListErrorMessage,
  messageListStatus,
  messages,
  onDrop,
  onFileChange,
  onPaste,
  onRemoveFile,
  onNavigateHome,
  onNewAnalysis,
  onPromptChange,
  onSubmit,
  onThreadDelete,
  onThreadRename,
  onThreadSelect,
  previewUrl,
  prompt,
  realtimeFallbackReason = null,
  searchEngineVersions,
  searchPreferences,
  searchRateLimitRemainingSeconds = null,
  selectedThreadId,
  sendErrorMessage,
  sendStatus,
  setSearchPreferences,
  t,
  threadListStatus,
  threadListErrorMessage,
  threads,
}: WorkspacePageProps) {
  const isCompact = useCompactWorkspace()
  const promptTextareaRef = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    resizePromptTextarea(promptTextareaRef.current)
  }, [prompt])

  function handlePromptChange(event: ChangeEvent<HTMLTextAreaElement>) {
    resizePromptTextarea(event.currentTarget)
    onPromptChange(event.currentTarget.value)
  }

  return (
    <section className={styles.page}>
      <section className={styles.workspace} id="dashboard">
        <WorkspaceSessionSidebar onNavigateHome={onNavigateHome} onNewAnalysis={onNewAnalysis} t={t}>
          {(close) => <ThreadList
            deletingThreadIds={deletingThreadIds}
            onThreadDelete={onThreadDelete}
            onThreadRename={onThreadRename}
            onThreadSelect={(thread) => { onThreadSelect(thread); close() }}
            selectedThreadId={selectedThreadId}
            status={threadListStatus}
            t={t}
            threadListErrorMessage={threadListErrorMessage}
            threads={threads}
          />}
        </WorkspaceSessionSidebar>

        <section className={styles.panel} aria-live="polite">
          <div className={styles.panelNotices}>
            {!isCompact ? <div className={styles.header}>
              <div>
                <p className="eyebrow">{t('workspace.title')}</p>
                <h2>{t('workspace.subtitle')}</h2>
              </div>
            </div> : null}

            {realtimeFallbackReason ? (
              <div className={styles.realtimeFallbackNotice} role="status">
                <span>{t(realtimeFallbackMessageKey(realtimeFallbackReason))}</span>
                {realtimeFallbackReason === 'connection-limit-exceeded' ? (
                  <small>{t('realtime.fallback.connectionLimitHint')}</small>
                ) : null}
              </div>
            ) : null}
          </div>

          <MessageTimeline
            messageListStatus={messageListStatus}
            messageListErrorMessage={messageListErrorMessage}
            messages={messages}
            selectedThreadId={selectedThreadId}
            isSearchPending={isResponsePending}
            isSubmitting={sendStatus === 'loading'}
            timelineViews={timelineViews}
            t={t}
          />

          <form
            className={styles.composer}
            onSubmit={(event) => {
              event.preventDefault()
              onSubmit()
            }}
          >
            {!isCompact ? <SearchPreferencePanel
              engineVersions={searchEngineVersions}
              preferences={searchPreferences}
              setPreferences={setSearchPreferences}
              t={t}
            /> : null}
            <div
              className={previewUrl ? `${styles.composerBox} ${styles.composerBoxActive}` : styles.composerBox}
              onDragOver={(event) => event.preventDefault()}
              onDrop={onDrop}
              onPaste={onPaste}
            >
              <label className={styles.attachButton} aria-label={t('workspace.attach')}>
                <span aria-hidden="true" />
                <input
                  accept={acceptedImageTypes.join(',')}
                  onChange={onFileChange}
                  type="file"
                />
              </label>
              {isCompact ? <SearchPreferencePanel
                engineVersions={searchEngineVersions}
                preferences={searchPreferences}
                setPreferences={setSearchPreferences}
                t={t}
              /> : null}
              <textarea
                aria-label={t('workspace.promptLabel')}
                onChange={handlePromptChange}
                placeholder={t(isCompact ? 'workspace.mobileComposerPlaceholder' : 'workspace.composerPlaceholder')}
                ref={promptTextareaRef}
                rows={1}
                value={prompt}
              />
              <button
                aria-label={isResponsePending ? t('workspace.sending') : t('workspace.send')}
                className={
                  isResponsePending
                    ? `${styles.sendButton} ${styles.sendButtonLoading}`
                    : styles.sendButton
                }
                disabled={!canSubmit}
                type="submit"
              >
                <span aria-hidden="true" />
              </button>
            </div>
            {file ? (
              <div className={styles.pendingPreview}>
                {previewUrl ? (
                  <div className={styles.pendingPreviewImage}>
                    <img alt="" src={previewUrl} />
                    <button
                      aria-label={t('workspace.removeAttachment')}
                      className={styles.pendingPreviewRemove}
                      onClick={onRemoveFile}
                      type="button"
                    >
                      <span aria-hidden="true">×</span>
                    </button>
                  </div>
                ) : null}
                <span>
                  {isFileAttaching ? t('workspace.filePreparing') : file.name}
                </span>
              </div>
            ) : null}
            {sendStatus === 'error' ? (
              <p className={styles.composerError}>
                {sendErrorMessage === authRequiredErrorCode
                  ? t('workspace.authRequired')
                  : sendErrorMessage === searchRateLimitErrorCode
                    ? t('workspace.searchRateLimitExceeded')
                    : t('workspace.sendError')}
                {sendErrorMessage === searchRateLimitErrorCode && searchRateLimitRemainingSeconds !== null ? (
                  <small>{t('workspace.searchRateLimitRetryAfter').replace(
                    '{time}',
                    formatCountdown(searchRateLimitRemainingSeconds),
                  )}</small>
                ) : sendErrorMessage && sendErrorMessage !== authRequiredErrorCode ? (
                  <small>{formatWorkspaceErrorMessage(sendErrorMessage, t)}</small>
                ) : null}
              </p>
            ) : null}
          </form>
        </section>
      </section>
    </section>
  )
}

function realtimeFallbackMessageKey(reason: ChartSearchStreamFallbackReason) {
  if (reason === 'connection-limit-exceeded') return 'realtime.fallback.connectionLimit' as const
  if (reason === 'service-unavailable') return 'realtime.fallback.serviceUnavailable' as const
  return 'realtime.fallback.transportError' as const
}

function formatCountdown(seconds: number) {
  const safeSeconds = Math.max(0, Math.ceil(seconds))
  const hours = Math.floor(safeSeconds / 3600)
  const minutes = Math.floor((safeSeconds % 3600) / 60)
  const remainingSeconds = safeSeconds % 60

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
  }

  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`
}

function resizePromptTextarea(textarea: HTMLTextAreaElement | null) {
  if (!textarea) {
    return
  }

  const lineHeight = Number.parseFloat(window.getComputedStyle(textarea).lineHeight) || 24
  const maxHeight = lineHeight * 3

  textarea.style.height = 'auto'
  const nextHeight = Math.min(textarea.scrollHeight, maxHeight)
  textarea.style.height = `${nextHeight}px`
  textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden'
}
