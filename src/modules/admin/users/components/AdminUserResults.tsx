import { Fragment, type ReactNode } from 'react'
import type { Translator } from '../../../../shared/types'
import type { AdminUserPage, AdminUserStatus } from '../api/adminUsers.ts'
import { formatDateTime, formatEmail, formatMessage, formatNumber } from '../model/adminUsersPresentation.ts'
import styles from '../../pages/AdminUsersPage.module.css'

export function AdminUserResults({ onPageChange, onRetry, onSelect, page, selectedDetail, selectedUserId, state, t }: {
  onPageChange: (page: number) => void
  onRetry: () => void
  onSelect: (userId: number) => void
  page: AdminUserPage | null
  selectedDetail: ReactNode
  selectedUserId: number | null
  state: 'loading' | 'error' | 'success'
  t: Translator
}) {
  if (state === 'loading') return <p className={styles.state}>{t('adminUsers.loading')}</p>
  if (state === 'error') return <div className={styles.state} role="alert"><p>{t('adminUsers.loadError')}</p><button onClick={onRetry} type="button">{t('adminUsers.retry')}</button></div>
  if (!page?.items.length) return <>
    <p className={styles.resultCount}>{formatMessage(t('adminUsers.results'), { count: formatNumber(page?.totalItems ?? 0) })}</p>
    <p className={styles.state}>{t('adminUsers.empty')}</p>
  </>
  return <>
    <p className={styles.resultCount}>{formatMessage(t('adminUsers.results'), { count: formatNumber(page.totalItems) })}</p>
    <p className={styles.usageNotice}>{t('adminUsers.usageNotice')}</p>
    <p className={styles.tableHint}>{t('adminUsers.listHint')}</p>
    <div className={styles.tableViewport} tabIndex={0} role="region" aria-label={t('adminUsers.tableScroll')}>
      <table className={styles.userTable}>
        <caption className={styles.tableCaption}>{t('adminUsers.tableCaption')}</caption>
        <thead><tr>
          <th scope="col">{t('adminUsers.userId')}</th>
          <th scope="col">{t('adminUsers.nickname')}</th>
          <th scope="col">{t('adminUsers.email')}</th>
          <th scope="col">{t('adminUsers.name')}</th>
          <th scope="col">{t('adminUsers.role')}</th>
          <th scope="col">{t('adminUsers.status')}</th>
          <th scope="col">{t('adminUsers.searchTier')}</th>
          <th scope="col">{t('adminUsers.journalTier')}</th>
          <th scope="col">{t('adminUsers.searchRequestCount')}</th>
          <th scope="col">{t('adminUsers.communityPostCount')}</th>
          <th scope="col">{t('adminUsers.communityCommentCount')}</th>
          <th scope="col">{t('adminUsers.createdAt')}</th>
          <th scope="col">{t('adminUsers.lastLoginAt')}</th>
          <th scope="col" className={styles.actionCell}>{t('adminUsers.select')}</th>
        </tr></thead>
        <tbody>{page.items.map((user) => {
          const expanded = selectedUserId === user.userId
          return <Fragment key={user.userId}>
            <tr className={styles.userRow} data-selected={expanded}>
              <td>{user.userId}</td>
              <td className={styles.identityCell}>{user.nickname ?? '—'}</td>
              <td title={user.email}>{formatEmail(user.email)}</td>
              <td>{user.name ?? '—'}</td>
              <td><span className={styles.roleBadge}>{t(user.role === 'ADMIN' ? 'adminUsers.adminRole' : 'adminUsers.userRole')}</span></td>
              <td>{statusLabel(user.status, t)}</td>
              <td>{t(user.searchAccountTier === 'PAID' ? 'adminUsers.paidTier' : 'adminUsers.freeTier')}</td>
              <td>{t(user.effectiveJournalTier === 'PAID' ? 'adminUsers.paidTier' : 'adminUsers.freeTier')}</td>
              <td className={styles.countCell}>{formatMessage(t('adminUsers.usageCount'), { count: formatNumber(user.searchRequestCount) })}</td>
              <td className={styles.countCell}>{formatNumber(user.communityPostCount)}</td>
              <td className={styles.countCell}>{formatNumber(user.communityCommentCount)}</td>
              <td>{formatDateTime(user.createdAt)}</td>
              <td>{formatDateTime(user.lastLoginAt)}</td>
              <td className={styles.actionCell}>
                <button aria-label={`${t(expanded ? 'adminUsers.closeDetail' : 'adminUsers.openDetail')} · ${user.email} · ID ${user.userId}`}
                  aria-expanded={expanded} aria-controls={expanded ? `admin-user-entitlement-${user.userId}` : undefined}
                  onClick={() => onSelect(user.userId)} type="button">
                  {t(expanded ? 'adminUsers.closeDetail' : 'adminUsers.openDetail')}
                </button>
              </td>
            </tr>
            {expanded ? <tr className={styles.detailRow}><td colSpan={14}>{selectedDetail}</td></tr> : null}
          </Fragment>
        })}</tbody>
      </table>
    </div>
    <Pagination current={page.page} onChange={onPageChange} t={t} total={page.totalPages} />
  </>
}

function statusLabel(status: AdminUserStatus, t: Translator) {
  switch (status) {
    case 'ACTIVE': return t('adminUsers.status.ACTIVE')
    case 'DORMANT': return t('adminUsers.status.DORMANT')
    case 'SUSPENDED': return t('adminUsers.status.SUSPENDED')
    case 'DELETED': return t('adminUsers.status.DELETED')
    default: return '—'
  }
}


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
