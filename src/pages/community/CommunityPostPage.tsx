import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  CommunityLayout,
  type CommunityChromeProps,
} from '../../features/community/CommunityLayout'
import { CommunityCommentThread } from '../../features/community/CommunityCommentThread'
import { CommunityReactionButtons } from '../../features/community/CommunityReactionButtons'
import { CommunityRichTextRenderer } from '../../features/community/CommunityRichTextRenderer'
import {
  getCommunityCategoryLabel,
  getCommunityPostContent,
  isCommunityCategory,
} from '../../features/community/communityPresentation'
import {
  createCommunityComment,
  deleteCommunityComment,
  deleteCommunityPost,
  getCommunityComments,
  getCommunityPost,
  isCommunityPostAuthor,
  reactToCommunityComment,
  reactToCommunityPost,
  updateCommunityComment,
  type CommunityComment,
  type CommunityPost,
  type CommunityReaction,
} from '../../lib/api/community'
import styles from '../../features/community/Community.module.css'

type CommunityPostPageProps = CommunityChromeProps & {
  showToast: (message: string, tone?: 'error' | 'info' | 'success') => void
}

type LoadStatus = 'loading' | 'error' | 'notFound' | 'success'
type CommunityPostDetailResult = [CommunityPost | null, CommunityComment[]]

const pendingDetailRequests = new Map<string, Promise<CommunityPostDetailResult>>()

function getCommunityPostDetail(postId: string) {
  const pendingRequest = pendingDetailRequests.get(postId)
  if (pendingRequest) {
    return pendingRequest
  }

  const request = Promise.all([
    getCommunityPost(postId),
    getCommunityComments(postId),
  ])
  pendingDetailRequests.set(postId, request)
  const clearPendingRequest = () => {
    if (pendingDetailRequests.get(postId) === request) {
      pendingDetailRequests.delete(postId)
    }
  }
  void request.then(clearPendingRequest, clearPendingRequest)
  return request
}

