import { Fragment, type ChangeEvent, type ClipboardEvent, type DragEvent, useCallback } from 'react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  authRequiredErrorCode,
  csrfUnavailableErrorCode,
  type ChatFlowStatus,
  type SearchPreferences,
} from '../../features/search/useChartSearchFlow'
import { readInputPattern } from '../../features/search/chartInputPattern'
import { isInProgressChartSearchStatus } from '../../features/search/chartSearchRealtimeState'
import { isBetaMode } from '../../config/productMode'
import {
  chatAttachmentUrl,
  type ChatAttachment,
  type ChatMessage,
  type ChatThread,
} from '../../lib/api/chat'
import type { Translator } from '../../types'
import { acceptedImageTypes } from '../../types'
import styles from './WorkspacePage.module.css'
import { InputPatternCard } from './WorkspaceInputPatternCard'
import { AssistantSearchContent } from './WorkspaceSearchResults'
import { WorkspaceThreadRenameDialog } from './WorkspaceThreadRenameDialog'
import { WorkspaceSessionSidebar } from './WorkspaceSessionSidebar'
import { useCompactWorkspace } from './useCompactWorkspace'

type WorkspacePageProps = {
  canSubmit: boolean
  deletingThreadIds: number[]
  file: File | null
  isFileAttaching: boolean
  isResponsePending: boolean
  messageListErrorMessage: string | null
  messageListStatus: ChatFlowStatus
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
  searchPreferences: SearchPreferences
  selectedThreadId: number | null
  sendErrorMessage: string | null
  sendStatus: ChatFlowStatus
  setSearchPreferences: (preferences: SearchPreferences) => void
  t: Translator
  threadListStatus: ChatFlowStatus
  threadListErrorMessage: string | null
  threads: ChatThread[]
}

