import { useEffect, useMemo, useRef, useState } from 'react'
import {
  isCommunityCommentAuthor,
  type CommunityComment,
  type CommunityReaction,
} from '../api/community'
import type { Translator } from '../../../shared/types'
import { CommunityReactionButtons } from './CommunityReactionButtons'
import styles from './Community.module.css'

type ReplyTarget = {
  authorName: string
  commentId: string
  rootCommentId: string
}

type CommunityCommentThreadProps = {
  accountId?: string
  comments: CommunityComment[]
  isAuthenticated: boolean
  locale: string
  onAuthRequired: () => void
  onCreate: (content: string, parentCommentId: string | null) => Promise<boolean>
  onDelete: (commentId: string) => Promise<boolean>
  onReact: (commentId: string, reaction: CommunityReaction) => Promise<void>
  onUpdate: (commentId: string, content: string) => Promise<boolean>
  t: Translator
}

export function CommunityCommentThread({
  accountId,
  comments,
  isAuthenticated,
  locale,
  onAuthRequired,
  onCreate,
  onDelete,
  onReact,
  onUpdate,
  t,
}: CommunityCommentThreadProps) {
  const [draft, setDraft] = useState('')
  const [replyDraft, setReplyDraft] = useState('')
  const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null)
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<CommunityComment | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const deleteCancelButtonRef = useRef<HTMLButtonElement>(null)
  const roots = useMemo(
    () => comments.filter((comment) => comment.depth === 0),
    [comments],
  )
  const activeCommentCount = useMemo(
    () => comments.filter((comment) => !comment.isDeleted).length,
    [comments],
  )

  useEffect(() => {
    if (!deleteTarget || isDeleting) {
      return
    }

    deleteCancelButtonRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDeleteTarget(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [deleteTarget, isDeleting])

  async function submitComment(content: string, parentCommentId: string | null) {
    if (!isAuthenticated) {
      onAuthRequired()
      return
    }

    const trimmedContent = content.trim()
    if (!trimmedContent) {
      return
    }

    setIsSubmitting(true)
    const wasCreated = await onCreate(trimmedContent, parentCommentId)
    setIsSubmitting(false)

    if (!wasCreated) {
      return
    }

    if (parentCommentId) {
      setReplyDraft('')
      setReplyTarget(null)
    } else {
      setDraft('')
    }
  }

  function startReply(comment: CommunityComment) {
    if (!isAuthenticated) {
      onAuthRequired()
      return
    }

    setEditingCommentId(null)
    setReplyTarget({
      authorName: comment.author.name,
      commentId: comment.id,
      rootCommentId: comment.parentCommentId ?? comment.id,
    })
    setReplyDraft(comment.depth === 1 ? `@${comment.author.name} ` : '')
  }

  function startEdit(comment: CommunityComment) {
    if (comment.isDeleted || comment.content === null) {
      return
    }
    setReplyTarget(null)
    setEditingCommentId(comment.id)
    setEditDraft(comment.content)
  }

  async function submitEdit(comment: CommunityComment) {
    const trimmedContent = editDraft.trim()
    if (!trimmedContent || trimmedContent === comment.content || isUpdating) {
      return
    }

    setIsUpdating(true)
    const wasUpdated = await onUpdate(comment.id, trimmedContent)
    setIsUpdating(false)
    if (wasUpdated) {
      setEditingCommentId(null)
      setEditDraft('')
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || isDeleting) {
      return
    }

    setIsDeleting(true)
    const wasDeleted = await onDelete(deleteTarget.id)
    setIsDeleting(false)
    if (wasDeleted) {
      if (editingCommentId === deleteTarget.id) {
        setEditingCommentId(null)
        setEditDraft('')
      }
      setDeleteTarget(null)
    }
  }

  function handleReaction(commentId: string, reaction: CommunityReaction) {
    if (!isAuthenticated) {
      onAuthRequired()
      return
    }

    void onReact(commentId, reaction)
  }

  return (
    <section className={styles.commentSection} aria-labelledby="community-comments-title">
      <div className={styles.commentHeading}>
        <h2 id="community-comments-title">{t('community.comments.title')}</h2>
        <span>{activeCommentCount}</span>
      </div>

      <CommentForm
        disabled={isSubmitting}
        onChange={setDraft}
        onSubmit={() => void submitComment(draft, null)}
        placeholder={t('community.comments.placeholder')}
        submitLabel={t(isSubmitting ? 'community.comments.submitting' : 'community.comments.submit')}
        value={draft}
      />

      {roots.length === 0 ? (
        <p className={styles.emptyComments}>{t('community.comments.empty')}</p>
      ) : (
        <div className={styles.commentList}>
          {roots.map((root) => {
            const replies = comments.filter((comment) => comment.parentCommentId === root.id)
            return (
              <article className={styles.commentGroup} key={root.id}>
                <CommentCard
                  accountId={accountId}
                  comment={root}
                  editDraft={editDraft}
                  isEditing={editingCommentId === root.id}
                  isUpdating={isUpdating}
                  locale={locale}
                  onBeginEdit={startEdit}
                  onCancelEdit={() => setEditingCommentId(null)}
                  onEditDraftChange={setEditDraft}
                  onReact={handleReaction}
                  onReply={startReply}
                  onRequestDelete={setDeleteTarget}
                  onSubmitEdit={submitEdit}
                  t={t}
                />
                {replies.map((reply) => (
                  <div className={styles.reply} key={reply.id}>
                    <span className={styles.replyGuide} aria-hidden="true">↳</span>
                    <CommentCard
                      accountId={accountId}
                      comment={reply}
                      editDraft={editDraft}
                      isEditing={editingCommentId === reply.id}
                      isUpdating={isUpdating}
                      locale={locale}
                      onBeginEdit={startEdit}
                      onCancelEdit={() => setEditingCommentId(null)}
                      onEditDraftChange={setEditDraft}
                      onReact={handleReaction}
                      onReply={startReply}
                      onRequestDelete={setDeleteTarget}
                      onSubmitEdit={submitEdit}
                      t={t}
                    />
                  </div>
                ))}
                {replyTarget?.rootCommentId === root.id ? (
                  <div className={styles.replyForm}>
                    <div className={styles.replyingTo}>
                      <span>{t('community.comments.replyingTo')} @{replyTarget.authorName}</span>
                      <button onClick={() => setReplyTarget(null)} type="button">
                        {t('community.comments.cancelReply')}
                      </button>
                    </div>
                    <CommentForm
                      disabled={isSubmitting}
                      onChange={setReplyDraft}
                      onSubmit={() => void submitComment(replyDraft, replyTarget.commentId)}
                      placeholder={t('community.comments.replyPlaceholder')}
                      submitLabel={t(isSubmitting ? 'community.comments.submitting' : 'community.comments.submit')}
                      value={replyDraft}
                    />
                  </div>
                ) : null}
              </article>
            )
          })}
        </div>
      )}

      {deleteTarget ? (
        <div className={styles.dialogBackdrop}>
          <div
            aria-describedby="community-comment-delete-description"
            aria-labelledby="community-comment-delete-title"
            aria-modal="true"
            className={styles.confirmDialog}
            role="dialog"
          >
            <h2 id="community-comment-delete-title">{t('community.comments.deleteTitle')}</h2>
            <p id="community-comment-delete-description">{t('community.comments.deleteDescription')}</p>
            <div className={styles.dialogActions}>
              <button
                className={styles.secondaryButton}
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                ref={deleteCancelButtonRef}
                type="button"
              >
                {t('community.comments.cancelEdit')}
              </button>
              <button
                className={styles.dangerButton}
                disabled={isDeleting}
                onClick={() => void confirmDelete()}
                type="button"
              >
                {t(isDeleting ? 'community.comments.deleting' : 'community.comments.deleteConfirm')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

function CommentCard({
  accountId,
  comment,
  editDraft,
  isEditing,
  isUpdating,
  locale,
  onBeginEdit,
  onCancelEdit,
  onEditDraftChange,
  onReact,
  onReply,
  onRequestDelete,
  onSubmitEdit,
  t,
}: {
  accountId?: string
  comment: CommunityComment
  editDraft: string
  isEditing: boolean
  isUpdating: boolean
  locale: string
  onBeginEdit: (comment: CommunityComment) => void
  onCancelEdit: () => void
  onEditDraftChange: (value: string) => void
  onReact: (commentId: string, reaction: CommunityReaction) => void
  onReply: (comment: CommunityComment) => void
  onRequestDelete: (comment: CommunityComment) => void
  onSubmitEdit: (comment: CommunityComment) => Promise<void>
  t: Translator
}) {
  const isOwner = isCommunityCommentAuthor(comment, accountId)
  const formattedDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' })
    .format(new Date(comment.createdAt))

  return (
    <div className={styles.commentCard} id={`comment-${comment.id}`} tabIndex={-1}>
      <header>
        <strong>{comment.author.name}</strong>
        {comment.author.role === 'admin' ? (
          <span className={styles.operatorBadge}>{t('community.category.notices')}</span>
        ) : null}
        <time dateTime={comment.createdAt}>{formattedDate}</time>
        {comment.editedAt && !comment.isDeleted ? (
          <span className={styles.editedLabel}>{t('community.comments.edited')}</span>
        ) : null}
        {isOwner && !comment.isDeleted && !isEditing ? (
          <div className={styles.commentOwnerActions}>
            <button onClick={() => onBeginEdit(comment)} type="button">
              {t('community.comments.edit')}
            </button>
            <button onClick={() => onRequestDelete(comment)} type="button">
              {t('community.comments.delete')}
            </button>
          </div>
        ) : null}
      </header>

      {isEditing ? (
        <div className={styles.commentEditForm}>
          <textarea
            aria-label={t('community.comments.editPlaceholder')}
            disabled={isUpdating}
            maxLength={2000}
            onChange={(event) => onEditDraftChange(event.target.value)}
            rows={3}
            value={editDraft}
          />
          <div>
            <button disabled={isUpdating} onClick={onCancelEdit} type="button">
              {t('community.comments.cancelEdit')}
            </button>
            <button
              disabled={isUpdating || !editDraft.trim() || editDraft.trim() === comment.content}
              onClick={() => void onSubmitEdit(comment)}
              type="button"
            >
              {t(isUpdating ? 'community.comments.saving' : 'community.comments.save')}
            </button>
          </div>
        </div>
      ) : (
        <p className={comment.isDeleted ? styles.deletedComment : undefined}>
          {comment.isDeleted || comment.content === null ? t('community.comments.deleted') : comment.content}
        </p>
      )}

      {!comment.isDeleted && !isEditing ? (
        <footer>
          <CommunityReactionButtons
            dislikeCount={comment.dislikeCount}
            likeCount={comment.likeCount}
            myReaction={comment.myReaction}
            onReact={(reaction) => onReact(comment.id, reaction)}
            size="compact"
            t={t}
          />
          <button className={styles.replyButton} onClick={() => onReply(comment)} type="button">
            {t('community.comments.reply')}
          </button>
        </footer>
      ) : null}
    </div>
  )
}

function CommentForm({
  disabled,
  onChange,
  onSubmit,
  placeholder,
  submitLabel,
  value,
}: {
  disabled: boolean
  onChange: (value: string) => void
  onSubmit: () => void
  placeholder: string
  submitLabel: string
  value: string
}) {
  return (
    <div className={styles.commentForm}>
      <textarea
        disabled={disabled}
        maxLength={2000}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={3}
        value={value}
      />
      <button disabled={disabled || !value.trim()} onClick={onSubmit} type="button">
        {submitLabel}
      </button>
    </div>
  )
}
