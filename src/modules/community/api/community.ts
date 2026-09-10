import { notifySessionExpired } from '../../../shared/api/session'
import { sessionFetch } from '../../../shared/api/client.ts'
import type { CommunityRichTextDocument } from '../model/communityRichText'

export const COMMUNITY_PAGE_SIZE = 15
export const COMMUNITY_NOTICE_PAGE_SIZE = 10
export const COMMUNITY_PAGE_GROUP_SIZE = 10
export const COMMUNITY_MY_ACTIVITY_PAGE_SIZE = 10

export type CommunityCategory = 'notices' | 'suggestions' | 'free'
export type CommunityGeneralCategory = Exclude<CommunityCategory, 'notices'>
export type CommunityReaction = 'like' | 'dislike'

export type CommunityAuthor = {
  id: string
  name: string
  role: 'admin' | 'member'
}

export type CommunityNoticeContent = {
  title: string
  contentDocument: CommunityRichTextDocument
  contentText: string
  contentSchemaVersion: 1
}

export type CommunityNoticeSummary = {
  title: string
  contentText: string
}

export type CommunityImageAttachment = {
  id: string
  fileName: string
  url: string
  contentType?: string
  size?: number
  sortOrder?: number
}

export type CommunityPost = {
  id: string
  category: CommunityCategory
  author: CommunityAuthor
  title: string | null
  contentDocument: CommunityRichTextDocument | null
  contentText: string | null
  contentSchemaVersion: 1 | null
  noticeContents: Partial<Record<'ko' | 'en', CommunityNoticeContent>>
  createdAt: string
  updatedAt: string
  viewCount: number
  commentCount: number
  likeCount: number
  dislikeCount: number
  myReaction: CommunityReaction | null
  isBookmarked: boolean
  isAuthor: boolean
  isPinned: boolean
  imageAttachments: CommunityImageAttachment[]
}

export type CommunityPostSummary = {
  id: string
  category: CommunityCategory
  author: CommunityAuthor
  title: string | null
  contentText: string | null
  noticeContents: Partial<Record<'ko' | 'en', CommunityNoticeSummary>>
  createdAt: string
  updatedAt: string
  viewCount: number
  commentCount: number
  imageAttachmentCount: number
  likeCount: number
  dislikeCount: number
  myReaction: CommunityReaction | null
  isBookmarked: boolean
  isAuthor: boolean
  isPinned: boolean
  isDeleted: boolean
}

export type CommunityComment = {
  id: string
  postId: string
  postCategory: CommunityCategory
  parentCommentId: string | null
  depth: 0 | 1
  author: CommunityAuthor
  content: string | null
  createdAt: string
  editedAt: string | null
  likeCount: number
  dislikeCount: number
  myReaction: CommunityReaction | null
  isAuthor: boolean
  isDeleted: boolean
  isPostDeleted: boolean
}