export function WorkspacePage({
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
  searchPreferences,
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
          {!isCompact ? <div className={styles.header}>
            <div>
              <p className="eyebrow">{t('workspace.title')}</p>
              <h2>{t('workspace.subtitle')}</h2>
            </div>
          </div> : null}

          <MessageTimeline
            messageListStatus={messageListStatus}
            messageListErrorMessage={messageListErrorMessage}
            messages={messages}
            selectedThreadId={selectedThreadId}
            isSearchPending={isResponsePending}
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
                {sendErrorMessage === authRequiredErrorCode ? t('workspace.authRequired') : t('workspace.sendError')}
                {sendErrorMessage && sendErrorMessage !== authRequiredErrorCode ? (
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

function SearchPreferencePanel({
  preferences,
  setPreferences,
  t,
}: {
  preferences: SearchPreferences
  setPreferences: (preferences: SearchPreferences) => void
  t: Translator
}) {
  const isCompact = useCompactWorkspace()
  const panelRef = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    if (!isCompact) return
    const onPointerDown = (event: PointerEvent) => {
      const panel = panelRef.current
      if (panel?.open && event.target instanceof Node && !panel.contains(event.target)) panel.open = false
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const panel = panelRef.current
      if (event.key === 'Escape' && panel?.open) {
        panel.open = false
        panel.querySelector('summary')?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isCompact])
  const resultLimitSummary = formatMessage(t('workspace.preferences.resultLimit.summary'), {
    count: preferences.resultLimit,
  })
  const timeframeSummaryKey = {
    ANY_TIMEFRAME: 'workspace.preferences.timeframe.any.summary',
    EXACT_TIMEFRAME: 'workspace.preferences.timeframe.exact.summary',
    SAME_TIME_UNIT: 'workspace.preferences.timeframe.sameUnit.summary',
  } as const
  const symbolSummaryKey = {
    ANY_SYMBOL: 'workspace.preferences.symbol.any.summary',
    SAME_SYMBOL_ONLY: 'workspace.preferences.symbol.same.summary',
  } as const
  const assetClassSummaryKey = {
    ANY_ASSET_CLASS: 'workspace.preferences.assetClass.any.summary',
    SAME_ASSET_CLASS: 'workspace.preferences.assetClass.same.summary',
  } as const
  const instrumentTypeSummaryKey = {
    ANY: 'workspace.preferences.instrumentType.any.summary',
    SAME_INSTRUMENT_TYPE: 'workspace.preferences.instrumentType.same.summary',
  } as const
  const productFormSummaryKey = {
    ANY: 'workspace.preferences.productForm.any.summary',
    SAME_PRODUCT_FORM: 'workspace.preferences.productForm.same.summary',
  } as const
  return (
    <details className={styles.preferencePanel} ref={panelRef}>
      <summary className={styles.preferenceHeader} aria-label={isCompact ? t('workspace.preferences.title') : undefined}
        title={isCompact ? t('workspace.preferences.title') : undefined}>
        {isCompact ? (
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
            <path d="m9.5 3-.6 2.2-1.5.9-2.2-.6-2.5 4.3 1.6 1.6v1.7l-1.6 1.6 2.5 4.3 2.2-.6 1.5.9.6 2.2h5l.6-2.2 1.5-.9 2.2.6 2.5-4.3-1.6-1.6v-1.7l1.6-1.6-2.5-4.3-2.2.6-1.5-.9L14.5 3Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        ) : <><strong>{t('workspace.preferences.title')}</strong><span>{t('workspace.preferences.description')}</span></>}
      </summary>
      <div className={styles.preferenceGrid}>
        <PreferenceGroup
          description={t('workspace.preferences.resultLimit.description')}
          label={t('workspace.preferences.resultLimit')}
          name="resultLimit"
          onChange={(resultLimit) => setPreferences({ ...preferences, resultLimit })}
          options={[
            { label: '10', value: 10 },
            { label: '20', value: 20 },
            { label: '30', value: 30 },
          ]}
          summary={resultLimitSummary}
          value={preferences.resultLimit}
        />
        <PreferenceGroup
          description={t('workspace.preferences.timeframe.description')}
          label={t('workspace.preferences.timeframe')}
          name="timeframeMode"
          onChange={(timeframeMode) => setPreferences({ ...preferences, timeframeMode })}
          options={[
            { label: t('workspace.preferences.timeframe.exact'), value: 'EXACT_TIMEFRAME' },
            { label: t('workspace.preferences.timeframe.sameUnit'), value: 'SAME_TIME_UNIT' },
            { label: t('workspace.preferences.any'), value: 'ANY_TIMEFRAME' },
          ]}
          summary={t(timeframeSummaryKey[preferences.timeframeMode])}
          value={preferences.timeframeMode}
        />
        <PreferenceGroup
          description={t('workspace.preferences.symbol.description')}
          label={t('workspace.preferences.symbol')}
          name="symbolMode"
          onChange={(symbolMode) => setPreferences({ ...preferences, symbolMode })}
          options={[
            { label: t('workspace.preferences.symbol.same'), value: 'SAME_SYMBOL_ONLY' },
            { label: t('workspace.preferences.any'), value: 'ANY_SYMBOL' },
          ]}
          summary={t(symbolSummaryKey[preferences.symbolMode])}
          value={preferences.symbolMode}
        />
        <PreferenceGroup
          description={t('workspace.preferences.assetClass.description')}
          label={t('workspace.preferences.assetClass')}
          name="assetScope"
          onChange={(assetScope) => setPreferences({ ...preferences, assetScope })}
          options={[
            { label: t('workspace.preferences.assetClass.same'), value: 'SAME_ASSET_CLASS' },
            { label: t('workspace.preferences.any'), value: 'ANY_ASSET_CLASS' },
          ]}
          summary={t(assetClassSummaryKey[preferences.assetScope])}
          value={preferences.assetScope}
        />
        <PreferenceGroup
          description={t('workspace.preferences.productForm.description')}
          label={t('workspace.preferences.productForm')}
          name="productFormScope"
          onChange={(productFormScope) => setPreferences({ ...preferences, productFormScope })}
          options={[
            { label: t('workspace.preferences.productForm.same'), value: 'SAME_PRODUCT_FORM' },
            { label: t('workspace.preferences.any'), value: 'ANY' },
          ]}
          summary={t(productFormSummaryKey[preferences.productFormScope])}
          value={preferences.productFormScope}
        />
        <PreferenceGroup
          description={t('workspace.preferences.instrumentType.description')}
          label={t('workspace.preferences.instrumentType')}
          name="instrumentTypeScope"
          onChange={(instrumentTypeScope) => setPreferences({ ...preferences, instrumentTypeScope })}
          options={[
            { label: t('workspace.preferences.instrumentType.same'), value: 'SAME_INSTRUMENT_TYPE' },
            { label: t('workspace.preferences.any'), value: 'ANY' },
          ]}
          summary={t(instrumentTypeSummaryKey[preferences.instrumentTypeScope])}
          value={preferences.instrumentTypeScope}
        />
      </div>
    </details>
  )
}

function PreferenceGroup<TValue extends number | string>({
  description,
  label,
  name,
  onChange,
  options,
  summary,
  value,
}: {
  description: string
  label: string
  name: string
  onChange: (value: TValue) => void
  options: Array<{ label: string; value: TValue }>
  summary: string
  value: TValue
}) {
  return (
    <fieldset className={styles.preferenceGroup}>
      <legend>
        <span>{label}</span>
        <button
          aria-label={description}
          className={styles.preferenceInfo}
          data-tooltip={description}
          type="button"
        >
          !
        </button>
      </legend>
      <div className={styles.segmentedControl}>
        {options.map((option) => (
          <label
            className={
              [
                styles.segmentedOption,
                option.value === value ? styles.segmentedOptionActive : '',
              ].filter(Boolean).join(' ')
            }
            key={option.value}
          >
            <input
              checked={option.value === value}
              name={name}
              onChange={() => onChange(option.value)}
              type="radio"
              value={option.value}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      <small>{summary}</small>
    </fieldset>
  )
}

function formatMessage(template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (message, [key, value]) => message.replace(`{${key}}`, String(value)),
    template,
  )
}

function formatWorkspaceErrorMessage(message: string, t: Translator) {
  if (message === authRequiredErrorCode) {
    return t('workspace.authRequired')
  }

  if (message === csrfUnavailableErrorCode) {
    return t('workspace.csrfUnavailable')
  }

  return message
}

function ThreadList({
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
  status: ChatFlowStatus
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

export function MessageTimeline({
  isSearchPending,
  messageListStatus,
  messageListErrorMessage,
  messages,
  selectedThreadId,
  t,
}: {
  isSearchPending: boolean
  messageListStatus: ChatFlowStatus
  messageListErrorMessage: string | null
  messages: ChatMessage[]
  selectedThreadId: number | null
  t: Translator
}) {
  const isCompact = useCompactWorkspace()
  const streamRef = useRef<HTMLDivElement>(null)
  const latestMessageKey = messages.map((message) => {
    const status = typeof message.contentJson?.status === 'string' ? message.contentJson.status : ''
    const requestId = typeof message.contentJson?.requestId === 'number' ? message.contentJson.requestId : ''

    return `${message.id}:${status}:${requestId}:${message.attachments.length}`
  }).join('|')
  const pendingAssistantMessage = messages.findLast((message) => (
    message.role === 'ASSISTANT'
    && isInProgressChartSearchStatus(message.contentJson?.status)
  )) ?? null
  const pendingAssistantMessageId = pendingAssistantMessage?.id ?? null
  const hasPendingInputPattern = Boolean(
    pendingAssistantMessage?.contentJson
    && readInputPattern(pendingAssistantMessage.contentJson),
  )

  useEffect(() => {
    const stream = streamRef.current
    if (!stream) {
      return
    }

    const frameId = window.requestAnimationFrame(() => {
      stream.scrollTop = isCompact && messages.length === 0 && !isSearchPending ? 0 : stream.scrollHeight
    })

    return () => window.cancelAnimationFrame(frameId)
  }, [isCompact, isSearchPending, latestMessageKey, messageListStatus, messages.length, selectedThreadId])

  if (selectedThreadId && messageListStatus === 'loading') {
    return (
      <div className={styles.stream} ref={streamRef}>
        <StateMessage body={t('workspace.messagesLoading')} title={t('workspace.assistantResult')} />
      </div>
    )
  }

  if (selectedThreadId && messageListStatus === 'error') {
    return (
      <div className={styles.stream} ref={streamRef}>
        <StateMessage body={t('workspace.messagesError')} title={t('state.errorTitle')} />
        {messageListErrorMessage ? (
          <p className={styles.composerError}>{formatWorkspaceErrorMessage(messageListErrorMessage, t)}</p>
        ) : null}
      </div>
    )
  }

  if (messages.length === 0) {
    return (
      <div className={styles.stream} ref={streamRef}>
        {isSearchPending ? (
          <SearchPendingIndicator t={t} />
        ) : (
          <WorkspaceWelcome t={t} />
        )}
      </div>
    )
  }

  return (
    <div className={styles.stream} ref={streamRef}>
      {messages.map((message, index) => {
        if (message.role === 'USER') {
          return (
            <div className={styles.messageRail} key={message.id}>
              <MessageArticle message={message} t={t} />
            </div>
          )
        }

        const isAssistantPending = message.role === 'ASSISTANT'
          && isInProgressChartSearchStatus(message.contentJson?.status)
        const isLastMessageInTurn = index === messages.length - 1 || messages[index + 1]?.role === 'USER'

        return (
          <Fragment key={message.id}>
            {message.id === pendingAssistantMessageId ? (
              <SearchPendingIndicator hasInputPattern={hasPendingInputPattern} t={t} />
            ) : null}
            {message.contentJson ? (
              <InputPatternMessage contentJson={message.contentJson} t={t} />
            ) : null}
            {isAssistantPending ? null : <MessageArticle message={message} t={t} />}
            {!isAssistantPending && isLastMessageInTurn ? (
              <hr className={styles.conversationDivider} />
            ) : null}
          </Fragment>
        )
      })}
      {isSearchPending && pendingAssistantMessageId === null ? <SearchPendingIndicator t={t} /> : null}
    </div>
  )
}

function SearchPendingIndicator({
  hasInputPattern = false,
  t,
}: {
  hasInputPattern?: boolean
  t: Translator
}) {
  const description = hasInputPattern
    ? t('workspace.searchPendingSearching')
    : t('workspace.searchPendingAnalyzing')

  return (
    <div
      aria-label={description}
      className={styles.searchPendingIndicator}
      role="status"
    >
      <span className={styles.searchPendingSpinner} aria-hidden="true" />
      <span className={styles.searchPendingText}>{description}</span>
    </div>
  )
}

function MessageArticle({
  message,
  t,
}: {
  message: ChatMessage
  t: Translator
}) {
  if (message.role === 'USER') {
    return <UserMessageArticle message={message} t={t} />
  }

  const hasStructuredSearchContent = typeof message.contentJson?.status === 'string'

  return (
    <article className={`${styles.message} ${styles.assistantMessage}`}>
      <span>{t('workspace.assistantResult')}</span>
      {message.content && !hasStructuredSearchContent ? <p>{message.content}</p> : null}
      {message.contentJson ? (
        <AssistantSearchContent contentJson={message.contentJson} t={t} />
      ) : null}
      <small>{formatTimestamp(message.createdAt)}</small>
    </article>
  )
}

function UserMessageArticle({
  message,
  t,
}: {
  message: ChatMessage
  t: Translator
}) {
  const isCompact = useCompactWorkspace()
  const userTurnLabel = typeof message.userTurnIndex === 'number' ? `#${message.userTurnIndex}` : null
  const requestHeader = <div className={styles.userMessageHeader}>
    <span>{t('workspace.userRequest')}</span>
    {userTurnLabel ? <span className={styles.userTurnBadge}>{userTurnLabel}</span> : null}
  </div>
  const attachmentFileNames = message.attachments.flatMap((attachment) => {
    const fileName = attachment.originalFilename?.trim()
    return fileName ? [{ id: attachment.id, fileName }] : []
  })
  const [previewAttachmentId, setPreviewAttachmentId] = useState<number | null>(null)
  const previewAttachment = message.attachments.find((attachment) => attachment.id === previewAttachmentId)
  const closeImagePreview = useCallback(() => setPreviewAttachmentId(null), [])

  return (
    <>
      <article className={`${styles.message} ${styles.userMessage}`}>
        {isCompact ? requestHeader : null}
        {message.attachments.length > 0 ? (
          <div className={styles.userMessageAttachments}>
            {message.attachments.map((attachment) => (
              <span
                className={styles.userMessageAttachmentFrame}
                key={attachment.id}
                onClick={() => setPreviewAttachmentId(attachment.id)}
                title={t('workspace.imagePreview.open')}
              >
                <img
                  alt={attachment.originalFilename ?? t('workspace.imagePreview.alt')}
                  src={chatAttachmentUrl(attachment.contentUrl)}
                />
              </span>
            ))}
          </div>
        ) : null}
        <div className={styles.userMessageBody}>
          {!isCompact ? requestHeader : null}
          {attachmentFileNames.length > 0 || message.content ? (
            <div className={styles.userMessageContent}>
              {attachmentFileNames.length > 0 ? (
                <ul
                  aria-label={t('workspace.userRequestImageNames')}
                  className={styles.userMessageFileNames}
                >
                  {attachmentFileNames.map(({ fileName, id }) => (
                    <li key={id} title={fileName}>{fileName}</li>
                  ))}
                </ul>
              ) : null}
              {message.content ? <p>{message.content}</p> : null}
            </div>
          ) : null}
          <small>{formatTimestamp(message.createdAt)}</small>
        </div>
      </article>
      {previewAttachment ? (
        <ImagePreviewDialog
          attachment={previewAttachment}
          onClose={closeImagePreview}
          t={t}
        />
      ) : null}
    </>
  )
}

function ImagePreviewDialog({
  attachment,
  onClose,
  t,
}: {
  attachment: ChatAttachment
  onClose: () => void
  t: Translator
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previouslyFocusedElement = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }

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

  return (
    <div
      className={styles.imagePreviewBackdrop}
      onClick={(event) => {
        if (event.currentTarget === event.target) {
          onClose()
        }
      }}
      role="presentation"
    >
      <section
        aria-label={t('workspace.imagePreview.title')}
        aria-modal="true"
        className={styles.imagePreviewDialog}
        onClick={(event) => {
          if (event.currentTarget === event.target) {
            onClose()
          }
        }}
        role="dialog"
      >
        <button
          aria-label={t('workspace.imagePreview.close')}
          className={styles.imagePreviewClose}
          onClick={onClose}
          ref={closeButtonRef}
          type="button"
        >
          <span aria-hidden="true">×</span>
        </button>
        <img
          alt={attachment.originalFilename ?? t('workspace.imagePreview.alt')}
          src={chatAttachmentUrl(attachment.contentUrl)}
        />
      </section>
    </div>
  )
}

function InputPatternMessage({
  contentJson,
  t,
}: {
  contentJson: Record<string, unknown>
  t: Translator
}) {
  const inputPattern = readInputPattern(contentJson)

  if (!inputPattern) {
    return null
  }

  return (
    <article className={`${styles.message} ${styles.inputPatternMessage}`}>
      <InputPatternCard pattern={inputPattern} t={t} />
    </article>
  )
}

function StateMessage({ body, title }: { body: string; title: string }) {
  return (
    <article className={`${styles.message} ${styles.assistantMessage}`}>
      <span>{title}</span>
      <p>{body}</p>
    </article>
  )
}

function WorkspaceWelcome({ t }: { t: Translator }) {
  const isCompact = useCompactWorkspace()
  const Guide = isCompact ? 'details' : 'section'
  const GuideHeading = isCompact ? 'summary' : 'h4'
  const preferenceItems = [
    {
      descriptionKey: 'workspace.preferences.resultLimit.description',
      labelKey: 'workspace.preferences.resultLimit',
      options: [],
    },
    {
      descriptionKey: 'workspace.preferences.timeframe.description',
      labelKey: 'workspace.preferences.timeframe',
      options: [
        ['workspace.preferences.timeframe.exact', 'workspace.preferences.timeframe.exact.summary'],
        ['workspace.preferences.timeframe.sameUnit', 'workspace.preferences.timeframe.sameUnit.summary'],
        ['workspace.preferences.any', 'workspace.preferences.timeframe.any.summary'],
      ],
    },
    {
      descriptionKey: 'workspace.preferences.symbol.description',
      labelKey: 'workspace.preferences.symbol',
      options: [
        ['workspace.preferences.symbol.same', 'workspace.preferences.symbol.same.summary'],
        ['workspace.preferences.any', 'workspace.preferences.symbol.any.summary'],
      ],
    },
    {
      descriptionKey: 'workspace.preferences.assetClass.description',
      labelKey: 'workspace.preferences.assetClass',
      options: [
        ['workspace.preferences.assetClass.same', 'workspace.preferences.assetClass.same.summary'],
        ['workspace.preferences.any', 'workspace.preferences.assetClass.any.summary'],
      ],
    },
    {
      descriptionKey: 'workspace.preferences.productForm.description',
      labelKey: 'workspace.preferences.productForm',
      options: [
        ['workspace.preferences.productForm.same', 'workspace.preferences.productForm.same.summary'],
        ['workspace.preferences.any', 'workspace.preferences.productForm.any.summary'],
      ],
    },
    {
      descriptionKey: 'workspace.preferences.instrumentType.description',
      labelKey: 'workspace.preferences.instrumentType',
      options: [
        ['workspace.preferences.instrumentType.same', 'workspace.preferences.instrumentType.same.summary'],
        ['workspace.preferences.any', 'workspace.preferences.instrumentType.any.summary'],
      ],
    },
  ] as const

  return (
    <>
      <article className={styles.welcomeCard}>
        <header className={styles.welcomeHeader}>
          <div>
            <h3>{t('workspace.readyTitle')}</h3>
            <p>{t('workspace.readyDescription')}</p>
          </div>
          {isBetaMode ? <span className={styles.betaBadge}>{t('app.beta')}</span> : null}
        </header>

        <p className={styles.searchRateLimitNotice}>{t('workspace.searchRateLimitNotice')}</p>

        <div className={styles.welcomeNotices}>
          {isBetaMode ? (
            <section className={`${styles.welcomeNotice} ${styles.betaNotice}`}>
              <strong>{t('workspace.betaTitle')}</strong>
              <p>{t('workspace.betaDescription')}</p>
            </section>
          ) : null}
          <section className={styles.welcomeNotice}>
            <strong>{t('workspace.cleanChartTitle')}</strong>
            <p>{t('workspace.cleanChartDescription')}</p>
          </section>
        </div>

        <Guide className={styles.preferenceGuide}>
          <GuideHeading>{t('workspace.preferenceGuideTitle')}</GuideHeading>
          <dl>
            {preferenceItems.map((item) => (
              <div key={item.labelKey}>
                <dt>{t(item.labelKey)}</dt>
                <dd>
                  <p>{t(item.descriptionKey)}</p>
                  {item.options.length > 0 ? (
                    <ul>
                      {item.options.map(([optionLabelKey, optionSummaryKey]) => (
                        <li key={optionSummaryKey}>
                          <strong>{t(optionLabelKey)}</strong>
                          <span>{t(optionSummaryKey)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        </Guide>
      </article>

      <aside className={styles.coverageCard}>
        <div className={styles.coverageHeader}>
          <h3>{t('workspace.coverageTitle')}</h3>
          {isBetaMode ? <span className={styles.coverageBetaBadge}>{t('app.beta')}</span> : null}
        </div>
        <ul>
          <li>{t('workspace.coverageMarkets')}</li>
          <li>{t('workspace.coverageTimeframes')}</li>
          <li>{t('workspace.coverageFuture')}</li>
          <li>{t('workspace.coverageStockInput')}</li>
        </ul>
      </aside>
    </>
  )
}

function formatTimestamp(timestamp: number) {
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
  }).format(new Date(timestamp * 1000))
}
