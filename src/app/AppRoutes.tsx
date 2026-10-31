import { lazy, Suspense, type ChangeEvent, type ClipboardEvent, type DragEvent } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import styles from './App.module.css'
import { AppHeader } from '../modules/shell/ui'
import type { WorkspaceFlowStatus, WorkspaceTimelineViews } from '../modules/workspace/model'
import type {
  ChartSearchStreamFallbackReason,
  SearchEngineVersionControl,
  SearchPreferences,
} from '../modules/search/model'
import { GuestChartSearchProvider } from '../modules/search/hooks'
import { createTranslator, type Locale } from './i18n'
import type { AuthUser, UpdateMyProfileInput } from '../modules/auth/api'
import type { ChatMessage, ChatThread } from '../modules/workspace/api'
import { HomePage } from '../modules/home/pages/HomePage'
import type { Page, Translator } from '../shared/types'
import { isTradingJournalFixtureMode } from '../modules/trading-journal/model'
import { isAdminUsersFixtureMode } from '../modules/admin/model'

const AccountPage = lazy(() =>
  import('../modules/account/pages/AccountPage').then(({ AccountPage }) => ({ default: AccountPage })),
)
const LegalPage = lazy(() =>
  import('../modules/legal/pages/LegalPage').then(({ LegalPage }) => ({ default: LegalPage })),
)
const MarketChartPage = lazy(() =>
  import('../modules/market/pages/MarketChartPage').then(({ MarketChartPage }) => ({ default: MarketChartPage })),
)
const IdentityVerificationRedirectPage = lazy(() =>
  import('../modules/identity/pages/IdentityVerificationRedirectPage')
    .then(({ IdentityVerificationRedirectPage }) => ({ default: IdentityVerificationRedirectPage })),
)
const PricingPage = lazy(() =>
  import('../modules/payment/pages/PricingPage').then(({ PricingPage }) => ({ default: PricingPage })),
)
const PaymentRedirectPage = lazy(() =>
  import('../modules/payment/pages/PaymentRedirectPage').then(({ PaymentRedirectPage }) => ({ default: PaymentRedirectPage })),
)
const WorkspacePage = lazy(() =>
  import('../modules/workspace/pages/WorkspacePage').then(({ WorkspacePage }) => ({ default: WorkspacePage })),
)
const TradingJournalPage = lazy(() =>
  import('../modules/trading-journal/pages/TradingJournalPage')
    .then(({ TradingJournalPage }) => ({ default: TradingJournalPage })),
)
const TradingJournalLandingPage = lazy(() =>
  import('../modules/trading-journal/pages/TradingJournalLandingPage')
    .then(({ TradingJournalLandingPage }) => ({ default: TradingJournalLandingPage })),
)
const TradingJournalSetupGuidePage = lazy(() =>
  import('../modules/trading-journal/pages/TradingJournalSetupGuidePage')
    .then(({ TradingJournalSetupGuidePage }) => ({ default: TradingJournalSetupGuidePage })),
)
const TradingJournalDetailPage = lazy(() =>
  import('../modules/trading-journal/pages/TradingJournalDetailPage')
    .then(({ TradingJournalDetailPage }) => ({ default: TradingJournalDetailPage })),
)
const CommunityBoardPage = lazy(() =>
  import('../modules/community/pages/CommunityBoardPage').then(({ CommunityBoardPage }) => ({ default: CommunityBoardPage })),
)
const CommunityPostPage = lazy(() =>
  import('../modules/community/pages/CommunityPostPage').then(({ CommunityPostPage }) => ({ default: CommunityPostPage })),
)
const CommunityWritePage = lazy(() =>
  import('../modules/community/pages/CommunityWritePage').then(({ CommunityWritePage }) => ({ default: CommunityWritePage })),
)
const AdminBinanceBatchPage = lazy(() =>
  import('../modules/admin/pages/AdminBinanceBatchPage')
    .then(({ AdminBinanceBatchPage }) => ({ default: AdminBinanceBatchPage })),
)
const AdminPage = lazy(() =>
  import('../modules/admin/pages/AdminPage').then(({ AdminPage }) => ({ default: AdminPage })),
)
const AdminUsersPage = lazy(() =>
  import('../modules/admin/pages/AdminUsersPage').then(({ AdminUsersPage }) => ({ default: AdminUsersPage })),
)
const AdminBatchAccessPage = lazy(() =>
  import('../modules/admin/pages/AdminBinanceBatchPage')
    .then(({ AdminBatchAccessPage }) => ({ default: AdminBatchAccessPage })),
)

type AppRoutesProps = {
  chrome: RouteChromeProps
  homeSearch: HomeSearchRouteProps
  onAuthUserRefresh: () => Promise<void>
  onNavigate: (page: Page) => void
  onProfileUpdate: (input: UpdateMyProfileInput) => Promise<AuthUser>
  showToast: (message: string, tone?: 'error' | 'info' | 'success') => void
  workspace: WorkspaceRouteProps
}

type RouteChromeProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}

type HomeSearchRouteProps = {
  canSearch: boolean
  file: File | null
  onDrop: (event: DragEvent<HTMLElement>) => void
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  onRemoveFile: () => void
  onSearch: () => void
  previewUrl: string | null
  sendStatus: WorkspaceFlowStatus
}

type WorkspaceRouteProps = {
  timelineViews?: WorkspaceTimelineViews
  canSubmit: boolean
  deletingThreadIds: number[]
  file: File | null
  isFileAttaching: boolean
  isResponsePending: boolean
  messageListStatus: WorkspaceFlowStatus
  messageListErrorMessage: string | null
  messages: ChatMessage[]
  onDrop: (event: DragEvent<HTMLElement>) => void
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  onPaste: (event: ClipboardEvent<HTMLElement>) => void
  onRemoveFile: () => void
  onNewAnalysis: () => void
  onPromptChange: (prompt: string) => void
  onSubmit: () => void
  onThreadDelete: (thread: ChatThread) => void
  onThreadRename: (thread: ChatThread, title: string) => Promise<void>
  onThreadSelect: (thread: ChatThread) => void
  previewUrl: string | null
  prompt: string
  realtimeFallbackReason: ChartSearchStreamFallbackReason | null
  searchEngineVersions?: SearchEngineVersionControl
  searchPreferences: SearchPreferences
  searchRateLimitRemainingSeconds: number | null
  selectedThreadId: number | null
  sendErrorMessage: string | null
  sendStatus: WorkspaceFlowStatus
  setSearchPreferences: (preferences: SearchPreferences) => void
  threadListStatus: WorkspaceFlowStatus
  threadListErrorMessage: string | null
  threads: ChatThread[]
}

