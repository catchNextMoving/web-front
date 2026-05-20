import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import './App.css'
import styles from './App.module.css'
import {
  ToastViewport,
  type ToastMessage,
} from './components/ToastViewport'
import { createTranslator, type Locale } from './i18n/messages'
import {
  getCurrentUser,
  getGoogleLoginUrl,
  logout,
  startPhoneVerification,
  type AuthUser,
} from './lib/api/auth'
import {
  searchSimilarChartPatterns,
  type ChartSearchResponse,
  type SearchStatus,
} from './lib/api/search'
import { initializeAnalytics, pushAnalyticsEvent, trackPageView } from './lib/analytics'
import { PhoneVerificationPromptModal } from './components/PhoneVerificationPromptModal'
import { AccountPage } from './pages/AccountPage'
import { HomePage } from './pages/HomePage'
import { LegalPage } from './pages/LegalPage'
import { MarketChartPage } from './pages/MarketChartPage'
import { WorkspacePage } from './pages/WorkspacePage'
import type { Page, SearchHistoryItem, Translator } from './types'

function pageFromPath(pathname: string): Page {
  if (pathname === '/account') {
    return 'account'
  }

  if (pathname === '/workspace') {
    return 'workspace'
  }

  if (pathname === '/charts') {
    return 'marketChart'
  }

  if (pathname === '/legal') {
    return 'legal'
  }

  if (pathname === '/terms') {
    return 'terms'
  }

  if (pathname === '/privacy') {
    return 'privacy'
  }

  if (pathname === '/refund-policy') {
    return 'refundPolicy'
  }

  if (pathname === '/auth/callback') {
    return 'authCallback'
  }

  return 'home'
}

