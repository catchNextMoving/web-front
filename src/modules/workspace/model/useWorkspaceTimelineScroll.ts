import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { WorkspaceFlowStatus } from './workspaceFlowTypes'
import type { WorkspaceTimelineView, WorkspaceTimelineViews } from './workspaceTimelineView'

type Options = {
  startAtTop?: boolean
  isSubmitting: boolean
  layoutKey: string
  status: WorkspaceFlowStatus
  streamRef: RefObject<HTMLDivElement | null>
  threadId: number | null
  views: WorkspaceTimelineViews
}

export function useWorkspaceTimelineScroll({
  isSubmitting, layoutKey, startAtTop = false, status, streamRef, threadId, views,
}: Options) {
  const updateLayoutRef = useRef<(submitted: boolean) => void>(() => {})
  const wasSubmittingRef = useRef(isSubmitting)

  useLayoutEffect(() => {
    const stream = streamRef.current
    if (!stream || status === 'loading' || status === 'error') return

    let view = threadId === null ? undefined : views.get(threadId)
    let followLatest = view?.atBottom ?? true
    const save = () => {
      view = captureView(stream)
      if (threadId !== null) views.set(threadId, view)
    }
    const position = () => {
      if (startAtTop) stream.scrollTop = 0
      else if (followLatest) stream.scrollTop = stream.scrollHeight
      else if (view) restorePosition(stream, view)
      save()
    }
    if (view) restoreDetails(stream, view.details)
    position()

    const onScroll = () => {
      followLatest = isAtBottom(stream)
      save()
    }
    const onToggle = () => {
      // Native details state affects the height of all following messages.
      // Save it together with the newly visible anchor, without forcing bottom.
      save()
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(position)
    const observeContent = () => {
      observer?.disconnect()
      observer?.observe(stream)
      Array.from(stream.children).forEach((child) => observer?.observe(child))
    }
    updateLayoutRef.current = (submitted) => {
      if (submitted) followLatest = true
      position()
      observeContent()
    }
    observeContent()
    stream.addEventListener('scroll', onScroll, { passive: true })
    stream.addEventListener('toggle', onToggle, true)
    // Capture before a result Link unmounts the route, including native details
    // changes whose asynchronous toggle event has not fired yet.
    stream.addEventListener('click', save, true)
    stream.addEventListener('load', position, true)
    return () => {
      observer?.disconnect()
      stream.removeEventListener('scroll', onScroll)
      stream.removeEventListener('toggle', onToggle, true)
      stream.removeEventListener('click', save, true)
      stream.removeEventListener('load', position, true)
      updateLayoutRef.current = () => {}
    }
  }, [startAtTop, status, streamRef, threadId, views])

  useLayoutEffect(() => {
    const submitted = isSubmitting && !wasSubmittingRef.current
    wasSubmittingRef.current = isSubmitting
    updateLayoutRef.current(submitted)
  }, [isSubmitting, layoutKey, status, threadId])
}

function isAtBottom(stream: HTMLElement) {
  return stream.scrollHeight - stream.clientHeight - stream.scrollTop <= 48
}

function detailKey(detail: HTMLDetailsElement) {
  const item = detail.closest<HTMLElement>('[data-timeline-item]')
  return item && detail.dataset.timelineDetail
    ? `${item.dataset.timelineItem}:${detail.dataset.timelineDetail}`
    : null
}

function captureView(stream: HTMLElement): WorkspaceTimelineView {
  const top = stream.getBoundingClientRect().top
  const anchor = Array.from(stream.querySelectorAll<HTMLElement>('[data-timeline-item]'))
    .find((element) => element.getBoundingClientRect().bottom > top)
  const details: Record<string, boolean> = {}
  stream.querySelectorAll<HTMLDetailsElement>('details[data-timeline-detail]').forEach((detail) => {
    const key = detailKey(detail)
    if (key) details[key] = detail.open
  })
  return {
    anchor: anchor ? { key: anchor.dataset.timelineItem!, offset: anchor.getBoundingClientRect().top - top } : null,
    atBottom: isAtBottom(stream),
    details,
    scrollTop: stream.scrollTop,
  }
}

function restoreDetails(stream: HTMLElement, details: Record<string, boolean>) {
  stream.querySelectorAll<HTMLDetailsElement>('details[data-timeline-detail]').forEach((detail) => {
    const key = detailKey(detail)
    if (key && key in details) detail.open = details[key]
  })
}

function restorePosition(stream: HTMLElement, view: WorkspaceTimelineView) {
  const anchor = Array.from(stream.querySelectorAll<HTMLElement>('[data-timeline-item]'))
    .find((element) => element.dataset.timelineItem === view.anchor?.key)
  stream.scrollTop = anchor && view.anchor
    ? stream.scrollTop + anchor.getBoundingClientRect().top - stream.getBoundingClientRect().top - view.anchor.offset
    : view.scrollTop
}
