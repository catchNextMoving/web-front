// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

const communityMocks = vi.hoisted(() => ({
  getMyCommunityComments: vi.fn(),
  getMyCommunityPosts: vi.fn(),
}))

vi.mock('../../src/modules/community/api/community.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/modules/community/api/community.ts')>()),
  getMyCommunityComments: communityMocks.getMyCommunityComments,
  getMyCommunityPosts: communityMocks.getMyCommunityPosts,
}))

import { createTranslator } from '../../src/app/i18n.ts'
import { AccountCommunityActivity } from '../../src/modules/account/communityActivity/components/AccountCommunityActivity.tsx'

const t = createTranslator('ko')

afterEach(() => {
  cleanup()
})

beforeEach(() => {
  communityMocks.getMyCommunityComments.mockReset().mockResolvedValue(emptyActivityResult())
  communityMocks.getMyCommunityPosts.mockReset().mockResolvedValue(emptyActivityResult())
})

describe('account community activity', () => {
  test('switches between the five activity views and requests the selected feed', async () => {
    const user = userEvent.setup()
    renderActivity()

    const expectedTabs = [
      'account.communityMyPosts',
      'account.communityMyComments',
      'account.communityLikedPosts',
      'account.communityLikedComments',
      'account.communitySavedPosts',
    ] as const

    expectedTabs.forEach((key) => {
      expect(screen.getByRole('tab', { name: t(key) })).not.toBeNull()
    })

    await user.click(screen.getByRole('tab', { name: t('account.communityLikedComments') }))

    await waitFor(() => expect(communityMocks.getMyCommunityComments).toHaveBeenCalledWith({
      activity: 'liked',
      page: 1,
    }))
    expect((await screen.findByRole('tabpanel')).textContent)
      .toContain(t('account.communityLikedCommentsEmpty'))
  })

  test('renders post activity, keeps the current page stable, and loads another page', async () => {
    const user = userEvent.setup()
    communityMocks.getMyCommunityPosts
      .mockResolvedValueOnce(postActivityResult())
      .mockResolvedValueOnce(emptyActivityResult(2))
    renderActivity()

    const postLink = await screen.findByRole('link', { name: '내가 작성한 글' })
    expect(postLink.getAttribute('href')).toBe('/community/free/101')
    expect(screen.queryByText('차트에 관한 내용입니다.')).toBeNull()

    const currentPageButton = screen.getByRole('button', {
      name: `${t('account.communityPage')} 1`,
    }) as HTMLButtonElement
    expect(currentPageButton.getAttribute('aria-current')).toBe('page')
    expect(currentPageButton.disabled).toBe(true)

    await user.click(currentPageButton)
    expect(communityMocks.getMyCommunityPosts).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('link', { name: '내가 작성한 글' })).not.toBeNull()

    await user.click(screen.getByRole('button', { name: `${t('account.communityPage')} 2` }))
    await waitFor(() => expect(communityMocks.getMyCommunityPosts).toHaveBeenLastCalledWith({
      activity: 'authored',
      page: 2,
    }))
  })

  test('shows soft-deleted comment and post states returned by the backend', async () => {
    const user = userEvent.setup()
    communityMocks.getMyCommunityComments.mockResolvedValue(commentActivityResult({
      content: null,
      isDeleted: true,
      isPostDeleted: true,
    }))
    renderActivity()

    await user.click(screen.getByRole('tab', { name: t('account.communityMyComments') }))

    expect(await screen.findByText(t('account.communityDeletedComment'))).not.toBeNull()
    expect(screen.getByText(t('account.communityOriginalPostDeleted'))).not.toBeNull()
  })

  test('links comment activity to the exact comment in its post', async () => {
    const user = userEvent.setup()
    communityMocks.getMyCommunityComments.mockResolvedValue(commentActivityResult())
    renderActivity()

    await user.click(screen.getByRole('tab', { name: t('account.communityLikedComments') }))

    const commentLink = await screen.findByRole('link', { name: '이동할 댓글' })
    expect(commentLink.getAttribute('href')).toBe('/community/free/101#comment-201')
  })
})

function renderActivity() {
  return render(
    <MemoryRouter>
      <AccountCommunityActivity locale="ko" t={t} />
    </MemoryRouter>,
  )
}

function postActivityResult() {
  return {
    items: [{
      author: { id: '7', name: '테스터', role: 'member' },
      category: 'free',
      commentCount: 3,
      contentText: '차트에 관한 내용입니다.',
      createdAt: '2026-08-26T03:00:00Z',
      dislikeCount: 0,
      id: '101',
      imageAttachmentCount: 0,
      isAuthor: true,
      isBookmarked: false,
      isDeleted: false,
      isPinned: false,
      likeCount: 4,
      myReaction: null,
      noticeContents: {},
      title: '내가 작성한 글',
      updatedAt: '2026-08-26T03:00:00Z',
      viewCount: 20,
    }],
    page: 1,
    pageSize: 10,
    totalItems: 11,
    totalPages: 2,
  }
}

function commentActivityResult(overrides: {
  content?: string | null
  isDeleted?: boolean
  isPostDeleted?: boolean
} = {}) {
  return {
    items: [{
      author: { id: '7', name: '테스터', role: 'member' },
      content: '이동할 댓글',
      createdAt: '2026-08-26T03:00:00Z',
      depth: 0,
      dislikeCount: 0,
      editedAt: null,
      id: '201',
      isAuthor: true,
      isDeleted: false,
      isPostDeleted: false,
      likeCount: 2,
      myReaction: 'like',
      parentCommentId: null,
      postCategory: 'free',
      postId: '101',
      ...overrides,
    }],
    page: 1,
    pageSize: 10,
    totalItems: 1,
    totalPages: 1,
  }
}

function emptyActivityResult(page = 1) {
  return {
    items: [],
    page,
    pageSize: 10,
    totalItems: 0,
    totalPages: page,
  }
}
