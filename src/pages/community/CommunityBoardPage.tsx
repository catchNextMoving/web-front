import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import {
  CommunityLayout,
  type CommunityChromeProps,
} from '../../features/community/CommunityLayout'
import { CommunityPagination } from '../../features/community/CommunityPagination'
import {
  getCommunityCategoryDescription,
  getCommunityCategoryLabel,
  getCommunityPostSummaryContent,
  isAdminRole,
  isCommunityCategory,
} from '../../features/community/communityPresentation'
import {
  COMMUNITY_NOTICE_PAGE_SIZE,
  COMMUNITY_PAGE_SIZE,
  getCommunityPosts,
  type CommunityPostListResponse,
} from '../../lib/api/community'
import styles from '../../features/community/Community.module.css'

type LoadStatus = 'loading' | 'error' | 'success'

export function CommunityBoardPage(props: CommunityChromeProps) {
  const { category: categoryParam } = useParams()
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [result, setResult] = useState<CommunityPostListResponse | null>(null)
  const requestedPage = parsePage(searchParams.get('page'))
  const category = isCommunityCategory(categoryParam) ? categoryParam : null
  const localeCode = props.locale === 'ko' ? 'ko-KR' : 'en-US'
  const canWrite = category !== 'notices' || isAdminRole(props.user?.role)
  const pageSize = category === 'notices' ? COMMUNITY_NOTICE_PAGE_SIZE : COMMUNITY_PAGE_SIZE

  const loadPosts = useCallback(async () => {
    if (!category) {
      return
    }

    try {
      const response = await getCommunityPosts({
        category,
        page: requestedPage,
        pageSize,
      })
      setResult(response)
      setStatus('success')
    } catch {
      setStatus('error')
    }
  }, [category, pageSize, requestedPage])

  useEffect(() => {
    if (!category) {
      return
    }

    let isCurrent = true
    getCommunityPosts({
      category,
      page: requestedPage,
      pageSize,
    })
      .then((response) => {
        if (!isCurrent) {
          return
        }
        setResult(response)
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
  }, [category, pageSize, requestedPage])

  const dateFormatter = useMemo(
    () => new Intl.DateTimeFormat(localeCode, { dateStyle: 'medium' }),
    [localeCode],
  )
  if (!category) {
    return <Navigate replace to="/community/free" />
  }

  return (
    <CommunityLayout {...props}>
      <section className={styles.boardPanel}>
        <header className={styles.boardHeader}>
          <div>
            <p className="eyebrow">{getCommunityCategoryLabel(category, props.t)}</p>
            <h2>{getCommunityCategoryLabel(category, props.t)}</h2>
            <p>{getCommunityCategoryDescription(category, props.t)}</p>
          </div>
          {canWrite ? (
            <Link className={styles.primaryButton} to={`/community/${category}/write`}>
              {props.t('community.list.write')}
            </Link>
          ) : null}
        </header>

        {status === 'loading' ? (
          <CommunityState message={props.t('community.list.loading')} />
        ) : null}
        {status === 'error' ? (
          <CommunityState
            actionLabel={props.t('community.list.retry')}
            message={props.t('community.list.errorDescription')}
            onAction={() => void loadPosts()}
            title={props.t('community.list.errorTitle')}
          />
        ) : null}
        {status === 'success' && result?.items.length === 0 ? (
          <CommunityState
            message={props.t('community.list.emptyDescription')}
            title={props.t('community.list.emptyTitle')}
          />
        ) : null}
        {status === 'success' && result && result.items.length > 0 ? (
          <>
            <div className={styles.listSummary}>
              <span>{props.t('community.list.total')}</span>
              <strong>{result.totalItems.toLocaleString(localeCode)}</strong>
            </div>
            {category !== 'notices' ? (
              <div className={styles.compactListHeader} aria-hidden="true">
                <span>{props.t('community.list.views')}</span>
                <span>{props.t('community.list.titleColumn')}</span>
                <span>{props.t('community.list.authorColumn')}</span>
                <span>{props.t('community.list.reactionColumn')}</span>
                <span>{props.t('community.list.createdAtColumn')}</span>
              </div>
            ) : null}
            <div className={styles.postList}>
              {result.items.map((post) => {
                const content = getCommunityPostSummaryContent(post, props.locale)
                const createdAt = new Date(post.createdAt)
                const compactTitle = truncateTitle(content.title, 30)
                return (
                  <article
                    className={`${styles.postRow} ${category === 'notices' ? '' : styles.compactPostRow}`}
                    key={post.id}
                  >
                    {category === 'notices' ? (
                      <>
                        <div className={styles.postMain}>
                          {post.isPinned ? (
                            <div className={styles.postBadges}>
                              <span className={styles.pinnedBadge}>{props.t('community.list.pinned')}</span>
                            </div>
                          ) : null}
                          <div className={styles.noticeTitleLine}>
                            <Link to={`/community/${category}/${post.id}`}>{content.title}</Link>
                            {post.imageAttachmentCount > 0 ? (
                              <span
                                aria-label={`${props.t('community.list.imageAttached')} ${post.imageAttachmentCount}`}
                                className={styles.imageAttachmentBadge}
                                title={props.t('community.list.imageAttached')}
                              >
                                🖼️
                              </span>
                            ) : null}
                          </div>
                          <p>{content.contentText}</p>
                          <div className={styles.postMeta}>
                            <strong>{post.author.name}</strong>
                            <time dateTime={post.createdAt}>{dateFormatter.format(createdAt)}</time>
                          </div>
                        </div>
                        <dl className={styles.postStats}>
                          <div>
                            <dt>{props.t('community.list.views')}</dt>
                            <dd>{post.viewCount.toLocaleString(localeCode)}</dd>
                          </div>
                          <div>
                            <dt>{props.t('community.list.comments')}</dt>
                            <dd>{post.commentCount.toLocaleString(localeCode)}</dd>
                          </div>
                        </dl>
                      </>
                    ) : (
                      <div className={styles.compactPostLine}>
                        <span
                          aria-label={`${props.t('community.list.views')} ${post.viewCount}`}
                          className={styles.compactViews}
                        >
                          <svg aria-hidden="true" viewBox="0 0 20 20">
                            <path d="M1.8 10s3-5 8.2-5 8.2 5 8.2 5-3 5-8.2 5-8.2-5-8.2-5Z" />
                            <circle cx="10" cy="10" r="2.4" />
                          </svg>
                          <strong>{post.viewCount.toLocaleString(localeCode)}</strong>
                        </span>
                        <div className={styles.compactTitlePrimary}>
                          <Link
                            aria-label={content.title}
                            title={compactTitle === content.title ? undefined : content.title}
                            to={`/community/${category}/${post.id}`}
                          >
                            {compactTitle}
                          </Link>
                          {post.commentCount > 0 ? (
                            <span
                              aria-label={`${props.t('community.list.comments')} ${post.commentCount}`}
                              className={styles.commentCountBadge}
                              title={props.t('community.list.comments')}
                            >
                              {post.commentCount.toLocaleString(localeCode)}
                            </span>
                          ) : null}
                          {post.imageAttachmentCount > 0 ? (
                            <span
                              aria-label={`${props.t('community.list.imageAttached')} ${post.imageAttachmentCount}`}
                              className={styles.imageAttachmentBadge}
                              title={props.t('community.list.imageAttached')}
                            >
                              🖼️
                            </span>
                          ) : null}
                        </div>
                        <div className={styles.compactAuthorCell}>
                          <span className={styles.authorAvatar} aria-hidden="true">
                            {getAuthorInitial(post.author.name)}
                          </span>
                          <strong className={styles.compactAuthor}>{post.author.name}</strong>
                        </div>
                        <dl className={styles.compactStats}>
                          <div aria-label={`${props.t('community.list.likes')} ${post.likeCount}`}>
                            <dt aria-hidden="true">👍</dt>
                            <dd>{post.likeCount.toLocaleString(localeCode)}</dd>
                          </div>
                          <div aria-label={`${props.t('community.list.dislikes')} ${post.dislikeCount}`}>
                            <dt aria-hidden="true">👎</dt>
                            <dd>{post.dislikeCount.toLocaleString(localeCode)}</dd>
                          </div>
                        </dl>
                        <time className={styles.compactDate} dateTime={post.createdAt}>
                          {formatCompactDate(createdAt, props.locale)}
                        </time>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
            <CommunityPagination
              basePath={`/community/${category}`}
              currentPage={result.page}
              t={props.t}
              totalPages={result.totalPages}
            />
          </>
        ) : null}
      </section>
    </CommunityLayout>
  )
}

function CommunityState({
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
      {actionLabel && onAction ? (
        <button onClick={onAction} type="button">{actionLabel}</button>
      ) : null}
    </div>
  )
}

function parsePage(value: string | null) {
  const page = Number(value)
  return Number.isInteger(page) && page > 0 ? page : 1
}

function formatCompactDate(date: Date, locale: 'ko' | 'en') {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  const datePart = locale === 'ko' ? `${month}.${day}` : `${month}/${day}`

  return `${datePart} ${hour}:${minute}`
}

function getAuthorInitial(authorName: string) {
  return Array.from(authorName.trim())[0]?.toUpperCase() ?? '?'
}

function truncateTitle(title: string, maximumLength: number) {
  const characters = Array.from(title)

  if (characters.length <= maximumLength) {
    return title
  }

  return `${characters.slice(0, maximumLength).join('')}...`
}