function pathFromPage(page: Page) {
  if (page === 'account') {
    return '/account'
  }

  if (page === 'workspace') {
    return '/workspace'
  }

  if (page === 'marketChart') {
    return '/charts'
  }

  if (page === 'legal') {
    return '/legal'
  }

  if (page === 'terms') {
    return '/terms'
  }

  if (page === 'privacy') {
    return '/privacy'
  }

  if (page === 'refundPolicy') {
    return '/refund-policy'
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
  const [showPhoneVerificationPrompt, setShowPhoneVerificationPrompt] = useState(false)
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
    initializeAnalytics()
  }, [])

  useEffect(() => {
    trackPageView(`${window.location.pathname}${window.location.search}`, document.title)
  }, [page])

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
          pushAnalyticsEvent('login_complete', {
            identity_verified: Boolean(user.identityVerified),
            method: user.provider,
            user_status: user.status ?? 'unknown',
          })
          if (shouldShowPhoneVerificationPrompt(user)) {
            pushAnalyticsEvent('phone_verification_prompt_shown', {
              source: 'auth_callback',
            })
            setShowPhoneVerificationPrompt(true)
          }
        } else {
          pushAnalyticsEvent('login_failed', {
            reason: 'empty_user',
          })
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
        pushAnalyticsEvent('login_failed', {
          reason: 'current_user_request_failed',
        })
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
    pushAnalyticsEvent('chart_image_selected', {
      file_size_bucket: fileSizeBucket(file.size),
      file_type: file.type || 'unknown',
    })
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
    pushAnalyticsEvent('chart_search_start', {
      file_size_bucket: fileSizeBucket(file.size),
      file_type: file.type || 'unknown',
      has_prompt: nextPrompt.length > 0,
    })

    try {
      const result = await searchSimilarChartPatterns({ image: file })
      pushAnalyticsEvent('chart_search_success', {
        result_count: result.results.length,
        top_similarity: result.results[0]?.similarity ?? null,
      })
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
      pushAnalyticsEvent('chart_search_failure', {
        reason: 'request_failed',
      })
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
    pushAnalyticsEvent('chart_history_select', {
      result_count: item.resultCount,
    })
    setResponse(item.response)
    setSelectedResultId(item.response.results[0]?.id ?? null)
    setLastPrompt(item.title)
    setStatus('success')
  }

  function handleGoogleLogin() {
    try {
      pushAnalyticsEvent('login_start', {
        method: 'google',
      })
      window.location.assign(getGoogleLoginUrl())
    } catch {
      pushAnalyticsEvent('login_failed', {
        reason: 'redirect_failed',
      })
      showToast(t('auth.loginFailed'), 'error')
    }
  }

  async function handleLogout() {
    try {
      await logout()
      pushAnalyticsEvent('logout_complete')
      setAuthUser(null)
      setShowPhoneVerificationPrompt(false)
    } catch {
      showToast(t('auth.logoutFailed'), 'error')
    }
  }

  function dismissPhoneVerificationPrompt() {
    if (authUser) {
      markPhoneVerificationPromptSeen(authUser.id)
    }
    pushAnalyticsEvent('phone_verification_prompt_dismissed')
    setShowPhoneVerificationPrompt(false)
  }

  async function handleStartPhoneVerification() {
    if (authUser) {
      markPhoneVerificationPromptSeen(authUser.id)
    }
    setShowPhoneVerificationPrompt(false)
    pushAnalyticsEvent('phone_verification_start', {
      source: 'prompt_or_account',
    })

    try {
      const result = await startPhoneVerification()

      if (result.redirectUrl) {
        window.location.assign(result.redirectUrl)
        return
      }

      showToast('본인인증 요청을 시작했습니다. 인증창 연동은 백엔드 응답이 확정되면 바로 연결됩니다.', 'info')
    } catch {
      showToast('본인인증을 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'error')
    }
  }

  const canSearch = Boolean(selectedFile) && status !== 'loading'

  return (
    <main className={styles.page}>
      <ToastViewport onClose={() => setToast(null)} toast={toast} />
      {showPhoneVerificationPrompt && authUser ? (
        <PhoneVerificationPromptModal
          onClose={dismissPhoneVerificationPrompt}
          onStart={handleStartPhoneVerification}
          userName={authUser.name}
        />
      ) : null}
      {page === 'authCallback' ? (
        <AuthCallbackPage t={t} />
      ) : page === 'account' ? (
        <AccountPage
          locale={locale}
          onGoogleLogin={handleGoogleLogin}
          onLocaleChange={setLocale}
          onLogout={handleLogout}
          onNavigate={navigate}
          onStartPhoneVerification={handleStartPhoneVerification}
          t={t}
          user={authUser}
        />
      ) : page === 'legal' || page === 'terms' || page === 'privacy' || page === 'refundPolicy' ? (
        <LegalPage
          activePage={page}
          locale={locale}
          onGoogleLogin={handleGoogleLogin}
          onLocaleChange={setLocale}
          onLogout={handleLogout}
          onNavigate={navigate}
          t={t}
          user={authUser}
        />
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
      ) : page === 'marketChart' ? (
        <MarketChartPage
          locale={locale}
          onGoogleLogin={handleGoogleLogin}
          onLocaleChange={setLocale}
          onLogout={handleLogout}
          onNavigate={navigate}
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

function phoneVerificationPromptKey(userId: string) {
  return `catchnexttrading:phone-verification-prompt-seen:${userId}`
}

function shouldShowPhoneVerificationPrompt(user: AuthUser) {
  return !user.identityVerified && !window.localStorage.getItem(phoneVerificationPromptKey(user.id))
}

function markPhoneVerificationPromptSeen(userId: string) {
  window.localStorage.setItem(phoneVerificationPromptKey(userId), 'true')
}

function fileSizeBucket(size: number) {
  if (size < 1024 * 1024) {
    return 'under_1mb'
  }

  if (size < 4 * 1024 * 1024) {
    return '1mb_to_4mb'
  }

  if (size < 8 * 1024 * 1024) {
    return '4mb_to_8mb'
  }

  return 'over_8mb'
}

function AuthCallbackPage({ t }: { t: Translator }) {
  return (
    <section className={styles.authCallbackPage}>
      <div className={styles.authCallbackCard}>
        <img alt="" src="/catchnexttrading_logo.png" />
        <p>{t('auth.callbackLoading')}</p>
      </div>
    </section>
  )
}

export default App
