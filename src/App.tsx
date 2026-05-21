import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import './App.css'
import styles from './App.module.css'
import { AppRoutes } from './AppRoutes'
import {
  ToastViewport,
  type ToastMessage,
} from './components/ToastViewport'
import { useAuthFlow } from './features/auth/useAuthFlow'
import { useChartSearchFlow } from './features/search/useChartSearchFlow'
import { createTranslator, type Locale } from './i18n/messages'
import { initializeAnalytics, trackPageView } from './lib/analytics'
import { PhoneVerificationPromptModal } from './components/PhoneVerificationPromptModal'
import { pageFromPath, pathFromPage } from './routes'
import type { Page } from './types'

function App() {
  const location = useLocation()
  const routerNavigate = useNavigate()
  const [locale, setLocale] = useState<Locale>('ko')
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const t = useMemo(() => createTranslator(locale), [locale])
  const page = pageFromPath(location.pathname)

  const showToast = useCallback((message: string, tone: ToastMessage['tone'] = 'info') => {
    setToast({
      id: Date.now(),
      message,
      tone,
    })
  }, [])

  useEffect(() => {
    initializeAnalytics()
  }, [])

  useEffect(() => {
    trackPageView(`${location.pathname}${location.search}`, document.title)
  }, [location.pathname, location.search])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [location.pathname, location.search])

  function navigate(nextPage: Page) {
    const nextPath = pathFromPage(nextPage)
    routerNavigate(nextPath)
  }

  const {
    authUser,
    dismissPhoneVerificationPrompt,
    handleGoogleLogin,
    handleLogout,
    handleStartPhoneVerification,
    showPhoneVerificationPrompt,
  } = useAuthFlow({
    page,
    routerNavigate,
    showToast,
    t,
  })
  const chartSearch = useChartSearchFlow({
    locale,
    onNavigateWorkspace: () => navigate('workspace'),
  })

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
      <AppRoutes
        canSearch={chartSearch.canSearch}
        file={chartSearch.selectedFile}
        history={chartSearch.searchHistory}
        lastPrompt={chartSearch.lastPrompt}
        locale={locale}
        onDrop={chartSearch.handleDrop}
        onFileChange={chartSearch.handleFileChange}
        onGoogleLogin={handleGoogleLogin}
        onHistorySelect={chartSearch.handleHistorySelect}
        onLocaleChange={setLocale}
        onLogout={handleLogout}
        onNavigate={navigate}
        onPromptChange={chartSearch.setSearchPrompt}
        onRemoveFile={chartSearch.clearFile}
        onSearch={chartSearch.handleSearch}
        onStartPhoneVerification={handleStartPhoneVerification}
        onSubmit={chartSearch.handleComposerSubmit}
        previewUrl={chartSearch.previewUrl}
        prompt={chartSearch.searchPrompt}
        response={chartSearch.response}
        selectedResult={chartSearch.selectedResult}
        selectedResultId={chartSearch.selectedResultId}
        setSelectedResultId={chartSearch.setSelectedResultId}
        status={chartSearch.status}
        t={t}
        user={authUser}
      />
    </main>
  )
}

export default App
