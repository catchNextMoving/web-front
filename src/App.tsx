import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import './App.css'
import {
  ToastViewport,
  type ToastMessage,
} from './components/ToastViewport'
import { createTranslator, type Locale } from './i18n/messages'
import {
  getCurrentUser,
  getGoogleLoginUrl,
  logout,
  type AuthUser,
} from './lib/api/auth'
import {
  searchSimilarChartPatterns,
  type ChartSearchResponse,
  type SearchStatus,
} from './lib/api/search'
import { HomePage } from './pages/HomePage'
import { WorkspacePage } from './pages/WorkspacePage'
import type { Page, SearchHistoryItem, Translator } from './types'

function pageFromPath(pathname: string): Page {
  if (pathname === '/workspace') {
    return 'workspace'
  }

  if (pathname === '/auth/callback') {
    return 'authCallback'
  }

  return 'home'
}

function pathFromPage(page: Page) {
  if (page === 'workspace') {
    return '/workspace'
  }

  if (page === 'authCallback') {
    return '/auth/callback'
  }

  return '/'
}

function App() {
  const [locale, setLocale] = useState<Locale>('ko')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [status, setStatus] = useState<SearchStatus>('idle')
  const [response, setResponse] = useState<ChartSearchResponse | null>(null)
  const [selectedResultId, setSelectedResultId] = useState<string | null>(null)
  const [searchPrompt, setSearchPrompt] = useState('')
  const [lastPrompt, setLastPrompt] = useState('')
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([])
  const [authUser, setAuthUser] = useState<AuthUser | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [page, setPage] = useState<Page>(() => pageFromPath(window.location.pathname))
  const previewUrlRef = useRef<string | null>(null)

  const t = useMemo(() => createTranslator(locale), [locale])

  const showToast = useCallback((message: string, tone: ToastMessage['tone'] = 'info') => {
    setToast({
      id: Date.now(),
      message,
      tone,
    })
  }, [])

  const selectedResult = useMemo(() => {
    return (
      response?.results.find((result) => result.id === selectedResultId) ??
      response?.results[0] ??
      null
    )
  }, [response, selectedResultId])

  useEffect(() => {
    let isMounted = true

    if (pageFromPath(window.location.pathname) !== 'authCallback') {
      getCurrentUser()
        .then((user) => {
          if (isMounted) {
            setAuthUser(user)
          }
        })
        .catch(() => {
          if (isMounted) {
            setAuthUser(null)
          }
        })
    }

    return () => {
      isMounted = false
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    }
  }, [])

  useEffect(() => {
    function handlePopState() {
      setPage(pageFromPath(window.location.pathname))
    }

    window.addEventListener('popstate', handlePopState)

    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    if (page !== 'authCallback') {
      return
    }

    let isMounted = true

    getCurrentUser()
      .then((user) => {
        if (!isMounted) {
          return
        }

        if (user) {
          setAuthUser(user)
        } else {
          showToast(t('auth.loginFailed'), 'error')
        }

        window.history.replaceState(null, '', '/')
        setPage('home')
        window.scrollTo({ top: 0 })
      })
      .catch(() => {
        if (!isMounted) {
          return
        }

        showToast(t('auth.loginFailed'), 'error')
        window.history.replaceState(null, '', '/')
        setPage('home')
        window.scrollTo({ top: 0 })
      })

    return () => {
      isMounted = false
    }
  }, [page, showToast, t])

  function navigate(nextPage: Page) {
    const nextPath = pathFromPage(nextPage)
    window.history.pushState(null, '', nextPath)
    setPage(nextPage)
    window.scrollTo({ top: 0 })
  }

  function applyFile(file: File | undefined) {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }

    if (!file) {
      setSelectedFile(null)
      setPreviewUrl(null)
      setStatus('idle')
      setResponse(null)
      setSelectedResultId(null)
      return
    }

    const nextPreviewUrl = URL.createObjectURL(file)
    previewUrlRef.current = nextPreviewUrl
    setSelectedFile(file)
    setPreviewUrl(nextPreviewUrl)
    setStatus('idle')
    setResponse(null)
    setSelectedResultId(null)
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    applyFile(event.target.files?.[0])
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    applyFile(event.dataTransfer.files[0])
  }

  async function runSearch(file: File | null, prompt: string) {
    if (!file) {
      return
    }

    const nextPrompt = prompt.trim()
    setStatus('loading')
    setLastPrompt(nextPrompt)

    try {
      const result = await searchSimilarChartPatterns({ image: file })
      setResponse(result)
      setSelectedResultId(result.results[0]?.id ?? null)
      setSearchHistory((items) => [
        {
          id: `${Date.now()}`,
          title: nextPrompt || file.name,
          fileName: file.name,
          createdAt: new Intl.DateTimeFormat(locale, {
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            month: 'short',
          }).format(new Date()),
          resultCount: result.results.length,
          response: result,
        },
        ...items,
      ])
      setStatus('success')
    } catch {
      setStatus('error')
    }
  }

  function handleSearch() {
    navigate('workspace')
    void runSearch(selectedFile, searchPrompt)
  }

  function handleComposerSubmit() {
    void runSearch(selectedFile, searchPrompt)
    setSearchPrompt('')
  }

  function handleHistorySelect(item: SearchHistoryItem) {
    setResponse(item.response)
    setSelectedResultId(item.response.results[0]?.id ?? null)
    setLastPrompt(item.title)
    setStatus('success')
  }

  function handleGoogleLogin() {
    try {
      window.location.assign(getGoogleLoginUrl())
    } catch {
      showToast(t('auth.loginFailed'), 'error')
    }
  }

  async function handleLogout() {
    try {
      await logout()
      setAuthUser(null)
    } catch {
      showToast(t('auth.logoutFailed'), 'error')
    }
  }

  const canSearch = Boolean(selectedFile) && status !== 'loading'

  return (
    <main className={`app-page locale-${locale}`}>
      <ToastViewport onClose={() => setToast(null)} toast={toast} />
      {page === 'authCallback' ? (
        <AuthCallbackPage t={t} />
      ) : page === 'home' ? (
        <HomePage
          canSearch={canSearch}
          file={selectedFile}
          locale={locale}
          onDrop={handleDrop}
          onFileChange={handleFileChange}
          onGoogleLogin={handleGoogleLogin}
          onLocaleChange={setLocale}
          onLogout={handleLogout}
          onNavigate={navigate}
          onRemoveFile={() => applyFile(undefined)}
          onSearch={handleSearch}
          previewUrl={previewUrl}
          status={status}
          t={t}
          user={authUser}
        />
      ) : (
        <WorkspacePage
          file={selectedFile}
          history={searchHistory}
          lastPrompt={lastPrompt}
          onFileChange={handleFileChange}
          onHistorySelect={handleHistorySelect}
          onNavigateHome={() => navigate('home')}
          onPromptChange={setSearchPrompt}
          onSubmit={handleComposerSubmit}
          prompt={searchPrompt}
          response={response}
          selectedResult={selectedResult}
          selectedResultId={selectedResultId}
          setSelectedResultId={setSelectedResultId}
          status={status}
          t={t}
        />
      )}
    </main>
  )
}

function AuthCallbackPage({ t }: { t: Translator }) {
  return (
    <section className="auth-callback-page">
      <div className="auth-callback-card">
        <img alt="" src="/catchnextmoving_logo.png" />
        <p>{t('auth.callbackLoading')}</p>
      </div>
    </section>
  )
}

export default App
