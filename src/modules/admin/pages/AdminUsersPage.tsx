import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AppHeader, BusinessFooter } from '../../shell/ui'
import type { AuthUser } from '../../auth/api'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import type {
  AdminJournalEntitlement,
  AdminJournalTier,
  AdminUserPage,
  AdminUserSummary,
  UpdateAdminJournalEntitlementInput,
} from '../users/api/adminUsers.ts'
import { useAdminJournalEntitlement, useAdminUsers } from '../users/model/useAdminUsers.ts'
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
  const { locale, t } = props
  const [params, setParams] = useSearchParams()
  const query = params.get('query')?.trim() ?? ''
  const page = readPage(params.get('page'))
  const selectedUserId = readUserId(params.get('userId'))
  const [draftQuery, setDraftQuery] = useState(query)
  const users = useAdminUsers(query, page)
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

  return <section className={styles.page}>
    <div className={styles.shell}>
      <AppHeader {...props} />
      <main className={styles.main}>
        <header className={styles.hero}>
          <div><p className="eyebrow">{t('adminUsers.badge')}</p><h1>{t('adminUsers.title')}</h1><p>{t('adminUsers.subtitle')}</p></div>
          <Link to="/admin">← {t('adminUsers.back')}</Link>
        </header>
        <div className={styles.workspace}>
          <section className={styles.usersPanel} aria-labelledby="admin-users-search-title">
            <h2 id="admin-users-search-title">{t('adminUsers.searchTitle')}</h2>
            <form className={styles.searchForm} onSubmit={submitSearch}>
              <label><span>{t('adminUsers.searchLabel')}</span><input onChange={(event) => setDraftQuery(event.target.value)} placeholder={t('adminUsers.searchPlaceholder')} type="search" value={draftQuery} /></label>
              <button type="submit">{t('adminUsers.searchAction')}</button>
            </form>
            <UserResults locale={locale} onPageChange={(next) => updateParams(setParams, params, { page: next === 1 ? undefined : String(next), userId: undefined })}
              onRetry={users.reload} onSelect={(userId) => updateParams(setParams, params, { userId: String(userId) })}
              page={users.data} selectedUserId={selectedUserId} state={users.loading ? 'loading' : users.error ? 'error' : 'success'} t={t} />
          </section>
          <section className={styles.detailPanel} aria-live="polite">
            {!selectedUser ? <EmptyDetail t={t} /> : entitlement.loading ? <p className={styles.state}>{t('adminUsers.detailLoading')}</p>
              : entitlement.error || !entitlement.data ? <p className={styles.error} role="alert">{t('adminUsers.detailError')}</p>
                : <EntitlementDetail entitlement={entitlement.data} key={`${selectedUser.userId}-${entitlement.data.updatedAt ?? 'none'}`}
                  locale={locale} onSave={entitlement.save} onSaved={users.reload} saveError={entitlement.saveError}
                  saved={entitlement.saved} saving={entitlement.saving} t={t} user={selectedUser} />}
          </section>
        </div>
      </main>
      <BusinessFooter t={t} />
    </div>
  </section>
}

function UserResults({ locale, onPageChange, onRetry, onSelect, page, selectedUserId, state, t }: {
  locale: Locale
  onPageChange: (page: number) => void
  onRetry: () => void
  onSelect: (userId: number) => void
  page: AdminUserPage | null
  selectedUserId: number | null
  state: 'loading' | 'error' | 'success'
  t: Translator
}) {
  if (state === 'loading') return <p className={styles.state}>{t('adminUsers.loading')}</p>
  if (state === 'error') return <div className={styles.state} role="alert"><p>{t('adminUsers.loadError')}</p><button onClick={onRetry} type="button">{t('adminUsers.retry')}</button></div>
  if (!page?.items.length) return <p className={styles.state}>{t('adminUsers.empty')}</p>
  return <>
    <p className={styles.resultCount}>{formatMessage(t('adminUsers.results'), { count: formatNumber(page.totalItems, locale) })}</p>
    <div className={styles.userList}>{page.items.map((user) => <article className={styles.userCard} data-selected={selectedUserId === user.userId} key={user.userId}>
      <header><div><strong>{user.nickname || user.name || user.email}</strong><span>{user.email}</span></div><span className={styles.roleBadge}>{t(user.role === 'ADMIN' ? 'adminUsers.adminRole' : 'adminUsers.userRole')}</span></header>
      <dl>
        <div><dt>{t('adminUsers.userId')}</dt><dd>{user.userId}</dd></div>
        <div><dt>{t('adminUsers.name')}</dt><dd>{user.name ?? '—'}</dd></div>
        <div><dt>{t('adminUsers.searchTier')}</dt><dd>{t(user.searchAccountTier === 'PAID' ? 'adminUsers.paidTier' : 'adminUsers.freeTier')}</dd></div>
        <div><dt>{t('adminUsers.journalTier')}</dt><dd>{t(user.effectiveJournalTier === 'PAID' ? 'adminUsers.paidTier' : 'adminUsers.freeTier')}</dd></div>
      </dl>
      <button aria-label={`${t('adminUsers.select')} · ${user.email} · ID ${user.userId}`} onClick={() => onSelect(user.userId)} type="button">
        {selectedUserId === user.userId ? t('adminUsers.selected') : t('adminUsers.select')}
      </button>
    </article>)}</div>
    <Pagination current={page.page} onChange={onPageChange} t={t} total={page.totalPages} />
  </>
}

