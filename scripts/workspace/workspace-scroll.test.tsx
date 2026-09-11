// @vitest-environment jsdom

import { useCallback, useRef } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { Link, MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { useWorkspaceTimelineScroll } from '../../src/modules/workspace/model/useWorkspaceTimelineScroll'
import type { WorkspaceTimelineViews } from '../../src/modules/workspace/model/workspaceTimelineView'
import type { WorkspaceFlowStatus } from '../../src/modules/workspace/model/workspaceFlowTypes'

afterEach(cleanup)

function Timeline({ views, threadId = 1, status = 'success', submitting = false, startAtTop = false, layoutKey = 'initial' }: {
  views: WorkspaceTimelineViews
  threadId?: number
  status?: WorkspaceFlowStatus
  submitting?: boolean
  startAtTop?: boolean
  layoutKey?: string
}) {
  const streamRef = useRef<HTMLDivElement | null>(null)
  const attach = useCallback((node: HTMLDivElement | null) => {
    streamRef.current = node
    if (!node) return
    let scrollTop = 0
    Object.defineProperties(node, {
      clientHeight: { configurable: true, get: () => 500 },
      scrollHeight: { configurable: true, get: () => 2000 },
      scrollTop: { configurable: true, get: () => scrollTop, set: (value) => { scrollTop = Math.max(0, Math.min(1500, value)) } },
    })
    node.getBoundingClientRect = () => ({ top: 0, bottom: 500 } as DOMRect)
    node.querySelectorAll<HTMLElement>('[data-timeline-item]').forEach((child, index) => {
      child.getBoundingClientRect = () => ({
        top: index * 500 + Number(node.dataset.heightShift ?? 0) - scrollTop,
        bottom: (index + 1) * 500 + Number(node.dataset.heightShift ?? 0) - scrollTop,
      } as DOMRect)
    })
  }, [])
  useWorkspaceTimelineScroll({ isSubmitting: submitting, layoutKey, startAtTop, status, streamRef, threadId, views })
  return <div ref={attach} data-testid="stream">
    {[1, 2, 3, 4].map((id) => <article key={id} data-timeline-item={`${id}:message`}>
      <span>이력 {id}</span>
      <details data-timeline-detail="results"><summary>더 보기 {id}</summary><Link to="/charts">차트 {id}</Link></details>
    </article>)}
  </div>
}

function Back() {
  const navigate = useNavigate()
  return <button onClick={() => navigate(-1)}>뒤로</button>
}

function scroll(top: number) {
  const stream = screen.getByTestId('stream')
  stream.scrollTop = top
  fireEvent.scroll(stream)
  return stream
}

test('browser back restores the same history and its expanded results after route unmount', () => {
  const views: WorkspaceTimelineViews = new Map()
  render(<MemoryRouter initialEntries={['/workspace']}><Routes>
    <Route path="/workspace" element={<Timeline views={views} />} />
    <Route path="/charts" element={<Back />} />
  </Routes></MemoryRouter>)
  expect(screen.getByTestId('stream').scrollTop).toBe(1500)
  const stream = scroll(650)
  const details = stream.querySelectorAll('details')[1]
  details.open = true
  fireEvent.click(screen.getByText('차트 2'))
  expect(screen.queryByTestId('stream')).toBeNull()
  fireEvent.click(screen.getByText('뒤로'))
  expect(screen.getByTestId('stream').scrollTop).toBe(650)
  expect(screen.getByTestId('stream').querySelectorAll('details')[1].open).toBe(true)
})

test('loading placeholders do not overwrite the saved view', () => {
  const views: WorkspaceTimelineViews = new Map()
  const first = render(<Timeline views={views} />, { wrapper: MemoryRouter })
  scroll(650)
  first.unmount()
  const returning = render(<Timeline views={views} status="loading" />, { wrapper: MemoryRouter })
  expect(views.get(1)?.scrollTop).toBe(650)
  returning.rerender(<Timeline views={views} />, { wrapper: MemoryRouter })
  expect(screen.getByTestId('stream').scrollTop).toBe(650)
})

test('new results keep the reading position, while an explicit submission follows the latest history', () => {
  const views: WorkspaceTimelineViews = new Map()
  const view = render(<Timeline views={views} />, { wrapper: MemoryRouter })
  scroll(650)
  view.rerender(<Timeline views={views} layoutKey="new-result" />)
  expect(screen.getByTestId('stream').scrollTop).toBe(650)
  view.rerender(<Timeline views={views} layoutKey="new-result" submitting />)
  expect(screen.getByTestId('stream').scrollTop).toBe(1500)
})

test('sessions retain independent positions', () => {
  const views: WorkspaceTimelineViews = new Map()
  const view = render(<Timeline views={views} />, { wrapper: MemoryRouter })
  scroll(650)
  view.rerender(<Timeline views={views} threadId={2} />)
  expect(screen.getByTestId('stream').scrollTop).toBe(1500)
  scroll(1100)
  view.rerender(<Timeline views={views} threadId={1} />)
  expect(screen.getByTestId('stream').scrollTop).toBe(650)
  expect(views.get(2)?.scrollTop).toBe(1100)
})

test('late image layout changes preserve the visible history anchor', () => {
  const views: WorkspaceTimelineViews = new Map()
  render(<Timeline views={views} />, { wrapper: MemoryRouter })
  const stream = scroll(650)
  stream.dataset.heightShift = '150'
  act(() => { stream.dispatchEvent(new Event('load')) })
  expect(stream.scrollTop).toBe(800)
  expect(views.get(1)?.anchor).toEqual({ key: '2:message', offset: -150 })
})

test('compact empty guidance starts at the top, then submission follows the latest content', () => {
  const views: WorkspaceTimelineViews = new Map()
  const view = render(<Timeline views={views} startAtTop />, { wrapper: MemoryRouter })
  expect(screen.getByTestId('stream').scrollTop).toBe(0)
  view.rerender(<Timeline views={views} submitting />)
  expect(screen.getByTestId('stream').scrollTop).toBe(1500)
})
