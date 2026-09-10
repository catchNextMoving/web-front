// @vitest-environment jsdom

import { beforeEach, describe, expect, test, vi } from 'vitest'

const clientMocks = vi.hoisted(() => ({
  sessionFetch: vi.fn(),
}))

const sessionMocks = vi.hoisted(() => ({
  notifySessionExpired: vi.fn(),
}))

vi.mock('../../src/shared/api/client.ts', () => ({
  sessionFetch: clientMocks.sessionFetch,
}))

vi.mock('../../src/shared/api/session.ts', () => ({
  notifySessionExpired: sessionMocks.notifySessionExpired,
}))

import {
  getMyCommunityComments,
  getMyCommunityPosts,
  type CommunityMyCommentActivity,
  type CommunityMyPostActivity,
} from '../../src/modules/community/api/community.ts'

beforeEach(() => {
  clientMocks.sessionFetch.mockReset()
  sessionMocks.notifySessionExpired.mockReset()
})

describe('community my activity API', () => {
  test.each<[CommunityMyPostActivity, string]>([
    ['authored', '/me/posts'],
    ['liked', '/me/liked-posts'],
    ['bookmarked', '/me/bookmarked-posts'],
  ])('loads %s post activity with one-based pagination', async (activity, path) => {
    clientMocks.sessionFetch.mockResolvedValue(jsonResponse(emptyResult(3)))

    await getMyCommunityPosts({ activity, page: 3 })

    expect(clientMocks.sessionFetch).toHaveBeenCalledWith(
      expect.stringContaining(`${path}?page=3&size=10`),
      {},
    )
  })

  test.each<[CommunityMyCommentActivity, string]>([
    ['authored', '/me/comments'],
    ['liked', '/me/liked-comments'],
  ])('loads %s comment activity with one-based pagination', async (activity, path) => {
    clientMocks.sessionFetch.mockResolvedValue(jsonResponse(emptyResult(2)))

    await getMyCommunityComments({ activity, page: 2 })

    expect(clientMocks.sessionFetch).toHaveBeenCalledWith(
      expect.stringContaining(`${path}?page=2&size=10`),
      {},
    )
  })

  test('normalizes soft-delete flags from activity responses', async () => {
    clientMocks.sessionFetch.mockResolvedValue(jsonResponse({
      items: [{
        author: { id: '7', name: '테스터', role: 'member' },
        content: null,
        createdAt: '2026-08-26T03:00:00Z',
        depth: 0,
        dislikeCount: 0,
        editedAt: null,
        id: '201',
        isAuthor: true,
        isDeleted: true,
        isPostDeleted: true,
        likeCount: 0,
        myReaction: null,
        parentCommentId: null,
        postCategory: 'free',
        postId: '101',
      }],
      page: 1,
      pageSize: 10,
      totalItems: 1,
      totalPages: 1,
    }))

    const result = await getMyCommunityComments({ activity: 'authored', page: 1 })

    expect(result.items[0]).toMatchObject({
      isDeleted: true,
      isPostDeleted: true,
      postCategory: 'free',
    })
  })
})

function emptyResult(page: number) {
  return {
    items: [],
    page,
    pageSize: 10,
    totalItems: 0,
    totalPages: page,
  }
}

function jsonResponse(body: unknown, status = 200) {
  return {
    headers: new Headers(),
    ok: status >= 200 && status < 300,
    status,
    text: vi.fn().mockResolvedValue(JSON.stringify(body)),
  } as unknown as Response
}
