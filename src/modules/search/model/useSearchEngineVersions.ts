import { useCallback, useEffect, useState } from 'react'
import { fetchSearchEngineVersions } from '../api/chartSearch.ts'
import type {
  SearchEngineVersion,
  SearchEngineVersionCatalog,
  SearchEngineVersionLoadStatus,
} from './searchPreferences.ts'

export function useSearchEngineVersions({ enabled }: { enabled: boolean }) {
  const [catalog, setCatalog] = useState<SearchEngineVersionCatalog | null>(null)
  const [selectedVersion, setSelectedVersion] = useState<SearchEngineVersion | null>(null)
  const [status, setStatus] = useState<SearchEngineVersionLoadStatus>('idle')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!enabled) return

    let active = true
    const timeoutId = window.setTimeout(() => {
      setStatus('loading')
      void fetchSearchEngineVersions()
        .then((nextCatalog) => {
          if (!active) return
          setCatalog(nextCatalog)
          setSelectedVersion(defaultSelectableVersion(nextCatalog))
          setStatus('success')
        })
        .catch(() => {
          if (!active) return
          setCatalog(null)
          setSelectedVersion(null)
          setStatus('error')
        })
    }, 0)

    return () => {
      active = false
      window.clearTimeout(timeoutId)
    }
  }, [enabled, reloadKey])

  const selectVersion = useCallback((version: SearchEngineVersion) => {
    setSelectedVersion((currentVersion) => {
      const isSelectable = catalog?.versions.some((option) => (
        option.version === version && option.selectable
      ))
      return isSelectable ? version : currentVersion
    })
  }, [catalog])

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  const resetToDefault = useCallback(() => {
    setSelectedVersion(catalog ? defaultSelectableVersion(catalog) : null)
  }, [catalog])

  return {
    catalog,
    reload,
    resetToDefault,
    selectedVersion,
    selectVersion,
    status: enabled ? status : 'idle' as SearchEngineVersionLoadStatus,
  }
}

function defaultSelectableVersion(catalog: SearchEngineVersionCatalog) {
  const defaultOption = catalog.versions.find(({ version }) => version === catalog.defaultVersion)
  if (defaultOption?.selectable) return defaultOption.version
  return catalog.versions.find(({ selectable }) => selectable)?.version ?? null
}
