import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import type { Translator } from '../../../shared/types'
import styles from './HomeLandingStory.module.css'

const INTERVAL = 8000
// Neighbouring copies let either edge move in the requested direction.
const wrap = (position: number, count: number) => count > 1 ? ((position - 1) % count + count) % count + 1 : 0

export type StoryCase = { id: string; label: string; content: ReactNode }
type StoryCaseCarouselProps = { t: Translator; label: string; items: readonly StoryCase[]; slideClassName: string }
type SlideMotion = { position: number; phase: 'idle' | 'moving' | 'resetting' }

export function StoryCaseCarousel({ t, label, items, slideClassName }: StoryCaseCarouselProps) {
  const count = items.length
  const multiple = count > 1
  const slots = multiple ? [count - 1, ...items.map((_, index) => index), 0] : items.map((_, index) => index)
  const [motion, setMotion] = useState<SlideMotion>({ position: multiple ? 1 : 0, phase: 'idle' })
  const active = multiple ? wrap(motion.position, count) - 1 : 0
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [visible, setVisible] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [offset, setOffset] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const gesture = useRef<{ id: number; x: number; y: number; horizontal: boolean } | null>(null)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(media.matches)
    update()
    media.addEventListener?.('change', update)
    return () => media.removeEventListener?.('change', update)
  }, [])

  useEffect(() => {
    if (!root.current) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 })
    observer.observe(root.current)
    return () => observer.disconnect()
  }, [])

  const move = useCallback((direction: number) => {
    setMotion((current) => {
      if (!multiple || current.phase !== 'idle') return current
      const position = current.position + direction
      return reducedMotion ? { position: wrap(position, count), phase: 'idle' } : { position, phase: 'moving' }
    })
  }, [reducedMotion, count, multiple])

  const finishMotion = useCallback(() => {
    setMotion((current) => current.phase === 'moving'
      ? { position: wrap(current.position, count), phase: 'resetting' }
      : current)
  }, [count])

  useEffect(() => {
    if (motion.phase === 'moving') {
      // Also settle if a resize, hidden tab, or motion preference cancels the transition.
      const timer = window.setTimeout(finishMotion, 650)
      return () => window.clearTimeout(timer)
    }
    if (motion.phase === 'resetting') {
      let secondFrame = 0
      const firstFrame = window.requestAnimationFrame(() => {
        secondFrame = window.requestAnimationFrame(() => {
          setMotion((current) => ({ ...current, phase: 'idle' }))
        })
      })
      return () => {
        window.cancelAnimationFrame(firstFrame)
        window.cancelAnimationFrame(secondFrame)
      }
    }
  }, [motion.phase, finishMotion])

  const rotating = multiple && !hovered && !focused && !dragging && visible && !reducedMotion && motion.phase === 'idle'
  useEffect(() => {
    if (!rotating) return
    const timer = window.setInterval(() => {
      if (!document.hidden) move(1)
    }, INTERVAL)
    return () => window.clearInterval(timer)
  }, [rotating, active, move])

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!multiple || motion.phase !== 'idle' || !event.isPrimary || event.button !== 0 || (event.target as HTMLElement).closest('a, button')) return
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false }
    setDragging(true)
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const start = gesture.current
    if (!start || start.id !== event.pointerId) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!start.horizontal && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
      finishDrag(event, true)
      return
    }
    if (Math.abs(dx) > 10) start.horizontal = true
    if (start.horizontal) setOffset(Math.max(-event.currentTarget.clientWidth * .7, Math.min(event.currentTarget.clientWidth * .7, dx)))
  }
  const finishDrag = (event: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const start = gesture.current
    if (!start || start.id !== event.pointerId) return
    const dx = event.clientX - start.x
    const threshold = Math.min(100, event.currentTarget.clientWidth * .18)
    if (!cancelled && start.horizontal && Math.abs(dx) > threshold) move(dx < 0 ? 1 : -1)
    gesture.current = null
    setDragging(false)
    setOffset(0)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }

  return (
    <div ref={root} className={styles.caseCarousel} role="region" aria-roledescription={t('home.story.carousel.role')} aria-label={label}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
      <div className={`${styles.caseViewport} ${!multiple ? styles.caseStatic : ''}`} tabIndex={multiple ? 0 : undefined} aria-label={multiple ? t('home.story.carousel.instructions') : undefined}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault()
            move(event.key === 'ArrowRight' ? 1 : -1)
          }
        }}
        onPointerDown={startDrag} onPointerMove={drag} onPointerUp={(event) => finishDrag(event)}
        onPointerCancel={(event) => finishDrag(event, true)} onLostPointerCapture={(event) => finishDrag(event, true)}>
        <div className={`${styles.caseTrack} ${dragging || motion.phase === 'resetting' ? styles.caseDragging : ''}`} style={{ transform: `translateX(calc(${-motion.position * 100}% + ${offset}px))` }} aria-live={rotating ? 'off' : 'polite'}
          onTransitionEnd={(event) => { if (event.target === event.currentTarget && event.propertyName === 'transform') finishMotion() }}>
          {slots.map((index, slot) => {
            const item = items[index]
            return (
              <article key={`${item.id}-${slot}`} className={slideClassName} role="group" aria-roledescription={t('home.story.carousel.slide')}
                aria-label={`${index + 1} / ${count} · ${item.label}`} aria-hidden={motion.position !== slot} inert={motion.position !== slot}>
                {item.content}
              </article>
            )
          })}
        </div>
      </div>
      <div className={styles.carouselControls}>
        <div className={styles.carouselPages}>
          {multiple && items.map((item, index) => <button key={item.id} type="button" className={styles.carouselDot} aria-label={item.label} aria-current={active === index ? 'true' : undefined} onClick={() => { if (index !== active) move(index - active) }}><span /></button>)}
          <span className={styles.carouselCount} aria-hidden="true">{String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span>
        </div>
      </div>
    </div>
  )
}
