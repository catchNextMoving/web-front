import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getCommunityCategoryLabel,
  getCommunityPostSummaryContent,
} from '../features/community/communityPresentation'
import type { Locale } from '../i18n/messages'
import {
  COMMUNITY_PAGE_GROUP_SIZE,
  getMyCommunityComments,
  getMyCommunityPosts,
  type CommunityComment,
  type CommunityCommentListResponse,
  type CommunityPostListResponse,
  type CommunityPostSummary,
} from '../lib/api/community'
import type { Translator } from '../types'
import styles from './AccountCommunityActivity.module.css'

const activityTabs = [
  {
    activity: 'authored',
    emptyKey: 'account.communityMyPostsEmpty',
    id: 'my-posts',
    kind: 'posts',
    labelKey: 'account.communityMyPosts',
  },
  {
    activity: 'authored',
    emptyKey: 'account.communityMyCommentsEmpty',
    id: 'my-comments',
    kind: 'comments',
    labelKey: 'account.communityMyComments',
  },
  {
    activity: 'liked',
    emptyKey: 'account.communityLikedPostsEmpty',
    id: 'liked-posts',
    kind: 'posts',
    labelKey: 'account.communityLikedPosts',
  },
  {
    activity: 'liked',
    emptyKey: 'account.communityLikedCommentsEmpty',
    id: 'liked-comments',
    kind: 'comments',
    labelKey: 'account.communityLikedComments',
  },
  {
    activity: 'bookmarked',
    emptyKey: 'account.communitySavedPostsEmpty',
    id: 'saved-posts',
    kind: 'posts',
    labelKey: 'account.communitySavedPosts',
  },
] as const

type ActivityTab = (typeof activityTabs)[number]
type ActivityTabId = ActivityTab['id']
type ActivityResult =
  | { kind: 'comments'; value: CommunityCommentListResponse }
  | { kind: 'posts'; value: CommunityPostListResponse }
type LoadStatus = 'loading' | 'error' | 'success'

export function AccountCommunityActivity({
  locale,
  t,
}: {
  locale: Locale
  t: Translator
}) {
  const [selectedTabId, setSelectedTabId] = useState<ActivityTabId>('my-posts')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [result, setResult] = useState<ActivityResult | null>(null)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const selectedTab = activityTabs.find((tab) => tab.id === selectedTabId) ?? activityTabs[0]
  const localeCode = locale === 'ko' ? 'ko-KR' : 'en-US'
  const dateFormatter = useMemo(
    () => new Intl.DateTimeFormat(localeCode, { dateStyle: 'medium', timeStyle: 'short' }),
    [localeCode],
  )

  useEffect(() => {
    let isCurrent = true

    loadActivity(selectedTab, page)
      .then((nextResult) => {
        if (!isCurrent) return
        setResult(nextResult)
        setStatus('success')
      })
      .catch(() => {
        if (isCurrent) setStatus('error')
      })

    return () => {
      isCurrent = false
    }
  }, [page, reloadKey, selectedTab])

  const totalItems = result?.value.totalItems ?? 0
  const totalPages = result?.value.totalPages ?? 0

  function selectTab(tabId: ActivityTabId) {
    if (tabId === selectedTabId) return
    setStatus('loading')
    setResult(null)
    setSelectedTabId(tabId)
    setPage(1)
  }

  function changePage(nextPage: number) {
    if (nextPage === page) return
    setStatus('loading')
    setResult(null)
    setPage(nextPage)
  }

  function retry() {
    setStatus('loading')
    setResult(null)
    setReloadKey((value) => value + 1)
  }

  return (
    <article className={styles.panel}>
      <p className="eyebrow">{t('account.communityEyebrow')}</p>
      <h2>{t('account.communityTitle')}</h2>
      <p className={styles.communityDescription}>{t('account.communityDescription')}</p>

      <div aria-label={t('account.communityTitle')} className={styles.communityTabs} role="tablist">
        {activityTabs.map((tab) => (
          <button
            aria-controls={`account-community-panel-${tab.id}`}
            aria-selected={selectedTabId === tab.id}
            className={styles.communityTab}
            id={`account-community-tab-${tab.id}`}
            key={tab.id}
            onClick={() => selectTab(tab.id)}
            role="tab"
            type="button"
          >
            {t(tab.labelKey)}
          </button>
        ))}
      </div>

      <div
        aria-labelledby={`account-community-tab-${selectedTab.id}`}
        id={`account-community-panel-${selectedTab.id}`}
        role="tabpanel"
      >
        {status === 'loading' ? (
          <ActivityState message={t('account.communityLoading')} />
        ) : null}
        {status === 'error' ? (
          <ActivityState
            actionLabel={t('account.communityRetry')}
            message={t('account.communityErrorDescription')}
            onAction={retry}
            title={t('account.communityErrorTitle')}
          />
        ) : null}
        {status === 'success' && result?.value.items.length === 0 ? (
          <ActivityState title={t(selectedTab.emptyKey)} />
        ) : null}
        {status === 'success' && result && result.value.items.length > 0 ? (
          <>
            <div className={styles.communityActivitySummary}>
              <span>{t('account.communityTotal')}</span>
              <strong>{totalItems.toLocaleString(localeCode)}</strong>
            </div>
            {result.kind === 'posts' ? (
              <PostActivityList
                dateFormatter={dateFormatter}
                locale={locale}
                localeCode={localeCode}
                posts={result.value.items}
                t={t}
              />
            ) : (
              <CommentActivityList
                comments={result.value.items}
                dateFormatter={dateFormatter}
                localeCode={localeCode}
                t={t}
              />
            )}
            <ActivityPagination
              currentPage={page}
              localeCode={localeCode}
              onPageChange={changePage}
              t={t}
              totalPages={totalPages}
            />
          </>
        ) : null}
      </div>
    </article>
  )
}

