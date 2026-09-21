import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  adminUsersClient,
  type AdminJournalEntitlement,
  type AdminUserPage,
  type UpdateAdminJournalEntitlementInput,
} from '../api/adminUsers.ts'

type LoadState<T, TKey> = { data: T | null; error: boolean; key: TKey }

type SaveState = {
  status: 'error' | 'idle' | 'saved' | 'saving'
  userId: number | null
}

export function useAdminUsers(query: string, page: number) {
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<LoadState<AdminUserPage, string>>({ data: null, error: false, key: '' })
  const requestKey = useMemo(() => `${query.trim()}|${page}|${revision}`, [page, query, revision])

  useEffect(() => {
    const controller = new AbortController()
    void adminUsersClient.getUsers({ query, page, size: 20 }, controller.signal)
      .then((data) => setState({ data, error: false, key: requestKey }))
      .catch((error: unknown) => {
        if (!isAbort(error)) setState({ data: null, error: true, key: requestKey })
      })
    return () => controller.abort()
  }, [page, query, requestKey])

  const isCurrent = state.key === requestKey
  return {
    data: isCurrent ? state.data : null,
    error: isCurrent && state.error,
    loading: !isCurrent,
    reload: useCallback(() => setRevision((value) => value + 1), []),
  }
}

export function useAdminJournalEntitlement(userId: number | null) {
  const [state, setState] = useState<LoadState<AdminJournalEntitlement, number | null>>({
    data: null,
    error: false,
    key: null,
  })
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle', userId: null })

  useEffect(() => {
    if (userId === null) return
    const controller = new AbortController()
    void adminUsersClient.getEntitlement(userId, controller.signal)
      .then((data) => setState({ data, error: false, key: userId }))
      .catch((error: unknown) => {
        if (!isAbort(error)) setState({ data: null, error: true, key: userId })
      })
    return () => controller.abort()
  }, [userId])

  const save = useCallback(async (input: UpdateAdminJournalEntitlementInput) => {
    if (userId === null || (saveState.userId === userId && saveState.status === 'saving')) return false
    setSaveState({ status: 'saving', userId })
    try {
      const data = await adminUsersClient.updateEntitlement(userId, input)
      setState({ data, error: false, key: userId })
      setSaveState({ status: 'saved', userId })
      return true
    } catch {
      setSaveState({ status: 'error', userId })
      return false
    }
  }, [saveState.status, saveState.userId, userId])

  const isCurrent = state.key === userId
  const saveStatus = saveState.userId === userId ? saveState.status : 'idle'
  return {
    data: isCurrent ? state.data : null,
    error: isCurrent && state.error,
    loading: userId !== null && !isCurrent,
    save,
    saveError: saveStatus === 'error',
    saved: saveStatus === 'saved',
    saving: saveStatus === 'saving',
  }
}

function isAbort(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError'
}
