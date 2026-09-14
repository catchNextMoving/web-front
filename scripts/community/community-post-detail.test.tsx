// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createTranslator } from '../../src/app/i18n'
import type { CommunityComment, CommunityPost } from '../../src/modules/community/api/community'
import { useCommunityPostDetail } from '../../src/modules/community/model/useCommunityPostDetail'

const api = vi.hoisted(() => ({
  getCommunityPost: vi.fn(), getCommunityComments: vi.fn(),
  createCommunityComment: vi.fn(), deleteCommunityPost: vi.fn(),
}))
vi.mock('../../src/modules/community/api/community', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/modules/community/api/community')>(), ...api,
}))

const author = { id: 'member-1', name: 'Member', role: 'member' as const }
const post: CommunityPost = {
  id: 'post-1', category: 'free', author, title: 'Title', contentDocument: null,
  contentText: 'Body', contentSchemaVersion: 1, noticeContents: {},
  createdAt: '2026-09-10T00:00:00Z', updatedAt: '2026-09-10T00:00:00Z',
  viewCount: 0, commentCount: 0, likeCount: 0, dislikeCount: 0,
  myReaction: null, isBookmarked: false, isAuthor: true, isPinned: false, imageAttachments: [],
}
const comment: CommunityComment = {
  id: 'comment-1', postId: post.id, postCategory: 'free', parentCommentId: null,
  depth: 0, author, content: 'Comment', createdAt: post.createdAt, editedAt: null,
  likeCount: 0, dislikeCount: 0, myReaction: null, isAuthor: true,
  isDeleted: false, isPostDeleted: false,
}
const t = createTranslator('ko')
const showToast = vi.fn()
const onDeleted = vi.fn()
const options = {
  postId: post.id, category: 'free' as const, t, showToast, onDeleted,
  user: { id: author.id, accountId: author.id, accountTier: 'FREE' as const,
    email: 'member@example.com', emailVerified: true, name: author.name, provider: 'google' as const },
}

beforeEach(() => {
  vi.resetAllMocks()
  api.getCommunityPost.mockResolvedValue(post)
  api.getCommunityComments.mockResolvedValue([])
  api.createCommunityComment.mockResolvedValue(comment)
})
afterEach(cleanup)

test('simultaneous consumers share the initial detail request and receive empty comments', async () => {
  const first = renderHook(() => useCommunityPostDetail(options))
  const second = renderHook(() => useCommunityPostDetail(options))
  expect(first.result.current.status).toBe('loading')
  await waitFor(() => expect(first.result.current.status).toBe('success'))
  await waitFor(() => expect(second.result.current.status).toBe('success'))
  expect(api.getCommunityPost).toHaveBeenCalledTimes(1)
  expect(api.getCommunityComments).toHaveBeenCalledTimes(1)
  expect(first.result.current.comments).toEqual([])
})

test('a late response for the previous route cannot replace the current post', async () => {
  let resolvePrevious!: (value: CommunityPost) => void
  api.getCommunityPost.mockImplementation((id: string) => id === 'old'
    ? new Promise<CommunityPost>((resolve) => { resolvePrevious = resolve })
    : Promise.resolve(post))
  const { result, rerender } = renderHook(({ postId }) => useCommunityPostDetail({ ...options, postId }), {
    initialProps: { postId: 'old' },
  })
  rerender({ postId: post.id })
  await waitFor(() => expect(result.current.post?.id).toBe(post.id))
  await act(async () => resolvePrevious({ ...post, id: 'old' }))
  expect(result.current.post?.id).toBe(post.id)
})

test('failed loading can be retried, while a category mismatch remains not found', async () => {
  api.getCommunityPost.mockRejectedValueOnce(new Error('offline'))
  const { result } = renderHook(() => useCommunityPostDetail(options))
  await waitFor(() => expect(result.current.status).toBe('error'))
  await act(() => result.current.loadPost())
  expect(result.current.status).toBe('success')
  api.getCommunityPost.mockResolvedValueOnce({ ...post, category: 'notices' })
  await act(() => result.current.loadPost())
  expect(result.current.status).toBe('notFound')
})

test('successful comment creation updates the list and count, and failure leaves both unchanged', async () => {
  const { result } = renderHook(() => useCommunityPostDetail(options))
  await waitFor(() => expect(result.current.status).toBe('success'))
  await act(async () => { expect(await result.current.handleCommentCreate('Comment', null)).toBe(true) })
  expect(result.current.comments).toEqual([comment])
  expect(result.current.post?.commentCount).toBe(1)
  api.createCommunityComment.mockRejectedValueOnce(new Error('offline'))
  await act(async () => { expect(await result.current.handleCommentCreate('Another', null)).toBe(false) })
  expect(result.current.comments).toEqual([comment])
  expect(result.current.post?.commentCount).toBe(1)
  expect(showToast).toHaveBeenCalledWith(t('community.comments.submitError'), 'error')
})

test('anonymous comment creation requests login without sending a mutation', async () => {
  const { result } = renderHook(() => useCommunityPostDetail({ ...options, user: null }))
  await waitFor(() => expect(result.current.status).toBe('success'))
  await act(async () => { expect(await result.current.handleCommentCreate('Comment', null)).toBe(false) })
  expect(api.createCommunityComment).not.toHaveBeenCalled()
  expect(showToast).toHaveBeenCalledWith(t('community.comments.loginRequired'), 'info')
})

test('deletion navigation occurs only after success; a failed deletion permits retry', async () => {
  api.deleteCommunityPost.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined)
  const { result } = renderHook(() => useCommunityPostDetail(options))
  await waitFor(() => expect(result.current.status).toBe('success'))
  await act(() => result.current.handlePostDelete())
  expect(onDeleted).not.toHaveBeenCalled()
  expect(result.current.isDeleting).toBe(false)
  await act(() => result.current.handlePostDelete())
  expect(onDeleted).toHaveBeenCalledWith('free')
})
