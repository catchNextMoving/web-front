import { useEffect, useState } from 'react'
import {
  getMyCommunityComments,
  getMyCommunityPosts,
  type CommunityCommentListResponse,
  type CommunityPostListResponse,
} from '../../../lib/api/community'

export const accountCommunityActivityTabs = [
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

type ActivityTab = (typeof accountCommunityActivityTabs)[number]
export type AccountCommunityActivityTabId = ActivityTab['id']
export type AccountCommunityActivityResult =
  | { kind: 'comments'; value: CommunityCommentListResponse }
  | { kind: 'posts'; value: CommunityPostListResponse }
export type AccountCommunityActivityStatus = 'loading' | 'error' | 'success'

export function useAccountCommunityActivity() {
  const [selectedTabId, setSelectedTabId] = useState<AccountCommunityActivityTabId>('my-posts')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [result, setResult] = useState<AccountCommunityActivityResult | null>(null)
  const [status, setStatus] = useState<AccountCommunityActivityStatus>('loading')
  const selectedTab = accountCommunityActivityTabs.find((tab) => tab.id === selectedTabId)
    ?? accountCommunityActivityTabs[0]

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

  function selectTab(tabId: AccountCommunityActivityTabId) {
    if (tabId === selectedTabId) return
    resetLoadingState()
    setSelectedTabId(tabId)
    setPage(1)
  }

  function changePage(nextPage: number) {
    if (nextPage === page) return
    resetLoadingState()
    setPage(nextPage)
  }

  function retry() {
    resetLoadingState()
    setReloadKey((value) => value + 1)
  }

  function resetLoadingState() {
    setStatus('loading')
    setResult(null)
  }

  return {
    changePage,
    page,
    result,
    retry,
    selectedTab,
    selectedTabId,
    selectTab,
    status,
  }
}

async function loadActivity(tab: ActivityTab, page: number): Promise<AccountCommunityActivityResult> {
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
