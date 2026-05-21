import type { ChangeEvent, DragEvent } from 'react'
import { Route, Routes } from 'react-router-dom'
import styles from './App.module.css'
import type { Locale } from './i18n/messages'
import type { AuthUser } from './lib/api/auth'
import type { ChartSearchResponse, SearchStatus, SimilarPatternResult } from './lib/api/search'
import { AccountPage } from './pages/AccountPage'
import { HomePage } from './pages/HomePage'
import { LegalPage } from './pages/LegalPage'
import { MarketChartPage } from './pages/MarketChartPage'
import { WorkspacePage } from './pages/WorkspacePage'
import type { Page, SearchHistoryItem, Translator } from './types'

type AppRoutesProps = {
  canSearch: boolean
  file: File | null
  history: SearchHistoryItem[]
  lastPrompt: string
  locale: Locale
  onDrop: (event: DragEvent<HTMLLabelElement>) => void
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  onGoogleLogin: () => void
  onHistorySelect: (item: SearchHistoryItem) => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onNavigate: (page: Page) => void
  onPromptChange: (prompt: string) => void
  onRemoveFile: () => void
  onSearch: () => void
  onStartPhoneVerification: () => void
  onSubmit: () => void
  previewUrl: string | null
  prompt: string
  response: ChartSearchResponse | null
  selectedResult: SimilarPatternResult | null
  selectedResultId: string | null
  setSelectedResultId: (id: string) => void
  status: SearchStatus
  t: Translator
  user: AuthUser | null
}

export function AppRoutes({
  canSearch,
  file,
  history,
  lastPrompt,
  locale,
  onDrop,
  onFileChange,
  onGoogleLogin,
  onHistorySelect,
  onLocaleChange,
  onLogout,
  onNavigate,
  onPromptChange,
  onRemoveFile,
  onSearch,
  onStartPhoneVerification,
  onSubmit,
  previewUrl,
  prompt,
  response,
  selectedResult,
  selectedResultId,
  setSelectedResultId,
  status,
  t,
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
      previewUrl={previewUrl}
      status={status}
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
      t={t}
      user={user}
    />
  )
  const workspacePage = (
    <WorkspacePage
      file={file}
      history={history}
      lastPrompt={lastPrompt}
      onFileChange={onFileChange}
      onHistorySelect={onHistorySelect}
      onNavigateHome={() => onNavigate('home')}
      onPromptChange={onPromptChange}
      onSubmit={onSubmit}
      prompt={prompt}
      response={response}
      selectedResult={selectedResult}
      selectedResultId={selectedResultId}
      setSelectedResultId={setSelectedResultId}
      status={status}
      t={t}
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
      <Route path="/legal" element={legalPage('legal')} />
      <Route path="/terms" element={legalPage('terms')} />
      <Route path="/privacy" element={legalPage('privacy')} />
      <Route path="/refund-policy" element={legalPage('refundPolicy')} />
      <Route path="/workspace" element={workspacePage} />
      <Route path="*" element={homePage} />
    </Routes>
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
