import type { Translator } from '../../../../shared/types'
import type { useAdminUserStatistics } from '../model/useAdminUsers.ts'
import { createLoginRange, type AdminUserListView } from '../model/adminUserLoginPeriod.ts'
import { formatDateTime, formatMessage, formatNumber } from '../model/adminUsersPresentation.ts'
import styles from '../../pages/AdminUsersPage.module.css'

export function AdminUserStatisticsCards({ onSelectView, selectedView, statistics, t }: {
  onSelectView: (view: AdminUserListView) => void
  selectedView: AdminUserListView | null
  statistics: ReturnType<typeof useAdminUserStatistics>
  t: Translator
}) {
  const data = statistics.data
  const cards = data ? [
    { label: t('adminUsers.login7Days'), count: data.loginUserCountLast7Days, view: 7 as const },
    { label: t('adminUsers.login30Days'), count: data.loginUserCountLast30Days, view: 30 as const },
    { label: t('adminUsers.new7Days'), count: data.newUserCountLast7Days },
    { label: t('adminUsers.totalUsers'), count: data.totalUserCount, view: 'all' as const },
  ] : []

  return <section aria-labelledby="admin-users-statistics-title" className={styles.statistics}>
    <header className={styles.statisticsHeader}>
      <h2 id="admin-users-statistics-title">{t('adminUsers.statisticsTitle')}</h2>
      <button disabled={statistics.loading} onClick={statistics.reload} type="button">{t('adminUsers.statisticsRefresh')}</button>
    </header>
    <div aria-live="polite" aria-busy={statistics.loading}>
      {statistics.loading ? <p className={styles.state}>{t('adminUsers.statisticsLoading')}</p>
        : statistics.error || !data ? <div className={styles.state} role="alert">
          <p>{t('adminUsers.statisticsError')}</p>
          <button onClick={statistics.reload} type="button">{t('adminUsers.retry')}</button>
        </div> : <>
          <dl className={styles.statisticsGrid}>{cards.map((card) => <div key={card.label} data-selected={card.view !== undefined && selectedView === card.view}>
            <dt>{card.label}</dt><dd>{formatMessage(t('adminUsers.userCount'), { count: formatNumber(card.count) })}</dd>
            {card.view !== undefined ? <button className={styles.statisticsListButton} type="button"
              aria-label={`${card.label} ${t('adminUsers.viewUsers')}`} aria-pressed={selectedView === card.view}
              disabled={card.view !== 'all' && !createLoginRange(card.view, data.asOf)} onClick={() => { if (card.view !== undefined) onSelectView(card.view) }}>
              <span>{t('adminUsers.viewUsers')}</span><span aria-hidden="true">→</span>
            </button> : <span className={styles.statisticsUnavailable} title={t('adminUsers.newUsersUnavailable')}>{t('adminUsers.newUsersRequiresFilter')}</span>}
          </div>)}</dl>
          <p className={styles.statisticsAsOf}>{formatMessage(t('adminUsers.statisticsAsOf'), { asOf: formatDateTime(data.asOf) })}</p>
        </>}
    </div>
    <p className={styles.statisticsScope}>{t('adminUsers.statisticsScope')}</p>
  </section>
}
