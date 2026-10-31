import type { ReactNode } from 'react'
import type { Translator } from '../../../shared/types'
import { GuestChartSearchContext } from './guestChartSearchContext'
import { useGuestChartSearch } from './useGuestChartSearch'

export function GuestChartSearchProvider({ children, t }: { children: ReactNode; t: Translator }) {
  const search = useGuestChartSearch(t)
  return <GuestChartSearchContext value={search}>{children}</GuestChartSearchContext>
}
