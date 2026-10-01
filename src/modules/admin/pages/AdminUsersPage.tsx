import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AppHeader, BusinessFooter } from '../../shell/ui'
import type { AuthUser } from '../../auth/api'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import { useAdminJournalEntitlement, useAdminUsers, useAdminUserStatistics } from '../users/model/useAdminUsers.ts'
import { createLoginRange, readLoginPeriod, type AdminUserListView } from '../users/model/adminUserLoginPeriod.ts'
import { AdminUserStatisticsCards } from '../users/components/AdminUserStatisticsCards.tsx'
import { AdminUserResults } from '../users/components/AdminUserResults.tsx'
import { AdminJournalEntitlementDetail } from '../users/components/AdminJournalEntitlementDetail.tsx'
import { formatMessage } from '../users/model/adminUsersPresentation.ts'
import styles from './AdminUsersPage.module.css'

type Props = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}

export function AdminUsersPage(props: Props) {
  const { t } = props
  const [params, setParams] = useSearchParams()
  const query = params.get('query')?.trim() ?? ''
  const page = readPage(params.get('page'))
  const selectedUserId = readUserId(params.get('userId'))
  const lastLoginFrom = params.get('lastLoginFrom') || undefined
  const lastLoginTo = params.get('lastLoginTo') || undefined
  const loginPeriod = lastLoginFrom && lastLoginTo ? readLoginPeriod(params.get('loginPeriod')) : null
  const hasLoginFilter = Boolean(lastLoginFrom || lastLoginTo)
  const [draftQuery, setDraftQuery] = useState(query)
  const statistics = useAdminUserStatistics()
  const users = useAdminUsers(query, page, { lastLoginFrom, lastLoginTo })
  const selectedUser = users.data?.items.find((item) => item.userId === selectedUserId) ?? null
  const entitlement = useAdminJournalEntitlement(selectedUser?.userId ?? null)

  useEffect(() => {
    const totalPages = users.data?.totalPages ?? 0
    if (!users.data || page <= Math.max(1, totalPages)) return
    updateParams(setParams, params, { page: totalPages > 1 ? String(totalPages) : undefined, userId: undefined })
  }, [page, params, setParams, users.data])

  function submitSearch(event: FormEvent) {
    event.preventDefault()
    updateParams(setParams, params, { page: undefined, query: draftQuery.trim() || undefined, userId: undefined })
  }

  function selectListView(view: AdminUserListView) {
    if (view === 'all') {
      setDraftQuery('')
      updateParams(setParams, params, { query: undefined, loginPeriod: undefined, lastLoginFrom: undefined, lastLoginTo: undefined, page: undefined, userId: undefined })
      return
    }
    if (!statistics.data) return
    const range = createLoginRange(view, statistics.data.asOf)
    if (!range) return
    updateParams(setParams, params, { ...range, loginPeriod: String(view), page: undefined, userId: undefined })
  }

  return <section className={styles.page}>
    <div className={styles.shell}>
      <AppHeader {...props} showLocaleSwitcher={false} />
      <main className={styles.main}>
        <header className={styles.hero}>
          <div><p className="eyebrow">{t('adminUsers.badge')}</p><h1>{t('adminUsers.title')}</h1><p>{t('adminUsers.subtitle')}</p></div>
          <Link to="/admin">← {t('adminUsers.back')}</Link>
        </header>
        <AdminUserStatisticsCards onSelectView={selectListView} selectedView={hasLoginFilter ? loginPeriod : 'all'} statistics={statistics} t={t} />
        <section className={styles.usersPanel} aria-labelledby="admin-users-search-title">
          <h2 id="admin-users-search-title">{t('adminUsers.searchTitle')}</h2>
          <form className={styles.searchForm} onSubmit={submitSearch}>
            <label><span>{t('adminUsers.searchLabel')}</span><input onChange={(event) => setDraftQuery(event.target.value)} placeholder={t('adminUsers.searchPlaceholder')} type="search" value={draftQuery} /></label>
            <button type="submit">{t('adminUsers.searchAction')}</button>
          </form>
          <AdminUserResults
            onPageChange={(next) => updateParams(setParams, params, { page: next === 1 ? undefined : String(next), userId: undefined })}
            onRetry={users.reload}
            onSelect={(userId) => updateParams(setParams, params, { userId: selectedUserId === userId ? undefined : String(userId) })}
            page={users.data}
            selectedUserId={selectedUserId}
            state={users.loading ? 'loading' : users.error ? 'error' : 'success'}
            t={t}
            selectedDetail={selectedUser ? (
              <section className={styles.detailPanel} aria-live="polite"
                aria-label={formatMessage(t('adminUsers.detailRegion'), { email: selectedUser.email })}
                id={`admin-user-entitlement-${selectedUser.userId}`}>
                {entitlement.loading ? <p className={styles.state}>{t('adminUsers.detailLoading')}</p>
                  : entitlement.error || !entitlement.data ? <p className={styles.error} role="alert">{t('adminUsers.detailError')}</p>
                    : <AdminJournalEntitlementDetail entitlement={entitlement.data} key={`${selectedUser.userId}-${entitlement.data.updatedAt ?? 'none'}`}
                      onSave={entitlement.save} onSaved={users.reload} saveError={entitlement.saveError}
                      saved={entitlement.saved} saving={entitlement.saving} t={t} user={selectedUser} />}
              </section>
            ) : null}
          />
        </section>
      </main>
      <BusinessFooter t={t} />
    </div>
  </section>
}

function updateParams(setParams: ReturnType<typeof useSearchParams>[1], current: URLSearchParams, updates: Record<string, string | undefined>) {
  const next = new URLSearchParams(current)
  Object.entries(updates).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key))
  setParams(next)
}
function readPage(value: string | null) { const page = Number(value); return Number.isInteger(page) && page > 0 ? page : 1 }
function readUserId(value: string | null) { const id = Number(value); return Number.isSafeInteger(id) && id > 0 ? id : null }