export function AppRoutes({
  chrome,
  homeSearch,
  onAuthUserRefresh,
  onNavigate,
  onProfileUpdate,
  showToast,
  workspace,
}: AppRoutesProps) {
  const homePage = (
    <HomePage
      canSearch={homeSearch.canSearch}
      file={homeSearch.file}
      onDrop={homeSearch.onDrop}
      onFileChange={homeSearch.onFileChange}
      onRemoveFile={homeSearch.onRemoveFile}
      onSearch={homeSearch.onSearch}
      previewUrl={homeSearch.previewUrl}
      status={homeSearch.sendStatus}
      {...chrome}
    />
  )
  const accountPage = (
    <AccountPage
      onProfileUpdate={onProfileUpdate}
      showToast={showToast}
      {...chrome}
    />
  )
  const marketChartPage = (
    <MarketChartPage {...chrome} />
  )
  const pricingPage = (
    <PricingPage
      onAuthUserRefresh={onAuthUserRefresh}
      showToast={showToast}
      {...chrome}
    />
  )
  const paymentRedirectPage = (
    <PaymentRedirectPage
      onAuthUserRefresh={onAuthUserRefresh}
      {...chrome}
    />
  )
  const identityVerificationRedirectPage = (
    <IdentityVerificationRedirectPage
      onAuthUserRefresh={onAuthUserRefresh}
      t={chrome.t}
    />
  )
  const workspacePage = (
    <WorkspacePage
      canSubmit={workspace.canSubmit}
      deletingThreadIds={workspace.deletingThreadIds}
      file={workspace.file}
      isFileAttaching={workspace.isFileAttaching}
      isResponsePending={workspace.isResponsePending}
      messageListStatus={workspace.messageListStatus}
      messageListErrorMessage={workspace.messageListErrorMessage}
      messages={workspace.messages}
      onDrop={workspace.onDrop}
      onFileChange={workspace.onFileChange}
      onPaste={workspace.onPaste}
      onRemoveFile={workspace.onRemoveFile}
      onNavigateHome={() => onNavigate('home')}
      onNewAnalysis={workspace.onNewAnalysis}
      onPromptChange={workspace.onPromptChange}
      onSubmit={workspace.onSubmit}
      onThreadDelete={workspace.onThreadDelete}
      onThreadRename={workspace.onThreadRename}
      onThreadSelect={workspace.onThreadSelect}
      prompt={workspace.prompt}
      previewUrl={workspace.previewUrl}
      realtimeFallbackReason={workspace.realtimeFallbackReason}
      searchEngineVersions={workspace.searchEngineVersions}
      selectedThreadId={workspace.selectedThreadId}
      searchRateLimitRemainingSeconds={workspace.searchRateLimitRemainingSeconds}
      sendErrorMessage={workspace.sendErrorMessage}
      sendStatus={workspace.sendStatus}
      searchPreferences={workspace.searchPreferences}
      setSearchPreferences={workspace.setSearchPreferences}
      t={chrome.t}
      threadListStatus={workspace.threadListStatus}
      threadListErrorMessage={workspace.threadListErrorMessage}
      threads={workspace.threads}
      timelineViews={workspace.timelineViews}
    />
  )
  const protectedWorkspacePage = chrome.user ? workspacePage : (
    <LoginRequiredPage {...chrome} content="workspace" />
  )
  const tradingJournalPage = chrome.user || isTradingJournalFixtureMode ? <TradingJournalPage {...chrome} /> : (
    <LoginRequiredPage {...chrome} content="tradingJournal" />
  )
  const tradingJournalDetailPage = chrome.user || isTradingJournalFixtureMode ? <TradingJournalDetailPage {...chrome} /> : (
    <LoginRequiredPage {...chrome} content="tradingJournal" />
  )
  const communityBoardPage = <CommunityBoardPage {...chrome} />
  const communityPostPage = <CommunityPostPage showToast={showToast} {...chrome} />
  const communityWritePage = <CommunityWritePage showToast={showToast} {...chrome} />
  const adminChrome = { ...chrome, locale: 'ko' as const, t: createTranslator('ko') }
  const adminBatchPage = chrome.user?.role?.toUpperCase() === 'ADMIN' ? (
    <AdminBinanceBatchPage {...adminChrome} user={chrome.user} />
  ) : (
    <AdminBatchAccessPage
      {...adminChrome}
      mode={chrome.user ? 'forbidden' : 'login'}
    />
  )
  const adminPage = chrome.user?.role?.toUpperCase() === 'ADMIN' ? (
    <AdminPage {...adminChrome} user={chrome.user} />
  ) : (
    <AdminBatchAccessPage
      {...adminChrome}
      mode={chrome.user ? 'forbidden' : 'login'}
    />
  )
  const adminUsersPage = chrome.user?.role?.toUpperCase() === 'ADMIN' || isAdminUsersFixtureMode ? (
    <AdminUsersPage {...adminChrome} />
  ) : (
    <AdminBatchAccessPage {...adminChrome} mode={chrome.user ? 'forbidden' : 'login'} />
  )

  function legalPage(activePage: Page) {
    return (
      <LegalPage
        activePage={activePage}
        {...chrome}
      />
    )
  }

  return (
    <GuestChartSearchProvider t={chrome.t}>
      <Suspense fallback={<RouteLoadingPage t={chrome.t} />}>
        <Routes>
          <Route path="/" element={homePage} />
          <Route path="/account" element={accountPage} />
          <Route path="/admin" element={adminPage} />
          <Route path="/admin/users" element={adminUsersPage} />
          <Route path="/admin/batch/binance" element={adminBatchPage} />
          <Route path="/auth/callback" element={<AuthCallbackPage t={chrome.t} />} />
          <Route path="/charts" element={marketChartPage} />
          <Route path="/chart-search" element={<Navigate replace to="/" />} />
          <Route path="/community" element={<Navigate replace to="/community/free" />} />
          <Route path="/community/:category" element={communityBoardPage} />
          <Route path="/community/:category/write" element={communityWritePage} />
          <Route path="/community/:category/:postId/edit" element={communityWritePage} />
          <Route path="/community/:category/:postId" element={communityPostPage} />
          <Route path="/identity-verification/redirect" element={identityVerificationRedirectPage} />
          <Route path="/payment/redirect" element={paymentRedirectPage} />
          <Route path="/pricing" element={pricingPage} />
          <Route path="/legal" element={legalPage('legal')} />
          <Route path="/terms" element={legalPage('terms')} />
          <Route path="/trading-journal" element={tradingJournalPage} />
          <Route path="/trading-journal/intro" element={<TradingJournalLandingPage {...chrome} />} />
          <Route path="/trading-journal/setup-guide" element={<TradingJournalSetupGuidePage {...chrome} />} />
          <Route path="/trading-journal/:episodeId" element={tradingJournalDetailPage} />
          <Route path="/privacy" element={legalPage('privacy')} />
          <Route path="/refund-policy" element={legalPage('refundPolicy')} />
          <Route path="/workspace" element={protectedWorkspacePage} />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      </Suspense>
    </GuestChartSearchProvider>
  )
}

export function LoginRequiredPage({
  content,
  locale,
  onGoogleLogin,
  onLocaleChange,
  onLogout,
  onWorkspaceClick,
  t,
  user,
}: {
  content: 'tradingJournal' | 'workspace'
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}) {
  const title = content === 'tradingJournal'
    ? t('journal.loginRequiredTitle')
    : t('workspace.loginRequiredTitle')
  const description = content === 'tradingJournal'
    ? t('journal.loginRequiredDescription')
    : t('workspace.loginRequiredDescription')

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
          <h1>{title}</h1>
          <p>{description}</p>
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

function RouteLoadingPage({ t }: { t: Translator }) {
  return (
    <section className={styles.authCallbackPage}>
      <div className={styles.authCallbackCard}>
        <img alt="" src="/catchnexttrading_logo.png" />
        <p>{t('app.routeLoading')}</p>
      </div>
    </section>
  )
}
