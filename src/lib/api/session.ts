const sessionExpiredEventName = 'catchnexttrading:session-expired'

export function notifySessionExpired() {
  window.dispatchEvent(new Event(sessionExpiredEventName))
}

export function listenSessionExpired(listener: () => void) {
  window.addEventListener(sessionExpiredEventName, listener)

  return () => {
    window.removeEventListener(sessionExpiredEventName, listener)
  }
}
