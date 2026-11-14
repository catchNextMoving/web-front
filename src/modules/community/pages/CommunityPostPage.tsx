import { useCommunityPostDetail } from '../model/useCommunityPostDetail'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  CommunityLayout,
  type CommunityChromeProps,
} from '../components/CommunityLayout'
import { CommunityCommentThread } from '../components/CommunityCommentThread'
import { CommunityReactionButtons } from '../components/CommunityReactionButtons'
import { CommunityRichTextRenderer } from '../components/CommunityRichTextRenderer'
import {
  getCommunityCategoryLabel,
  getCommunityPostContent,
  isCommunityCategory,
} from '../model/communityPresentation'
import { isCommunityPostAuthor } from '../api/community'
import styles from '../components/Community.module.css'

type CommunityPostPageProps = CommunityChromeProps & {
  showToast: (message: string, tone?: 'error' | 'info' | 'success') => void
}

export function CommunityPostPage(props: CommunityPostPageProps) {
  const { category, postId } = useParams()
  return <CommunityPostContent key={`${category}:${postId}`} {...props} />
}

function CommunityPostContent(props: CommunityPostPageProps) {
  const location = useLocation()
  const { category: categoryParam, postId } = useParams()
  const category = isCommunityCategory(categoryParam) ? categoryParam : null
  const navigate = useNavigate()
  const {
    post, comments, status, isDeleting, loadPost,
    handlePostReaction, handleCommentCreate, handleCommentReaction,
    handleCommentUpdate, handleCommentDelete, handlePostDelete,
  } = useCommunityPostDetail({
    postId, category, user: props.user, t: props.t, showToast: props.showToast,
    onDeleted: (deletedCategory) => navigate(`/community/${deletedCategory}`, { replace: true }),
  })
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const deleteCancelButtonRef = useRef<HTMLButtonElement>(null)
  const localeCode = props.locale === 'ko' ? 'ko-KR' : 'en-US'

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
