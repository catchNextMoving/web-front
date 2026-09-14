// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { HistoricalCaseCarousel } from '../../src/modules/home/components/HistoricalCaseCarousel'
import { RecentCaseCarousel } from '../../src/modules/home/components/RecentCaseCarousel'
import { StoryCaseCarousel } from '../../src/modules/home/components/StoryCaseCarousel'
import { createTranslator } from '../../src/app/i18n'

const t = createTranslator('ko')
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals() })
function setup(reduced = false, content = <HistoricalCaseCarousel t={t} />) {
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }))
  vi.stubGlobal('IntersectionObserver', class {
    callback: (entries: { isIntersecting: boolean }[]) => void
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) { this.callback = callback }
    observe() { this.callback([{ isIntersecting: true }]) }
    disconnect() {}
  })
  render(content)
  const region = screen.getByRole('region')
  const viewport = screen.queryByLabelText(t('home.story.carousel.instructions')) ?? region.firstElementChild as HTMLElement
  Object.defineProperty(viewport, 'clientWidth', { value: 600 })
  Object.assign(viewport, { setPointerCapture: vi.fn(), hasPointerCapture: () => false })
  return { region, viewport }
}
function current(name: string) { expect(screen.getByRole('group').getAttribute('aria-label')).toContain(name) }
function settle() {
  act(() => vi.advanceTimersByTime(650))
  act(() => vi.advanceTimersByTime(40))
}
function pointer(target: HTMLElement, type: string, x: number, y = 100, pointerType = 'mouse') {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 })
  Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true }, pointerType: { value: pointerType } })
  fireEvent(target, event)
}

test('rotates every eight seconds, wraps, and pauses while hovered or focused', () => {
  const { region, viewport } = setup()
  current(t('home.story.jones.name'))
  act(() => vi.advanceTimersByTime(8000))
  current(t('home.story.brandt.name'))
  settle()
  act(() => vi.advanceTimersByTime(8000))
  current(t('home.story.jones.name'))
  settle()
  fireEvent.mouseEnter(region)
  act(() => vi.advanceTimersByTime(16000))
  current(t('home.story.jones.name'))
  fireEvent.mouseLeave(region)
  fireEvent.focus(viewport)
  act(() => vi.advanceTimersByTime(8000))
  current(t('home.story.jones.name'))
  fireEvent.blur(viewport)
  act(() => vi.advanceTimersByTime(8000))
  current(t('home.story.brandt.name'))
})

test.each(['mouse', 'touch'])('%s can swipe both directions; vertical scrolling and cancellation do not switch cards', (type) => {
  const { viewport } = setup()
  pointer(viewport, 'pointerdown', 450, 100, type)
  pointer(viewport, 'pointermove', 200, 105, type)
  pointer(viewport, 'pointerup', 200, 105, type)
  current(t('home.story.brandt.name'))
  settle()
  pointer(viewport, 'pointerdown', 100, 100, type)
  pointer(viewport, 'pointermove', 350, 105, type)
  pointer(viewport, 'pointerup', 350, 105, type)
  current(t('home.story.jones.name'))
  settle()
  pointer(viewport, 'pointerdown', 450, 100, type)
  pointer(viewport, 'pointermove', 440, 250, type)
  pointer(viewport, 'pointerup', 200, 250, type)
  current(t('home.story.jones.name'))
  pointer(viewport, 'pointerdown', 450, 100, type)
  pointer(viewport, 'pointermove', 200, 105, type)
  pointer(viewport, 'pointercancel', 200, 105, type)
  current(t('home.story.jones.name'))
})

test.each(['mouse', 'touch'])('%s keeps moving in either direction across both ends without an animated rewind', (type) => {
  const { viewport } = setup()
  const track = viewport.firstElementChild as HTMLElement
  for (const direction of [-1, 1]) {
    for (let count = 0; count < 4; count++) {
      const before = Number(track.style.transform.match(/-?\d+(?=%)/)?.[0])
      const from = direction === 1 ? 450 : 100
      const to = direction === 1 ? 100 : 450
      pointer(viewport, 'pointerdown', from, 100, type)
      pointer(viewport, 'pointermove', to, 105, type)
      pointer(viewport, 'pointerup', to, 105, type)
      const after = Number(track.style.transform.match(/-?\d+(?=%)/)?.[0])
      expect(after - before).toBe(-direction * 100)
      current(t(count % 2 === 0 ? 'home.story.brandt.name' : 'home.story.jones.name'))
      settle()
      current(t(count % 2 === 0 ? 'home.story.brandt.name' : 'home.story.jones.name'))
    }
  }
})

test('reduced motion disables autoplay while keyboard and navigation buttons still work', () => {
  const { viewport } = setup(true)
  act(() => vi.advanceTimersByTime(24000))
  current(t('home.story.jones.name'))
  fireEvent.keyDown(viewport, { key: 'ArrowRight' })
  current(t('home.story.brandt.name'))
  fireEvent.keyDown(viewport, { key: 'ArrowLeft' })
  current(t('home.story.jones.name'))
  fireEvent.click(screen.getByRole('button', { name: t('home.story.brandt.name'), exact: true }))
  current(t('home.story.brandt.name'))
})

test('one recent pair shows both real charts once without phantom slides or navigation', () => {
  const { viewport } = setup(false, <RecentCaseCarousel t={t} />)
  expect(screen.getAllByRole('img')).toHaveLength(2)
  expect(screen.getAllByRole('group')).toHaveLength(1)
  expect(screen.queryByRole('button')).toBeNull()
  const before = viewport.firstElementChild?.getAttribute('style')
  act(() => vi.advanceTimersByTime(24000))
  pointer(viewport, 'pointerdown', 450)
  pointer(viewport, 'pointermove', 100)
  pointer(viewport, 'pointerup', 100)
  expect(viewport.firstElementChild?.getAttribute('style')).toBe(before)
  expect(screen.getByText('01 / 01')).toBeTruthy()
})

test('additional pairs support direct selection and wrap in either direction', () => {
  const items = ['Pair A', 'Pair B', 'Pair C'].map((label) => ({ id: label, label, content: <p>{label}</p> }))
  const { viewport } = setup(false, <StoryCaseCarousel t={t} label="Comparison pairs" items={items} slideClassName="pair" />)
  fireEvent.keyDown(viewport, { key: 'ArrowLeft' })
  current('Pair C')
  settle()
  fireEvent.keyDown(viewport, { key: 'ArrowRight' })
  current('Pair A')
  settle()
  fireEvent.click(screen.getByRole('button', { name: 'Pair C' }))
  current('Pair C')
  settle()
  expect(screen.getByText('03 / 03')).toBeTruthy()
})
