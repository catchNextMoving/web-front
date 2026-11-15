// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createTranslator } from '../../src/app/i18n'
import { CommunityPostPage } from '../../src/modules/community/pages/CommunityPostPage'
import { CommunityBoardPage } from '../../src/modules/community/pages/CommunityBoardPage'
import type { CommunityPostListResponse } from '../../src/modules/community/api/community'

const api = vi.hoisted(() => ({ getCommunityPosts: vi.fn(), getCommunityPost: vi.fn(), getCommunityComments: vi.fn() }))
vi.mock('../../src/modules/community/api/community', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/modules/community/api/community')>(), ...api,
}))
const t = createTranslator('en')
const chrome = {
  locale: 'en' as const, t, user: null, onGoogleLogin: vi.fn(), onLocaleChange: vi.fn(),
  onLogout: vi.fn(), onWorkspaceClick: vi.fn(),
}
const emptyResult: CommunityPostListResponse = { items: [], page: 1, pageSize: 15, totalItems: 0, totalPages: 0 }
function resultWithTitle(title: string): CommunityPostListResponse {
  return { ...emptyResult, totalItems: 1, totalPages: 1, items: [{
    id: title, category: 'free', author: { id: '1', name: 'Member', role: 'member' },
    title, contentText: '', noticeContents: {}, createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z',
    viewCount: 0, commentCount: 0, imageAttachmentCount: 0, likeCount: 0, dislikeCount: 0,
    myReaction: null, isBookmarked: false, isAuthor: false, isPinned: false, isDeleted: false,
  }] }
}
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((complete) => { resolve = complete })
  return { promise, resolve }
}
function renderBoard() {
  const router = createMemoryRouter([{ path: '/community/:category', element: <CommunityBoardPage {...chrome} /> }], {
    initialEntries: ['/community/free'],
  })
  render(<RouterProvider router={router} />)
  return router
}
beforeEach(() => vi.resetAllMocks())
afterEach(cleanup)

test('category and page changes show loading without presenting the previous list as current', async () => {
  api.getCommunityPosts.mockResolvedValueOnce(resultWithTitle('Previous post'))
  const router = renderBoard()
  await screen.findByRole('link', { name: 'Previous post' })
  const next = deferred<CommunityPostListResponse>()
  api.getCommunityPosts.mockReturnValueOnce(next.promise)
  await act(() => router.navigate('/community/suggestions'))
  expect(screen.queryByRole('link', { name: 'Previous post' })).toBeNull()
  expect(screen.getByRole('status').textContent).toContain(t('community.list.loading'))
  await act(async () => next.resolve(resultWithTitle('Suggestion')))
  await screen.findByRole('link', { name: 'Suggestion' })
  const page = deferred<CommunityPostListResponse>()
  api.getCommunityPosts.mockReturnValueOnce(page.promise)
  await act(() => router.navigate('/community/suggestions?page=2'))
  expect(screen.queryByRole('link', { name: 'Suggestion' })).toBeNull()
  expect(screen.getByRole('status').textContent).toContain(t('community.list.loading'))
  await act(async () => page.resolve(emptyResult))
  expect(screen.getByText(t('community.list.emptyTitle'))).toBeTruthy()
})

test('retry shows loading and its late response cannot overwrite a different category', async () => {
  api.getCommunityPosts.mockRejectedValueOnce(new Error('offline'))
  const router = renderBoard()
  const retryButton = await screen.findByRole('button', { name: t('community.list.retry') })
  const retry = deferred<CommunityPostListResponse>()
  api.getCommunityPosts.mockReturnValueOnce(retry.promise)
  fireEvent.click(retryButton)
  await waitFor(() => expect(api.getCommunityPosts).toHaveBeenCalledTimes(2))
  expect(screen.queryByRole('button', { name: t('community.list.retry') })).toBeNull()
  expect(screen.getByRole('status').textContent).toContain(t('community.list.loading'))
  api.getCommunityPosts.mockResolvedValueOnce(resultWithTitle('Current post'))
  await act(() => router.navigate('/community/suggestions'))
  await screen.findByRole('link', { name: 'Current post' })
  await act(async () => retry.resolve(resultWithTitle('Late retry post')))
  expect(screen.queryByRole('link', { name: 'Late retry post' })).toBeNull()
  expect(screen.getByRole('link', { name: 'Current post' })).toBeTruthy()
})


test('changing detail routes clears the previous post before the next response arrives', async () => {
  const previous = { ...resultWithTitle('Previous detail').items[0], contentDocument: null, contentSchemaVersion: 1, imageAttachments: [] }
  api.getCommunityPost.mockResolvedValueOnce(previous)
  api.getCommunityComments.mockResolvedValue([])
  const router = createMemoryRouter([{ path: '/community/:category/:postId', element: <CommunityPostPage {...chrome} showToast={vi.fn()} /> }], {
    initialEntries: ['/community/free/previous'],
  })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { name: 'Previous detail' })
  const next = deferred<typeof previous>()
  api.getCommunityPost.mockReturnValueOnce(next.promise)
  await act(() => router.navigate('/community/free/next'))
  expect(screen.queryByRole('heading', { name: 'Previous detail' })).toBeNull()
  expect(screen.getByRole('status').textContent).toContain(t('community.post.loading'))
  await act(async () => next.resolve({ ...previous, id: 'next', title: 'Next detail' }))
  await screen.findByRole('heading', { name: 'Next detail' })
})
