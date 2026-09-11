export type WorkspaceTimelineView = {
  anchor: { key: string; offset: number } | null
  atBottom: boolean
  details: Record<string, boolean>
  scrollTop: number
}

// Owned by the application-level workspace flow, so route unmounts do not
// discard the view. No messages or images are copied into this UI state.
export type WorkspaceTimelineViews = Map<number, WorkspaceTimelineView>
