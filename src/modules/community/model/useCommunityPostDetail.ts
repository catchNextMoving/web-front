import { useCallback, useEffect, useState } from 'react'
import {
  createCommunityComment,
  deleteCommunityComment,
  deleteCommunityPost,
  getCommunityComments,
  getCommunityPost,
  isCommunityPostAuthor,
  reactToCommunityComment,
  reactToCommunityPost,
  updateCommunityComment,
  type CommunityComment,
  type CommunityPost,
  type CommunityReaction,
} from '../api/community'
import type { CommunityCategory } from '../api/community'
import type { AuthUser } from '../../auth/api'
import type { Translator } from '../../../shared/types'

type LoadStatus = 'loading' | 'error' | 'notFound' | 'success'
type CommunityPostDetailResult = [CommunityPost | null, CommunityComment[]]

const pendingDetailRequests = new Map<string, Promise<CommunityPostDetailResult>>()

function getCommunityPostDetail(postId: string) {
  const pendingRequest = pendingDetailRequests.get(postId)
  if (pendingRequest) {
    return pendingRequest
  }

  const request = Promise.all([
    getCommunityPost(postId),
    getCommunityComments(postId),
  ])
  pendingDetailRequests.set(postId, request)
  const clearPendingRequest = () => {
    if (pendingDetailRequests.get(postId) === request) {
      pendingDetailRequests.delete(postId)
    }
  }
  void request.then(clearPendingRequest, clearPendingRequest)
  return request
}

type CommunityPostDetailOptions = {
  postId: string | undefined
  category: CommunityCategory | null
  user: AuthUser | null
  t: Translator
  showToast: (message: string, tone?: 'error' | 'info' | 'success') => void
  onDeleted: (category: CommunityCategory) => void
}

export function useCommunityPostDetail({ postId, category, user, t, showToast, onDeleted }: CommunityPostDetailOptions) {
  const [post, setPost] = useState<CommunityPost | null>(null)
  const [comments, setComments] = useState<CommunityComment[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [isDeleting, setIsDeleting] = useState(false)

  const loadPost = useCallback(async () => {
    if (!postId || !category) {
      return
    }

    setStatus('loading')
    try {
      const [nextPost, nextComments] = await getCommunityPostDetail(postId)

      if (!nextPost || nextPost.category !== category) {
        setStatus('notFound')
        return
      }

      setPost(nextPost)
      setComments(nextComments)
      setStatus('success')
    } catch {
      setStatus('error')
    }
  }, [category, postId])

  useEffect(() => {
    if (!postId || !category) {
      return
    }

    let isCurrent = true
    getCommunityPostDetail(postId)
      .then(([nextPost, nextComments]) => {
        if (!isCurrent) {
          return
        }
        if (!nextPost || nextPost.category !== category) {
          setStatus('notFound')
          return
        }
        setPost(nextPost)
        setComments(nextComments)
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
  }, [category, postId])

  const activePostId = postId ?? ''

  async function handlePostReaction(reaction: CommunityReaction) {
    if (!user) {
      showToast(t('community.post.reactionLoginRequired'), 'info')
      return
    }

    try {
      const updatedPost = await reactToCommunityPost(activePostId, reaction)
      setPost(updatedPost)
    } catch {
      showToast(t('community.list.errorDescription'), 'error')
    }
  }

  async function handleCommentCreate(content: string, parentCommentId: string | null) {
    if (!user) {
      showToast(t('community.comments.loginRequired'), 'info')
      return false
    }

    try {
      const createdComment = await createCommunityComment(activePostId, {
        parentCommentId,
        content,
      })
      setComments((currentComments) => [...currentComments, createdComment])
      setPost((currentPost) => currentPost
        ? { ...currentPost, commentCount: currentPost.commentCount + 1 }
        : currentPost)
      return true
    } catch {
      showToast(t('community.comments.submitError'), 'error')
      return false
    }
  }

  async function handleCommentReaction(commentId: string, reaction: CommunityReaction) {
    if (!user) {
      showToast(t('community.comments.loginRequired'), 'info')
      return
    }

    try {
      const updatedComment = await reactToCommunityComment(commentId, reaction)
      setComments((currentComments) => currentComments.map((comment) => (
        comment.id === updatedComment.id ? updatedComment : comment
      )))
    } catch {
      showToast(t('community.list.errorDescription'), 'error')
    }
  }

  async function handleCommentUpdate(commentId: string, content: string) {
    try {
      const updatedComment = await updateCommunityComment(commentId, content)
      setComments((currentComments) => currentComments.map((comment) => (
        comment.id === updatedComment.id ? updatedComment : comment
      )))
      showToast(t('community.comments.updateSuccess'), 'success')
      return true
    } catch {
      showToast(t('community.comments.updateError'), 'error')
      return false
    }
  }

  async function handleCommentDelete(commentId: string) {
    try {
      await deleteCommunityComment(commentId)
      setComments((currentComments) => currentComments.map((comment) => (
        comment.id === commentId
          ? { ...comment, content: null, isAuthor: false, isDeleted: true, myReaction: null }
          : comment
      )))
      setPost((currentPost) => currentPost
        ? { ...currentPost, commentCount: Math.max(0, currentPost.commentCount - 1) }
        : currentPost)
      showToast(t('community.comments.deleteSuccess'), 'success')
      return true
    } catch {
      showToast(t('community.comments.deleteError'), 'error')
      return false
    }
  }

  async function handlePostDelete() {
    if (!post || !isCommunityPostAuthor(post, user?.accountId) || !category || isDeleting) {
      return
    }

    setIsDeleting(true)
    try {
      await deleteCommunityPost(post.id)
      showToast(t('community.post.deleteSuccess'), 'success')
      onDeleted(category)
    } catch {
      showToast(t('community.post.deleteError'), 'error')
      setIsDeleting(false)
    }
  }

  return {
    post, comments, status, isDeleting, loadPost,
    handlePostReaction, handleCommentCreate, handleCommentReaction,
    handleCommentUpdate, handleCommentDelete, handlePostDelete,
  }
}