async function loadActivity(tab: ActivityTab, page: number): Promise<ActivityResult> {
  if (tab.kind === 'comments') {
    return {
      kind: 'comments',
      value: await getMyCommunityComments({ activity: tab.activity, page }),
    }
  }

  return {
    kind: 'posts',
    value: await getMyCommunityPosts({ activity: tab.activity, page }),
  }
}

function PostActivityList({
  dateFormatter,
  locale,
  localeCode,
  posts,
  t,
}: {
  dateFormatter: Intl.DateTimeFormat
  locale: Locale
  localeCode: string
  posts: CommunityPostSummary[]
  t: Translator
}) {
  return (
    <ul className={styles.communityActivityList}>
      {posts.map((post) => {
        const content = getCommunityPostSummaryContent(post, locale)
        return (
          <li className={styles.communityActivityItem} key={post.id}>
            <span className={styles.communityActivityKind}>
              {getCommunityCategoryLabel(post.category, t)}
            </span>
            <div className={styles.communityActivityPrimary}>
              {post.isDeleted ? (
                <strong>{t('account.communityDeletedPost')}</strong>
              ) : (
                <Link title={content.title} to={`/community/${post.category}/${post.id}`}>
                  {content.title}
                </Link>
              )}
            </div>
            <div className={styles.communityActivityStats}>
              <span>{t('account.communityViews')} {post.viewCount.toLocaleString(localeCode)}</span>
              <span>{t('account.communityComments')} {post.commentCount.toLocaleString(localeCode)}</span>
              <span>{t('account.communityLikes')} {post.likeCount.toLocaleString(localeCode)}</span>
            </div>
            <time className={styles.communityActivityDate} dateTime={post.createdAt}>
              {formatDate(post.createdAt, dateFormatter)}
            </time>
          </li>
        )
      })}
    </ul>
  )
}

function CommentActivityList({
  comments,
  dateFormatter,
  localeCode,
  t,
}: {
  comments: CommunityComment[]
  dateFormatter: Intl.DateTimeFormat
  localeCode: string
  t: Translator
}) {
  return (
    <ul className={styles.communityActivityList}>
      {comments.map((comment) => (
        <li className={styles.communityActivityItem} key={comment.id}>
          <span className={styles.communityActivityKind}>
            {comment.isPostDeleted
              ? t('account.communityOriginalPostDeleted')
              : t('account.communityComment')}
          </span>
          <div className={styles.communityActivityPrimary}>
            {comment.isPostDeleted ? (
              <strong title={comment.content ?? undefined}>
                {comment.isDeleted ? t('account.communityDeletedComment') : comment.content}
              </strong>
            ) : (
              <Link
                title={comment.content ?? undefined}
                to={`/community/${comment.postCategory}/${comment.postId}#comment-${comment.id}`}
              >
                {comment.isDeleted ? t('account.communityDeletedComment') : comment.content}
              </Link>
            )}
            {comment.editedAt && !comment.isDeleted ? (
              <small>{t('account.communityEdited')}</small>
            ) : null}
          </div>
          <div className={styles.communityActivityStats}>
            <span>{t('account.communityLikes')} {comment.likeCount.toLocaleString(localeCode)}</span>
            <span>{t('account.communityDislikes')} {comment.dislikeCount.toLocaleString(localeCode)}</span>
          </div>
          <time className={styles.communityActivityDate} dateTime={comment.createdAt}>
            {formatDate(comment.createdAt, dateFormatter)}
          </time>
        </li>
      ))}
    </ul>
  )
}

function ActivityState({
  actionLabel,
  message,
  onAction,
  title,
}: {
  actionLabel?: string
  message?: string
  onAction?: () => void
  title?: string
}) {
  return (
    <div className={styles.communityEmptyState} role={title && message ? 'alert' : 'status'}>
      {title ? <strong>{title}</strong> : null}
      {message ? <span>{message}</span> : null}
      {actionLabel && onAction ? (
        <button className={styles.communityRetryButton} onClick={onAction} type="button">
          {actionLabel}
        </button>
      ) : null}
    </div>
  )
}

function ActivityPagination({
  currentPage,
  localeCode,
  onPageChange,
  t,
  totalPages,
}: {
  currentPage: number
  localeCode: string
  onPageChange: (page: number) => void
  t: Translator
  totalPages: number
}) {
  if (totalPages < 1) return null

  const groupStart = Math.floor((currentPage - 1) / COMMUNITY_PAGE_GROUP_SIZE)
    * COMMUNITY_PAGE_GROUP_SIZE + 1
  const groupEnd = Math.min(groupStart + COMMUNITY_PAGE_GROUP_SIZE - 1, totalPages)
  const pages = Array.from(
    { length: groupEnd - groupStart + 1 },
    (_, index) => groupStart + index,
  )

  return (
    <nav aria-label={t('account.communityPagination')} className={styles.communityPagination}>
      <button
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        type="button"
      >
        {t('account.communityPrevious')}
      </button>
      <div className={styles.communityPageNumbers}>
        {pages.map((page) => (
          <button
            aria-current={page === currentPage ? 'page' : undefined}
            aria-label={`${t('account.communityPage')} ${page}`}
            disabled={page === currentPage}
            key={page}
            onClick={() => onPageChange(page)}
            type="button"
          >
            {page.toLocaleString(localeCode)}
          </button>
        ))}
      </div>
      <button
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        type="button"
      >
        {t('account.communityNext')}
      </button>
    </nav>
  )
}

function formatDate(value: string, formatter: Intl.DateTimeFormat) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : formatter.format(date)
}
