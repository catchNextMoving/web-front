// @vitest-environment jsdom

import { fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { deferMarketChartUpdatesUntilIdle } from '../../src/modules/market/components/marketChartUpdates'

let container: HTMLDivElement
let updates: ReturnType<typeof deferMarketChartUpdatesUntilIdle>

beforeEach(() => {
  vi.useFakeTimers()
  container = document.createElement('div')
  document.body.append(container)
  updates = deferMarketChartUpdatesUntilIdle(container)
})

afterEach(() => {
  updates.dispose()
  container.remove()
  vi.useRealTimers()
})

test('applies idle responses immediately and only the newest response after dragging', () => {
  const initial = vi.fn()
  const first = vi.fn()
  const latest = vi.fn()
  updates.schedule(initial)
  expect(initial).toHaveBeenCalledOnce()
  fireEvent.mouseDown(container, { button: 0 })
  updates.schedule(first)
  updates.schedule(latest)
  vi.advanceTimersByTime(500)
  expect(latest).not.toHaveBeenCalled()
  fireEvent.mouseUp(document, { button: 0 })
  vi.advanceTimersByTime(120)
  expect(first).not.toHaveBeenCalled()
  expect(latest).toHaveBeenCalledOnce()
  expect(updates.hasPendingUpdate()).toBe(false)
})

test('waits for all fingers and subsequent touch momentum before updating', () => {
  const update = vi.fn()
  fireEvent.touchStart(container, { touches: [{ identifier: 1 }, { identifier: 2 }] })
  updates.schedule(update)
  fireEvent.touchEnd(document, { touches: [{ identifier: 2 }] })
  vi.advanceTimersByTime(500)
  expect(update).not.toHaveBeenCalled()
  fireEvent.touchEnd(document, { touches: [] })
  for (let frame = 0; frame < 10; frame += 1) {
    vi.advanceTimersByTime(16)
    updates.visibleRangeChanged()
  }
  expect(update).not.toHaveBeenCalled()
  vi.advanceTimersByTime(120)
  expect(update).toHaveBeenCalledOnce()
})

test('a new press during the settling interval keeps the response queued', () => {
  const update = vi.fn()
  fireEvent.mouseDown(container, { button: 0 })
  updates.schedule(update)
  fireEvent.mouseUp(document, { button: 0 })
  vi.advanceTimersByTime(60)
  fireEvent.mouseDown(container, { button: 0 })
  vi.advanceTimersByTime(500)
  expect(update).not.toHaveBeenCalled()
  fireEvent.mouseUp(document, { button: 0 })
  vi.advanceTimersByTime(120)
  expect(update).toHaveBeenCalledOnce()
})

test.each(['touchcancel', 'blur'])('%s releases pending work', (event) => {
  const update = vi.fn()
  fireEvent.touchStart(container, { touches: [{ identifier: 1 }] })
  updates.schedule(update)
  if (event === 'touchcancel') fireEvent.touchCancel(document, { touches: [] })
  else fireEvent.blur(window)
  vi.advanceTimersByTime(120)
  expect(update).toHaveBeenCalledOnce()
})

test('unmount cancels pending updates and detaches interaction listeners', () => {
  const update = vi.fn()
  fireEvent.mouseDown(container, { button: 0 })
  updates.schedule(update)
  fireEvent.mouseUp(document, { button: 0 })
  updates.dispose()
  vi.advanceTimersByTime(500)
  fireEvent.mouseDown(container, { button: 0 })
  updates.schedule(update)
  expect(update).not.toHaveBeenCalled()
})
