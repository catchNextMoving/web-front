import assert from 'node:assert/strict'
import test from 'node:test'
import { getCommunityPostSummaryContent } from '../../src/modules/community/model/communityPresentation.ts'
import type { CommunityPostSummary } from '../../src/modules/community/api/community.ts'

const summaryBase = {
  id: 'post-1',
  author: { id: 'user-1', name: '작성자', role: 'member' },
  createdAt: '2026-08-14T00:00:00Z',
  updatedAt: '2026-08-14T00:00:00Z',
  viewCount: 10,
  commentCount: 2,
  imageAttachmentCount: 1,
  likeCount: 3,
  dislikeCount: 1,
  myReaction: null,
  isAuthor: false,
  isBookmarked: false,
  isDeleted: false,
  isPinned: false,
} as const

test('general post list renders from the summary response without detail-only fields', () => {
  const post = {
    ...summaryBase,
    category: 'free',
    title: '목록 제목',
    contentText: '목록 미리보기',
    noticeContents: {},
  } satisfies CommunityPostSummary

  assert.deepEqual(getCommunityPostSummaryContent(post, 'ko'), {
    title: '목록 제목',
    contentText: '목록 미리보기',
    isFallback: false,
    locale: null,
  })
})

test('notice list falls back to the available locale summary', () => {
  const post = {
    ...summaryBase,
    category: 'notices',
    title: null,
    contentText: null,
    noticeContents: {
      en: { title: 'Update', contentText: 'Release summary' },
    },
  } satisfies CommunityPostSummary

  assert.deepEqual(getCommunityPostSummaryContent(post, 'ko'), {
    title: 'Update',
    contentText: 'Release summary',
    isFallback: true,
    locale: 'en',
  })
})
