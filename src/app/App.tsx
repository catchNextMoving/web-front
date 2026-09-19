import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import './App.css'
import styles from './App.module.css'
import { AppRoutes } from './AppRoutes'
import {
  ToastViewport,
  type ToastMessage,
} from '../shared/ui/ToastViewport'
import { useApplicationSession } from './useApplicationSession'
import { useWorkspaceSearchFlow } from '../modules/workspace/hooks'
import { createTranslator, type Locale } from './i18n'
import { initializeAnalytics, trackPageView } from '../shared/lib/analytics'
import { PhoneVerificationPromptModal } from '../modules/identity/ui'
import { pageFromPath, pathFromPage } from './routes'
import type { Page } from '../shared/types'

function App() {
  const location = useLocation()
  const routerNavigate = useNavigate()
  const [locale, setLocale] = useState<Locale>('ko')
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const t = useMemo(() => createTranslator(locale), [locale])
  const page = pageFromPath(location.pathname)
  const onAuthCallbackComplete = useCallback(() => {
    routerNavigate('/', { replace: true })
  }, [routerNavigate])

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
    handleLogout: handleAuthLogout,
    handleStartPhoneVerification,
    refreshCurrentUser,
    showPhoneVerificationPrompt,
    updateCurrentUserProfile,
  } = useApplicationSession({
    isAuthCallback: page === 'authCallback',
    onAuthCallbackComplete,
    showToast,
    t,
  })
  const chartSearch = useWorkspaceSearchFlow({
    isAdmin: authUser?.role?.toLowerCase() === 'admin',
    isAuthenticated: Boolean(authUser),
    onFileRejected: (reason) => {
      showToast(
        t(reason === 'invalidType' ? 'upload.errorInvalidType' : 'upload.errorFileTooLarge'),
        'error',
      )
    },
    onQuestionLimitExceeded: () => showToast(t('workspace.questionLimitExceeded'), 'info'),
    onThreadLimitExceeded: () => showToast(t('workspace.threadLimitExceeded'), 'info'),
    onNavigateWorkspace: () => navigate('workspace'),
    page,
  })

  function handleLogout() {
    void handleAuthLogout({
      beforeRequest: chartSearch.suspendRealtimeForLogout,
      onFailure: chartSearch.resumeRealtimeAfterLogoutFailure,
    })
  }

  function requireAuth() {
    if (authUser) {
      return true
    }

    showToast(t('auth.loginRequired'), 'info')
    return false
  }

  function handleProtectedSearch() {
    if (!requireAuth()) {
      return
    }

    chartSearch.handleSearch()
  }

  function handleProtectedSubmit() {
    if (!requireAuth()) {
      return
    }

    chartSearch.handleComposerSubmit()
  }

  return (
    <main className={styles.page}>
      <ToastViewport onClose={() => setToast(null)} toast={toast} />
      {showPhoneVerificationPrompt && authUser ? (
        <PhoneVerificationPromptModal
          onClose={dismissPhoneVerificationPrompt}
          onStart={handleStartPhoneVerification}
          t={t}
          userName={authUser.nickname ?? authUser.name}
        />
      ) : null}
      <AppRoutes
        chrome={{
          locale,
          onGoogleLogin: handleGoogleLogin,
          onLocaleChange: setLocale,
          onLogout: handleLogout,
          onWorkspaceClick: requireAuth,
          t,
          user: authUser,
        }}
        homeSearch={{
          canSearch: chartSearch.canSearch,
          file: chartSearch.selectedFile,
          onDrop: chartSearch.handleDrop,
          onFileChange: chartSearch.handleFileChange,
          onRemoveFile: chartSearch.clearFile,
          onSearch: handleProtectedSearch,
          previewUrl: chartSearch.previewUrl,
          sendStatus: chartSearch.sendStatus,
        }}
        onNavigate={navigate}
        onAuthUserRefresh={async () => {
          await refreshCurrentUser()
        }}
        onProfileUpdate={updateCurrentUserProfile}
        showToast={showToast}
        workspace={{
          canSubmit: chartSearch.canSubmit,
          deletingThreadIds: chartSearch.deletingThreadIds,
          file: chartSearch.selectedFile,
          isFileAttaching: chartSearch.isFileAttaching,
          isResponsePending: chartSearch.isResponsePending,
          messageListErrorMessage: chartSearch.messageListErrorMessage,
          messageListStatus: chartSearch.messageListStatus,
          messages: chartSearch.messages,
          onDrop: chartSearch.handleDrop,
          onFileChange: chartSearch.handleFileChange,
          onPaste: chartSearch.handlePaste,
          onRemoveFile: chartSearch.clearFile,
          onNewAnalysis: chartSearch.handleNewAnalysis,
          onPromptChange: chartSearch.setSearchPrompt,
          onSubmit: handleProtectedSubmit,
          onThreadDelete: chartSearch.handleThreadDelete,
          onThreadRename: chartSearch.handleThreadRename,
          onThreadSelect: chartSearch.handleThreadSelect,
          previewUrl: chartSearch.previewUrl,
          prompt: chartSearch.searchPrompt,
          realtimeFallbackReason: chartSearch.streamFallbackReason,
          searchEngineVersions: authUser?.role?.toLowerCase() === 'admin' ? {
            catalog: chartSearch.searchEngineVersionCatalog,
            onReload: chartSearch.reloadSearchEngineVersions,
            onSelect: chartSearch.setSearchEngineVersion,
            selectedVersion: chartSearch.searchEngineVersion,
            status: chartSearch.searchEngineVersionStatus,
          } : undefined,
          searchPreferences: chartSearch.searchPreferences,
          searchRateLimitRemainingSeconds: chartSearch.searchRateLimitRemainingSeconds,
          selectedThreadId: chartSearch.selectedThreadId,
          sendErrorMessage: chartSearch.sendErrorMessage,
          sendStatus: chartSearch.sendStatus,
          setSearchPreferences: chartSearch.setSearchPreferences,
          threadListErrorMessage: chartSearch.threadListErrorMessage,
          threadListStatus: chartSearch.threadListStatus,
          threads: chartSearch.threads,
          timelineViews: chartSearch.timelineViews,
        }}
      />
    </main>
  )
}

export default App
