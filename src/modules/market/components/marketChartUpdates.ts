// Lightweight Charts keeps the drag's starting right offset until the gesture
// ends. Replacing data during that gesture changes its base index, so the next
// mouse move jumps by the number of appended bars even after viewport restoration.
export function deferMarketChartUpdatesUntilIdle(container: HTMLElement) {
  const ownerDocument = container.ownerDocument
  const ownerWindow = ownerDocument.defaultView!
  const settleDelayMs = 120
  let interacting = false
  let pressed = false
  let disposed = false
  let settleTimer: number | null = null
  let pendingUpdate: (() => void) | null = null

  const cancelSettle = () => {
    if (settleTimer !== null) ownerWindow.clearTimeout(settleTimer)
    settleTimer = null
  }
  const settle = () => {
    cancelSettle()
    settleTimer = ownerWindow.setTimeout(() => {
      settleTimer = null
      interacting = false
      const update = pendingUpdate
      pendingUpdate = null
      update?.()
    }, settleDelayMs)
  }
  const start = () => {
    cancelSettle()
    pressed = true
    interacting = true
  }
  const startMouse = (event: MouseEvent) => {
    if (event.button === 0) start()
  }
  const end = () => {
    if (!interacting) return
    pressed = false
    // Wait beyond the library's mouseup/touchend handlers. Visible-range events
    // extend this wait while touch momentum is still moving the viewport.
    settle()
  }
  const endMouse = (event: MouseEvent) => {
    if (event.button === 0) end()
  }
  const endTouch = (event: TouchEvent) => {
    if (event.touches.length === 0) end()
  }

  container.addEventListener('mousedown', startMouse, true)
  container.addEventListener('touchstart', start, { capture: true, passive: true })
  ownerDocument.addEventListener('mouseup', endMouse, true)
  ownerDocument.addEventListener('touchend', endTouch, true)
  ownerDocument.addEventListener('touchcancel', endTouch, true)
  ownerWindow.addEventListener('blur', end)

  return {
    hasPendingUpdate: () => pendingUpdate !== null,
    schedule(update: () => void) {
      if (disposed) return
      if (interacting) {
        pendingUpdate = update
      } else {
        update()
      }
    },
    visibleRangeChanged() {
      if (interacting && !pressed) settle()
    },
    dispose() {
      disposed = true
      cancelSettle()
      pendingUpdate = null
      container.removeEventListener('mousedown', startMouse, true)
      container.removeEventListener('touchstart', start, true)
      ownerDocument.removeEventListener('mouseup', endMouse, true)
      ownerDocument.removeEventListener('touchend', endTouch, true)
      ownerDocument.removeEventListener('touchcancel', endTouch, true)
      ownerWindow.removeEventListener('blur', end)
    },
  }
}
