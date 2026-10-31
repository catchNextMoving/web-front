import { createContext, useContext } from 'react'
import type { useGuestChartSearch } from './useGuestChartSearch'

export const GuestChartSearchContext = createContext<ReturnType<typeof useGuestChartSearch> | null>(null)

export function useGuestChartSearchState() {
  const search = useContext(GuestChartSearchContext)
  if (!search) throw new Error('Guest chart search requires GuestChartSearchProvider')
  return search
}