function EntitlementDetail({ entitlement, locale, onSave, onSaved, saveError, saved, saving, t, user }: {
  entitlement: AdminJournalEntitlement
  locale: Locale
  onSave: (input: UpdateAdminJournalEntitlementInput) => Promise<boolean>
  onSaved: () => void
  saveError: boolean
  saved: boolean
  saving: boolean
  t: Translator
  user: AdminUserSummary
}) {
  const [tier, setTier] = useState<AdminJournalTier | ''>(entitlement.configuredTier ?? '')
  const [validFrom, setValidFrom] = useState(toDateTimeLocal(entitlement.validFrom))
  const [validUntil, setValidUntil] = useState(toDateTimeLocal(entitlement.validUntil))
  const [source, setSource] = useState(entitlement.source ?? '')
  const [confirmed, setConfirmed] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const invalidRange = Boolean(validFrom && validUntil && Date.parse(validUntil) <= Date.parse(validFrom))

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (!tier || invalidRange || !confirmed || saving) return
    const savedSuccessfully = await onSave({
      tier,
      validFrom: validFrom ? new Date(validFrom).toISOString() : null,
      validUntil: validUntil ? new Date(validUntil).toISOString() : null,
      ...(source.trim() ? { source: source.trim() } : {}),
    })
    if (savedSuccessfully) { setConfirmed(false); onSaved() }
  }

  return <div className={styles.detailBody}>
    <section className={styles.targetCard} aria-labelledby="admin-selected-user-title">
      <h2 id="admin-selected-user-title">{t('adminUsers.targetTitle')}</h2>
      <strong>{user.email}</strong><span>ID {user.userId} · {user.nickname ?? '—'} · {user.name ?? '—'} · {user.role}</span>
    </section>
    <section className={styles.entitlementCard} aria-labelledby="admin-entitlement-title">
      <h2 id="admin-entitlement-title">{t('adminUsers.entitlementTitle')}</h2>
      <dl>
        <div><dt>{t('adminUsers.configuredTier')}</dt><dd>{entitlement.configuredTier ? tierLabel(entitlement.configuredTier, t) : t('adminUsers.notConfigured')}</dd></div>
        <div><dt>{t('adminUsers.effectiveTier')}</dt><dd>{tierLabel(entitlement.effectiveJournalTier, t)}</dd></div>
        <div><dt>{t('adminUsers.validFrom')}</dt><dd>{formatDateTime(entitlement.validFrom, locale)}</dd></div>
        <div><dt>{t('adminUsers.validUntil')}</dt><dd>{formatDateTime(entitlement.validUntil, locale)}</dd></div>
        <div><dt>{t('adminUsers.source')}</dt><dd>{entitlement.source ?? '—'}</dd></div>
        <div><dt>{t('adminUsers.updatedBy')}</dt><dd>{entitlement.updatedByUserId ?? '—'}</dd></div>
        <div><dt>{t('adminUsers.updatedAt')}</dt><dd>{formatDateTime(entitlement.updatedAt, locale)}</dd></div>
      </dl>
      <div className={styles.limitGrid}>
        <div><span>{t('adminUsers.historyLimit')}</span><strong>{formatMessage(t('adminUsers.years'), { years: entitlement.limits.historyYears })}</strong></div>
        <div><span>{t('adminUsers.fillLimit')}</span><strong>{formatNumber(entitlement.limits.maxFills, locale)}</strong></div>
        <div><span>{t('adminUsers.ledgerLimit')}</span><strong>{formatNumber(entitlement.limits.maxLedgerEvents, locale)}</strong></div>
      </div>
      {user.role === 'ADMIN' ? <p className={styles.adminNotice}>{t('adminUsers.adminEffective')}</p> : null}
      <p className={styles.policyNotice}>{t('adminUsers.policyNotice')}</p>
    </section>
    <form className={styles.editForm} onSubmit={submit}>
      <h2>{t('adminUsers.editTitle')}</h2>
      <label><span>{t('adminUsers.tierLabel')}</span><select aria-invalid={submitted && !tier || undefined} onChange={(event) => setTier(event.target.value as AdminJournalTier | '')} value={tier}>
        <option value="">{t('adminUsers.chooseTier')}</option><option value="FREE">{t('adminUsers.free')}</option><option value="PAID">{t('adminUsers.paid')}</option>
      </select></label>
      {submitted && !tier ? <p className={styles.error} role="alert">{t('adminUsers.tierValidation')}</p> : null}
      <div className={styles.timeFields}>
        <label><span>{t('adminUsers.validFromInput')}</span><input onChange={(event) => setValidFrom(event.target.value)} type="datetime-local" value={validFrom} /></label>
        <label><span>{t('adminUsers.validUntilInput')}</span><input aria-invalid={invalidRange || undefined} onChange={(event) => setValidUntil(event.target.value)} type="datetime-local" value={validUntil} /></label>
      </div>
      {invalidRange ? <p className={styles.error} role="alert">{t('adminUsers.timeValidation')}</p> : null}
      <label><span>{t('adminUsers.sourceInput')}</span><input maxLength={40} onChange={(event) => setSource(event.target.value)} placeholder={t('adminUsers.sourcePlaceholder')} value={source} /></label>
      <label className={styles.confirmation}><input checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} type="checkbox" />
        <span>{formatMessage(t('adminUsers.confirmTarget'), { userId: user.userId, email: user.email })}</span></label>
      <button disabled={!confirmed || saving || invalidRange} type="submit">{t(saving ? 'adminUsers.saving' : 'adminUsers.save')}</button>
      {saved ? <p className={styles.success} role="status">{t('adminUsers.saveSuccess')}</p> : null}
      {saveError ? <p className={styles.error} role="alert">{t('adminUsers.saveError')}</p> : null}
    </form>
  </div>
}

