import { useSyncExternalStore } from 'react'

// Matches the workspace's single-column breakpoint in WorkspacePage.module.css.
const compactWorkspaceQuery = '(max-width: 980px)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia?.(compactWorkspaceQuery)
  media?.addEventListener('change', onChange)
  return () => media?.removeEventListener('change', onChange)
}

export function useCompactWorkspace() {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(compactWorkspaceQuery).matches ?? false, () => false)
}