export function CommunityPostPage(props: CommunityPostPageProps) {
  const location = useLocation()
  const { category: categoryParam, postId } = useParams()
  const category = isCommunityCategory(categoryParam) ? categoryParam : null
  const navigate = useNavigate()
  const [post, setPost] = useState<CommunityPost | null>(null)
  const [comments, setComments] = useState<CommunityComment[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const deleteCancelButtonRef = useRef<HTMLButtonElement>(null)
  const localeCode = props.locale === 'ko' ? 'ko-KR' : 'en-US'

  const loadPost = useCallback(async () => {
    if (!postId || !category) {
      return
    }

    try {
      const [nextPost, nextComments] = await getCommunityPostDetail(postId)

      if (!nextPost || nextPost.category !== category) {
        setStatus('notFound')
        return
      }

      setPost(nextPost)
      setComments(nextComments)
      setStatus('success')
    } catch {
      setStatus('error')
    }
  }, [category, postId])

  useEffect(() => {
    if (!postId || !category) {
      return
    }

    let isCurrent = true
    getCommunityPostDetail(postId)
      .then(([nextPost, nextComments]) => {
        if (!isCurrent) {
          return
        }
        if (!nextPost || nextPost.category !== category) {
          setStatus('notFound')
          return
        }
        setPost(nextPost)
        setComments(nextComments)
        setStatus('success')
      })
      .catch(() => {
        if (isCurrent) {
          setStatus('error')
        }
      })

    return () => {
      isCurrent = false
    }
  }, [category, postId])

  useEffect(() => {
    if (!isDeleteDialogOpen) {
      return
    }

    deleteCancelButtonRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) {
        setIsDeleteDialogOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isDeleteDialogOpen, isDeleting])

  useEffect(() => {
    if (status !== 'success' || !location.hash.startsWith('#comment-')) return
    const target = document.getElementById(location.hash.slice(1))
    if (!target) return

    target.scrollIntoView({ behavior: 'smooth', block: 'center' })
    target.focus({ preventScroll: true })
  }, [location.hash, postId, status])

  const dateFormatter = useMemo(
    () => new Intl.DateTimeFormat(localeCode, { dateStyle: 'long', timeStyle: 'short' }),
    [localeCode],
  )

  if (!category || !postId) {
    return <Navigate replace to="/community/free" />
  }

  const activePostId = postId

  async function handlePostReaction(reaction: CommunityReaction) {
    if (!props.user) {
      props.showToast(props.t('community.post.reactionLoginRequired'), 'info')
      return
    }

    try {
      const updatedPost = await reactToCommunityPost(activePostId, reaction)
      setPost(updatedPost)
    } catch {
      props.showToast(props.t('community.list.errorDescription'), 'error')
    }
  }

  async function handleCommentCreate(content: string, parentCommentId: string | null) {
    if (!props.user) {
      props.showToast(props.t('community.comments.loginRequired'), 'info')
      return false
    }

    try {
      const createdComment = await createCommunityComment(activePostId, {
        parentCommentId,
        content,
      })
      setComments((currentComments) => [...currentComments, createdComment])
      setPost((currentPost) => currentPost
        ? { ...currentPost, commentCount: currentPost.commentCount + 1 }
        : currentPost)
      return true
    } catch {
      props.showToast(props.t('community.comments.submitError'), 'error')
      return false
    }
  }

  async function handleCommentReaction(commentId: string, reaction: CommunityReaction) {
    if (!props.user) {
      props.showToast(props.t('community.comments.loginRequired'), 'info')
      return
    }

    try {
      const updatedComment = await reactToCommunityComment(commentId, reaction)
      setComments((currentComments) => currentComments.map((comment) => (
        comment.id === updatedComment.id ? updatedComment : comment
      )))
    } catch {
      props.showToast(props.t('community.list.errorDescription'), 'error')
    }
  }

  async function handleCommentUpdate(commentId: string, content: string) {
    try {
      const updatedComment = await updateCommunityComment(commentId, content)
      setComments((currentComments) => currentComments.map((comment) => (
        comment.id === updatedComment.id ? updatedComment : comment
      )))
      props.showToast(props.t('community.comments.updateSuccess'), 'success')
      return true
    } catch {
      props.showToast(props.t('community.comments.updateError'), 'error')
      return false
    }
  }

  async function handleCommentDelete(commentId: string) {
    try {
      await deleteCommunityComment(commentId)
      setComments((currentComments) => currentComments.map((comment) => (
        comment.id === commentId
          ? { ...comment, content: null, isAuthor: false, isDeleted: true, myReaction: null }
          : comment
      )))
      setPost((currentPost) => currentPost
        ? { ...currentPost, commentCount: Math.max(0, currentPost.commentCount - 1) }
        : currentPost)
      props.showToast(props.t('community.comments.deleteSuccess'), 'success')
      return true
    } catch {
      props.showToast(props.t('community.comments.deleteError'), 'error')
      return false
    }
  }

  async function handlePostDelete() {
    if (!post || !isCommunityPostAuthor(post, props.user?.accountId) || !category || isDeleting) {
      return
    }

    setIsDeleting(true)
    try {
      await deleteCommunityPost(post.id)
      props.showToast(props.t('community.post.deleteSuccess'), 'success')
      navigate(`/community/${category}`, { replace: true })
    } catch {
      props.showToast(props.t('community.post.deleteError'), 'error')
      setIsDeleting(false)
    }
  }

  const content = post ? getCommunityPostContent(post, props.locale) : null
  const canManagePost = post ? isCommunityPostAuthor(post, props.user?.accountId) : false

  return (
    <CommunityLayout {...props}>
      <section className={styles.detailLayout}>
        <Link className={styles.backLink} to={`/community/${category}`}>
          ← {props.t('community.post.backToList')}
        </Link>

        {status === 'loading' ? (
          <DetailState message={props.t('community.post.loading')} />
        ) : null}
        {status === 'error' ? (
          <DetailState
            actionLabel={props.t('community.list.retry')}
            message={props.t('community.list.errorDescription')}
            onAction={() => void loadPost()}
            title={props.t('community.list.errorTitle')}
          />
        ) : null}
        {status === 'notFound' ? (
          <DetailState
            message={props.t('community.post.notFoundDescription')}
            title={props.t('community.post.notFoundTitle')}
          />
        ) : null}
        {status === 'success' && post && content ? (
          <>
            <article className={styles.postDetail}>
              <header>
                <div className={styles.postHeadingBar}>
                  <div className={styles.postBadges}>
                    <span className={styles.categoryBadge}>
                      {getCommunityCategoryLabel(category, props.t)}
                    </span>
                    {post.isPinned ? (
                      <span className={styles.pinnedBadge}>{props.t('community.list.pinned')}</span>
                    ) : null}
                  </div>
                  {canManagePost ? (
                    <div className={styles.postOwnerActions}>
                      <Link
                        className={styles.secondaryButton}
                        to={`/community/${category}/${post.id}/edit`}
                      >
                        {props.t('community.post.edit')}
                      </Link>
                      <button
                        className={styles.dangerButton}
                        onClick={() => setIsDeleteDialogOpen(true)}
                        type="button"
                      >
                        {props.t('community.post.delete')}
                      </button>
                    </div>
                  ) : null}
                </div>
                <h1>{content.title}</h1>
                <div className={styles.detailMeta}>
                  <strong>{post.author.name}</strong>
                  <time dateTime={post.createdAt}>{dateFormatter.format(new Date(post.createdAt))}</time>
                  <span>{props.t('community.list.views')} {post.viewCount.toLocaleString(localeCode)}</span>
                </div>
              </header>

              {content.isFallback ? (
                <p className={styles.translationNotice}>
                  {props.t('community.post.translationFallback')} · {props.t('community.post.originalLanguage')} {content.locale}
                </p>
              ) : null}
              <div className={styles.postBody}>
                {content.contentDocument ? (
                  <CommunityRichTextRenderer
                    attachments={post.imageAttachments}
                    document={content.contentDocument}
                  />
                ) : null}
              </div>

              {category !== 'notices' ? (
                <footer className={styles.postReactionFooter}>
                  <CommunityReactionButtons
                    dislikeCount={post.dislikeCount}
                    likeCount={post.likeCount}
                    myReaction={post.myReaction}
                    onReact={(reaction) => void handlePostReaction(reaction)}
                    t={props.t}
                  />
                </footer>
              ) : null}
            </article>

            <CommunityCommentThread
              accountId={props.user?.accountId}
              comments={comments}
              isAuthenticated={Boolean(props.user)}
              locale={localeCode}
              onAuthRequired={() => props.showToast(props.t('community.comments.loginRequired'), 'info')}
              onCreate={handleCommentCreate}
              onDelete={handleCommentDelete}
              onReact={handleCommentReaction}
              onUpdate={handleCommentUpdate}
              t={props.t}
            />
            {isDeleteDialogOpen ? (
              <div className={styles.dialogBackdrop}>
                <section
                  aria-describedby="community-delete-description"
                  aria-labelledby="community-delete-title"
                  aria-modal="true"
                  className={styles.confirmDialog}
                  role="dialog"
                >
                  <h2 id="community-delete-title">{props.t('community.post.deleteTitle')}</h2>
                  <p id="community-delete-description">{props.t('community.post.deleteDescription')}</p>
                  <div className={styles.confirmDialogActions}>
                    <button
                      className={styles.secondaryButton}
                      disabled={isDeleting}
                      onClick={() => setIsDeleteDialogOpen(false)}
                      ref={deleteCancelButtonRef}
                      type="button"
                    >
                      {props.t('community.write.cancel')}
                    </button>
                    <button
                      className={styles.dangerButton}
                      disabled={isDeleting}
                      onClick={() => void handlePostDelete()}
                      type="button"
                    >
                      {props.t(isDeleting ? 'community.post.deleting' : 'community.post.deleteConfirm')}
                    </button>
                  </div>
                </section>
              </div>
            ) : null}
          </>
        ) : null}
      </section>
    </CommunityLayout>
  )
}

function DetailState({
  actionLabel,
  message,
  onAction,
  title,
}: {
  actionLabel?: string
  message: string
  onAction?: () => void
  title?: string
}) {
  return (
    <div className={styles.stateCard} role={title ? 'alert' : 'status'}>
      {title ? <strong>{title}</strong> : null}
      <p>{message}</p>
      {actionLabel && onAction ? <button onClick={onAction} type="button">{actionLabel}</button> : null}
    </div>
  )
}