export type CommunityPostListResponse = {
  items: CommunityPostSummary[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export type CommunityCommentListResponse = {
  items: CommunityComment[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export type CommunityMyPostActivity = 'authored' | 'liked' | 'bookmarked'
export type CommunityMyCommentActivity = 'authored' | 'liked'

type CommunityGeneralPostContentRequest = {
  title: string
  contentDocument: CommunityRichTextDocument
  contentSchemaVersion: 1
}

type CommunityNoticePostContentRequest = {
  noticeContents: Record<'ko' | 'en', {
    title: string
    contentDocument: CommunityRichTextDocument
    contentSchemaVersion: 1
  }>
}

export type CreateCommunityPostRequest = (
  | ({ category: CommunityGeneralCategory } & CommunityGeneralPostContentRequest)
  | ({ category: 'notices' } & CommunityNoticePostContentRequest)
) & {
  attachmentIds: string[]
}

export type UpdateCommunityPostRequest = (
  | CommunityGeneralPostContentRequest
  | CommunityNoticePostContentRequest
) & {
  attachmentIds: string[]
}

export type CreateCommunityCommentRequest = {
  content: string
  parentCommentId: string | null
}

export type CommunityFieldError = {
  field: string
  reason: string
}

type CommunityErrorResponse = {
  code?: string
  message?: string
  fieldErrors?: CommunityFieldError[]
  traceId?: string
}

export class CommunityApiError extends Error {
  code?: string
  fieldErrors: CommunityFieldError[]
  status: number
  traceId?: string

  constructor({
    code,
    fieldErrors = [],
    message,
    status,
    traceId,
  }: {
    code?: string
    fieldErrors?: CommunityFieldError[]
    message: string
    status: number
    traceId?: string
  }) {
    super(message)
    this.name = 'CommunityApiError'
    this.code = code
    this.fieldErrors = fieldErrors
    this.status = status
    this.traceId = traceId
  }
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''
const communityApiPath = '/api/v1/community'

export async function getCommunityPosts({
  category,
  page,
  pageSize = COMMUNITY_PAGE_SIZE,
}: {
  category: CommunityCategory
  page: number
  pageSize?: number
}): Promise<CommunityPostListResponse> {
  const params = new URLSearchParams({
    category,
    page: String(page),
    size: String(pageSize),
  })
  const response = await requestJson<CommunityPostListResponse>(`/posts?${params.toString()}`)

  return {
    ...response,
    items: response.items.map(normalizePostSummary),
  }
}

export async function getMyCommunityPosts({
  activity,
  page,
  pageSize = COMMUNITY_MY_ACTIVITY_PAGE_SIZE,
}: {
  activity: CommunityMyPostActivity
  page: number
  pageSize?: number
}): Promise<CommunityPostListResponse> {
  const paths: Record<CommunityMyPostActivity, string> = {
    authored: 'posts',
    bookmarked: 'bookmarked-posts',
    liked: 'liked-posts',
  }
  const params = new URLSearchParams({
    page: String(page),
    size: String(pageSize),
  })
  const response = await requestJson<CommunityPostListResponse>(
    `/me/${paths[activity]}?${params.toString()}`,
  )

  return {
    ...response,
    items: response.items.map(normalizePostSummary),
  }
}

export async function getMyCommunityComments({
  activity,
  page,
  pageSize = COMMUNITY_MY_ACTIVITY_PAGE_SIZE,
}: {
  activity: CommunityMyCommentActivity
  page: number
  pageSize?: number
}): Promise<CommunityCommentListResponse> {
  const paths: Record<CommunityMyCommentActivity, string> = {
    authored: 'comments',
    liked: 'liked-comments',
  }
  const params = new URLSearchParams({
    page: String(page),
    size: String(pageSize),
  })
  const response = await requestJson<CommunityCommentListResponse>(
    `/me/${paths[activity]}?${params.toString()}`,
  )

  return {
    ...response,
    items: response.items.map(normalizeComment),
  }
}

export async function getCommunityPost(postId: string): Promise<CommunityPost | null> {
  try {
    return normalizePost(await requestJson<CommunityPost>(`/posts/${encodeURIComponent(postId)}`))
  } catch (error) {
    if (error instanceof CommunityApiError && error.status === 404) {
      return null
    }

    throw error
  }
}

export async function getCommunityPostForEdit(postId: string): Promise<CommunityPost> {
  return normalizePost(await requestJson<CommunityPost>(
    `/posts/${encodeURIComponent(postId)}/edit`,
  ))
}

export function isCommunityPostAuthor(post: CommunityPost, accountId?: string): boolean {
  return post.isAuthor || Boolean(accountId && post.author.id === accountId)
}

export async function createCommunityPost(
  request: CreateCommunityPostRequest,
): Promise<CommunityPost> {
  return normalizePost(await requestJson<CommunityPost>('/posts', {
    body: JSON.stringify(request),
    headers: jsonHeaders,
    method: 'POST',
  }))
}

export async function updateCommunityPost(
  postId: string,
  request: UpdateCommunityPostRequest,
): Promise<CommunityPost> {
  return normalizePost(await requestJson<CommunityPost>(`/posts/${encodeURIComponent(postId)}`, {
    body: JSON.stringify(request),
    headers: jsonHeaders,
    method: 'PATCH',
  }))
}

export async function deleteCommunityPost(postId: string): Promise<void> {
  await requestJson<void>(`/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' })
}

export async function setCommunityPostPinned(
  postId: string,
  isPinned: boolean,
): Promise<CommunityPost> {
  return normalizePost(await requestJson<CommunityPost>(
    `/posts/${encodeURIComponent(postId)}/pin`,
    {
      body: JSON.stringify({ isPinned }),
      headers: jsonHeaders,
      method: 'PATCH',
    },
  ))
}

export async function reactToCommunityPost(
  postId: string,
  reaction: CommunityReaction,
): Promise<CommunityPost> {
  return normalizePost(await requestJson<CommunityPost>(
    `/posts/${encodeURIComponent(postId)}/reaction`,
    {
      body: JSON.stringify({ reaction }),
      headers: jsonHeaders,
      method: 'PUT',
    },
  ))
}

export async function deleteCommunityPostReaction(postId: string): Promise<void> {
  await requestJson<void>(`/posts/${encodeURIComponent(postId)}/reaction`, {
    method: 'DELETE',
  })
}

export async function getCommunityComments(postId: string): Promise<CommunityComment[]> {
  const comments = await requestJson<CommunityComment[]>(
    `/posts/${encodeURIComponent(postId)}/comments`,
  )
  return comments.map(normalizeComment)
}

export async function createCommunityComment(
  postId: string,
  request: CreateCommunityCommentRequest,
): Promise<CommunityComment> {
  return normalizeComment(await requestJson<CommunityComment>(`/posts/${encodeURIComponent(postId)}/comments`, {
    body: JSON.stringify(request),
    headers: jsonHeaders,
    method: 'POST',
  }))
}

export async function updateCommunityComment(
  commentId: string,
  content: string,
): Promise<CommunityComment> {
  return normalizeComment(await requestJson<CommunityComment>(`/comments/${encodeURIComponent(commentId)}`, {
    body: JSON.stringify({ content }),
    headers: jsonHeaders,
    method: 'PATCH',
  }))
}

export async function deleteCommunityComment(commentId: string): Promise<void> {
  await requestJson<void>(`/comments/${encodeURIComponent(commentId)}`, { method: 'DELETE' })
}

export async function reactToCommunityComment(
  commentId: string,
  reaction: CommunityReaction,
): Promise<CommunityComment> {
  return normalizeComment(await requestJson<CommunityComment>(
    `/comments/${encodeURIComponent(commentId)}/reaction`,
    {
      body: JSON.stringify({ reaction }),
      headers: jsonHeaders,
      method: 'PUT',
    },
  ))
}

export async function deleteCommunityCommentReaction(commentId: string): Promise<void> {
  await requestJson<void>(`/comments/${encodeURIComponent(commentId)}/reaction`, {
    method: 'DELETE',
  })
}

export async function uploadCommunityImage(file: File): Promise<CommunityImageAttachment> {
  const formData = new FormData()
  formData.append('file', file)

  return normalizeAttachment(await requestJson<CommunityImageAttachment>('/attachments/images', {
    body: formData,
    method: 'POST',
  }))
}

export async function deleteCommunityImage(attachmentId: string): Promise<void> {
  await requestJson<void>(`/attachments/images/${encodeURIComponent(attachmentId)}`, {
    method: 'DELETE',
  })
}

const jsonHeaders = {
  'Content-Type': 'application/json',
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await sessionFetch(`${apiBaseUrl}${communityApiPath}${path}`, init)

  if (response.status === 401) {
    notifySessionExpired()
  }

  if (!response.ok) {
    throw await toCommunityApiError(response)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  return text ? JSON.parse(text) as T : undefined as T
}

async function toCommunityApiError(response: Response) {
  let body: CommunityErrorResponse | null = null

  try {
    body = await response.json() as CommunityErrorResponse
  } catch {
    // Preserve a useful generic error when the server returns no JSON body.
  }

  return new CommunityApiError({
    code: body?.code,
    fieldErrors: body?.fieldErrors,
    message: body?.message || 'Community request failed',
    status: response.status,
    traceId: body?.traceId || response.headers.get('X-Request-Id') || undefined,
  })
}

function normalizePost(post: CommunityPost): CommunityPost {
  return {
    ...post,
    isBookmarked: Boolean(post.isBookmarked),
    isAuthor: Boolean(post.isAuthor),
    imageAttachments: (post.imageAttachments ?? []).map(normalizeAttachment),
    noticeContents: post.noticeContents ?? {},
  }
}

function normalizePostSummary(post: CommunityPostSummary): CommunityPostSummary {
  return {
    ...post,
    imageAttachmentCount: Number(post.imageAttachmentCount ?? 0),
    isBookmarked: Boolean(post.isBookmarked),
    isAuthor: Boolean(post.isAuthor),
    isDeleted: Boolean(post.isDeleted),
    noticeContents: post.noticeContents ?? {},
  }
}

function normalizeComment(comment: CommunityComment): CommunityComment {
  return {
    ...comment,
    editedAt: comment.editedAt ?? null,
    isAuthor: Boolean(comment.isAuthor),
    isDeleted: Boolean(comment.isDeleted),
    isPostDeleted: Boolean(comment.isPostDeleted),
  }
}

export function isCommunityCommentAuthor(comment: CommunityComment, accountId?: string): boolean {
  return comment.isAuthor || Boolean(accountId && comment.author.id === accountId)
}

function normalizeAttachment(attachment: CommunityImageAttachment): CommunityImageAttachment {
  return {
    ...attachment,
    url: toApiUrl(attachment.url),
  }
}

function toApiUrl(url: string) {
  if (!url.startsWith('/')) {
    return url
  }

  return `${apiBaseUrl}${url}`
}
