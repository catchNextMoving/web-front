import type { ChangeEvent, DragEvent } from 'react'
import { Route, Routes } from 'react-router-dom'
import styles from './App.module.css'
import { AppHeader } from './components/AppHeader'
import type { ChatFlowStatus, SearchPreferences } from './features/search/useChartSearchFlow'
import type { Locale } from './i18n/messages'
import type { AuthUser } from './lib/api/auth'
import type { ChatMessage, ChatThread } from './lib/api/chat'
import { AccountPage } from './pages/AccountPage'
import { HomePage } from './pages/HomePage'
import { LegalPage } from './pages/LegalPage'
import { MarketChartPage } from './pages/MarketChartPage'
import { PricingPage } from './pages/PricingPage'
import { WorkspacePage } from './pages/WorkspacePage'
import type { Page, Translator } from './types'

type AppRoutesProps = {
  canSearch: boolean
  canSubmit: boolean
  deletingThreadIds: number[]
  file: File | null
  isFileAttaching: boolean
  locale: Locale
  messageListStatus: ChatFlowStatus
  messageListErrorMessage: string | null
  messages: ChatMessage[]
  onDrop: (event: DragEvent<HTMLLabelElement>) => void
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onNavigate: (page: Page) => void
  onNewAnalysis: () => void
  onPromptChange: (prompt: string) => void
  onRemoveFile: () => void
  onSearch: () => void
  onStartPhoneVerification: () => void
  onSubmit: () => void
  onThreadDelete: (thread: ChatThread) => void
  onThreadSelect: (thread: ChatThread) => void
  onWorkspaceClick: () => void
  previewUrl: string | null
  prompt: string
  searchPreferences: SearchPreferences
  selectedThreadId: number | null
  sendErrorMessage: string | null
  sendStatus: ChatFlowStatus
  setSearchPreferences: (preferences: SearchPreferences) => void
  t: Translator
  threadListStatus: ChatFlowStatus
  threadListErrorMessage: string | null
  threads: ChatThread[]
  user: AuthUser | null
}

export function AppRoutes({
  canSearch,
  canSubmit,
  deletingThreadIds,
  file,
  isFileAttaching,
  locale,
  messageListStatus,
  messageListErrorMessage,
  messages,
  onDrop,
  onFileChange,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onNavigate,
  onNewAnalysis,
  onPromptChange,
  onRemoveFile,
  onSearch,
  onStartPhoneVerification,
  onSubmit,
  onThreadDelete,
  onThreadSelect,
  onWorkspaceClick,
  previewUrl,
  prompt,
  searchPreferences,
  selectedThreadId,
  sendErrorMessage,
  sendStatus,
  setSearchPreferences,
  t,
  threadListStatus,
  threadListErrorMessage,
  threads,
  user,
}: AppRoutesProps) {
  const homePage = (
    <HomePage
      canSearch={canSearch}
      file={file}
      locale={locale}
      onDrop={onDrop}
      onFileChange={onFileChange}
      onGoogleLogin={onGoogleLogin}
      onLocaleChange={onLocaleChange}
      onLogout={onLogout}
      onRemoveFile={onRemoveFile}
      onSearch={onSearch}
      onWorkspaceClick={onWorkspaceClick}
      previewUrl={previewUrl}
      status={sendStatus}
      t={t}
      user={user}
    />
  )
  const accountPage = (
    <AccountPage
      locale={locale}
      onGoogleLogin={onGoogleLogin}
      onLocaleChange={onLocaleChange}
      onLogout={onLogout}
      onStartPhoneVerification={onStartPhoneVerification}
      onWorkspaceClick={onWorkspaceClick}
      t={t}
      user={user}
    />
  )
  const marketChartPage = (
    <MarketChartPage
      locale={locale}
      onGoogleLogin={onGoogleLogin}
      onLocaleChange={onLocaleChange}
      onLogout={onLogout}
      onWorkspaceClick={onWorkspaceClick}
      t={t}
      user={user}
    />
  )
  const pricingPage = (
    <PricingPage
      locale={locale}
      onGoogleLogin={onGoogleLogin}
      onLocaleChange={onLocaleChange}
      onLogout={onLogout}
      onWorkspaceClick={onWorkspaceClick}
      t={t}
      user={user}
    />
  )
  const workspacePage = (
    <WorkspacePage
      canSubmit={canSubmit}
      deletingThreadIds={deletingThreadIds}
      file={file}
      isFileAttaching={isFileAttaching}
      messageListStatus={messageListStatus}
      messageListErrorMessage={messageListErrorMessage}
      messages={messages}
      onFileChange={onFileChange}
      onNavigateHome={() => onNavigate('home')}
      onNewAnalysis={onNewAnalysis}
      onPromptChange={onPromptChange}
      onSubmit={onSubmit}
      onThreadDelete={onThreadDelete}
      onThreadSelect={onThreadSelect}
      prompt={prompt}
      previewUrl={previewUrl}
      selectedThreadId={selectedThreadId}
      sendErrorMessage={sendErrorMessage}
      sendStatus={sendStatus}
      searchPreferences={searchPreferences}
      setSearchPreferences={setSearchPreferences}
      t={t}
      threadListStatus={threadListStatus}
      threadListErrorMessage={threadListErrorMessage}
      threads={threads}
    />
  )
  const protectedWorkspacePage = user ? workspacePage : (
    <WorkspaceLoginRequiredPage
      locale={locale}
      onGoogleLogin={onGoogleLogin}
      onLocaleChange={onLocaleChange}
      onLogout={onLogout}
      onWorkspaceClick={onWorkspaceClick}
      t={t}
      user={user}
    />
  )

  function legalPage(activePage: Page) {
    return (
      <LegalPage
        activePage={activePage}
        locale={locale}
        onGoogleLogin={onGoogleLogin}
        onLocaleChange={onLocaleChange}
        onLogout={onLogout}
        onWorkspaceClick={onWorkspaceClick}
        t={t}
        user={user}
      />
    )
  }

  return (
    <Routes>
      <Route path="/" element={homePage} />
      <Route path="/account" element={accountPage} />
      <Route path="/auth/callback" element={<AuthCallbackPage t={t} />} />
      <Route path="/charts" element={marketChartPage} />
      <Route path="/pricing" element={pricingPage} />
      <Route path="/legal" element={legalPage('legal')} />
      <Route path="/terms" element={legalPage('terms')} />
      <Route path="/privacy" element={legalPage('privacy')} />
      <Route path="/refund-policy" element={legalPage('refundPolicy')} />
      <Route path="/workspace" element={protectedWorkspacePage} />
      <Route path="*" element={homePage} />
    </Routes>
  )
}

function WorkspaceLoginRequiredPage({
  locale,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onWorkspaceClick,
  t,
  user,
}: {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}) {
  return (
    <section className={styles.loginRequiredPage}>
      <div className={styles.loginRequiredShell}>
        <AppHeader
          locale={locale}
          onGoogleLogin={onGoogleLogin}
          onLocaleChange={onLocaleChange}
          onLogout={onLogout}
          onWorkspaceClick={onWorkspaceClick}
          t={t}
          user={user}
        />
        <section className={styles.loginRequiredCard}>
          <h1>{t('workspace.loginRequiredTitle')}</h1>
          <p>{t('workspace.loginRequiredDescription')}</p>
          <button className={styles.loginRequiredButton} onClick={onGoogleLogin} type="button">
            <span aria-hidden="true">G</span>
            {t('auth.google')}
          </button>
        </section>
      </div>
    </section>
  )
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