function EmptyDetail({ t }: { t: Translator }) { return <p className={styles.state}>{t('adminUsers.detailEmpty')}</p> }

function Pagination({ current, onChange, t, total }: { current: number; onChange: (page: number) => void; t: Translator; total: number }) {
  if (total <= 1) return null
  const start = Math.floor((current - 1) / 10) * 10 + 1
  const end = Math.min(total, start + 9)
  const pages = Array.from({ length: end - start + 1 }, (_, index) => start + index)
  return <nav aria-label={t('adminUsers.pagination')} className={styles.pagination}>
    <button disabled={current <= 1} onClick={() => onChange(current - 1)} type="button">{t('adminUsers.previous')}</button>
    {pages.map((page) => <button aria-current={page === current ? 'page' : undefined} key={page} onClick={() => onChange(page)} type="button">{formatMessage(t('adminUsers.page'), { page })}</button>)}
    <button disabled={current >= total} onClick={() => onChange(current + 1)} type="button">{t('adminUsers.next')}</button>
  </nav>
}

function updateParams(setParams: ReturnType<typeof useSearchParams>[1], current: URLSearchParams, updates: Record<string, string | undefined>) {
  const next = new URLSearchParams(current)
  Object.entries(updates).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key))
  setParams(next)
}
function readPage(value: string | null) { const page = Number(value); return Number.isInteger(page) && page > 0 ? page : 1 }
function readUserId(value: string | null) { const id = Number(value); return Number.isSafeInteger(id) && id > 0 ? id : null }
function tierLabel(tier: AdminJournalTier, t: Translator) { return t(tier === 'PAID' ? 'adminUsers.paidTier' : 'adminUsers.freeTier') }
function formatNumber(value: number, locale: Locale) { return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US').format(value) }
function formatDateTime(value: string | null, locale: Locale) { return value ? new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—' }
function toDateTimeLocal(value: string | null) { if (!value) return ''; const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) }
function formatMessage(message: string, values: Record<string, string | number>) { return Object.entries(values).reduce((result, [key, value]) => result.replace(`{${key}}`, String(value)), message) }
