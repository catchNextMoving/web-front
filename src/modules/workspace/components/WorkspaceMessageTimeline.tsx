import { Fragment, useCallback } from 'react'
import { useEffect, useRef, useState } from 'react'
import type { WorkspaceFlowStatus } from '../model/workspaceFlowTypes'
import { readInputPattern } from '../../search/model'
import { isInProgressChartSearchStatus } from '../model/chartSearchMessageState'
import { isBetaMode } from '../../../shared/config/productMode'
import { chatAttachmentUrl, type ChatAttachment, type ChatMessage } from '../api/chat'
import type { Translator } from '../../../shared/types'

import styles from './Workspace.module.css'
import { InputPatternCard } from './WorkspaceInputPatternCard'
import { AssistantSearchContent } from './WorkspaceSearchResults'

import { useWorkspaceTimelineScroll } from '../model/useWorkspaceTimelineScroll'
import type { WorkspaceTimelineViews } from '../model/workspaceTimelineView'
import { useCompactWorkspace } from '../model/useCompactWorkspace'
import { formatTimestamp, formatWorkspaceErrorMessage } from '../model/workspacePresentation'

export function MessageTimeline({
  isSubmitting = false,
  timelineViews,
  isSearchPending,
  messageListStatus,
  messageListErrorMessage,
  messages,
  selectedThreadId,
  t,
}: {
  isSubmitting?: boolean
  timelineViews?: WorkspaceTimelineViews
  isSearchPending: boolean
  messageListStatus: WorkspaceFlowStatus
  messageListErrorMessage: string | null
  messages: ChatMessage[]
  selectedThreadId: number | null
  t: Translator
}) {
  const isCompact = useCompactWorkspace()
  const streamRef = useRef<HTMLDivElement>(null)
  const [localViews] = useState<WorkspaceTimelineViews>(() => new Map())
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

  useWorkspaceTimelineScroll({
    isSubmitting,
    startAtTop: isCompact && messages.length === 0 && !isSearchPending,
    layoutKey: `${isCompact}:${isSearchPending}:${latestMessageKey}`,
    status: messageListStatus,
    streamRef,
    threadId: selectedThreadId,
    views: timelineViews ?? localViews,
  })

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
            <div className={styles.messageRail} key={message.id} data-timeline-item={`${message.id}:message`}>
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
              <InputPatternMessage messageId={message.id} contentJson={message.contentJson} t={t} />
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
    <article className={`${styles.message} ${styles.assistantMessage}`} data-timeline-item={`${message.id}:message`}>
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
  messageId,
  contentJson,
  t,
}: {
  messageId: number
  contentJson: Record<string, unknown>
  t: Translator
}) {
  const inputPattern = readInputPattern(contentJson)

  if (!inputPattern) {
    return null
  }

  return (
    <article className={`${styles.message} ${styles.inputPatternMessage}`} data-timeline-item={`${messageId}:input`}>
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
