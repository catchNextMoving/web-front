import type {
  AdminSymbolAssetClass,
  AdminSymbolExchange,
} from '../../../lib/api/adminBatch'
import type { Translator } from '../../../types'
import type { AdminBatchViewFormatters } from '../adminBatchViewTypes'
import type { AdminBatchDashboard } from '../useAdminBatchDashboard'
import { LifecycleSummary, LifecycleTable } from './AdminBatchLifecycle'
import { Pagination, PanelHeader, RemoteState } from './AdminBatchUi'
import sharedStyles from '../AdminBatchDashboard.module.css'
import currentSymbolsStyles from './AdminBatchCurrentSymbols.module.css'

const styles = { ...sharedStyles, ...currentSymbolsStyles }

export function AdminBatchCurrentSymbols({
  dashboard,
  formatters,
  t,
}: {
  dashboard: AdminBatchDashboard
  formatters: AdminBatchViewFormatters
  t: Translator
}) {
  return (
    <section className={`${styles.panel} ${styles.lifecyclePanel}`}>
      <div className={styles.lifecycleHeader}>
        <PanelHeader description={t('adminBatch.lifecycleDescription')} title={t('adminBatch.lifecycle')} />
        <div className={styles.lifecycleExplanation}>
          <strong>{t('adminBatch.lifecycleMeaningTitle')}</strong>
          <p>{t('adminBatch.lifecycleMeaningDescription')}</p>
          <span>{t('adminBatch.lifecycleScope')}</span>
          <small>{t('adminBatch.lifecycleCandidateNotice')}</small>
        </div>
      </div>
      <div className={styles.lifecycleToolbar}>
        <div className={styles.lifecycleFilters}>
          <label>
            <span>{t('adminBatch.assetClass')}</span>
            <select
              onChange={(event) => dashboard.setLifecycleAssetClass(
                event.target.value as AdminSymbolAssetClass,
              )}
              value={dashboard.lifecycleAssetClass}
            >
              <option value="crypto">{t('adminBatch.assetClassCrypto')}</option>
            </select>
          </label>
          <label>
            <span>{t('adminBatch.exchange')}</span>
            <select
              onChange={(event) => dashboard.setLifecycleExchange(
                event.target.value as AdminSymbolExchange,
              )}
              value={dashboard.lifecycleExchange}
            >
              <option value="BINANCE">Binance</option>
            </select>
          </label>
        </div>
        <RemoteState onRetry={dashboard.retryLifecycleSummary} state={dashboard.lifecycleSummary} t={t}>
          <LifecycleSummary
            category={dashboard.lifecycleCategory}
            formatDateTime={formatters.formatDateTime}
            formatNumber={formatters.formatNumber}
            onCategoryChange={dashboard.setLifecycleCategory}
            state={dashboard.lifecycleSummary}
            t={t}
          />
        </RemoteState>
      </div>
      <RemoteState
        empty={dashboard.lifecycle.data?.items.length === 0}
        emptyDescription={t('adminBatch.emptyLifecycleDescription')}
        emptyTitle={t('adminBatch.emptyLifecycleTitle')}
        onRetry={dashboard.retryLifecycle}
        state={dashboard.lifecycle}
        t={t}
      >
        {dashboard.lifecycle.data ? (
          <LifecycleTable
            data={dashboard.lifecycle.data}
            formatDateTime={formatters.formatLifecycleDateTime}
            formatNumber={formatters.formatNumber}
            t={t}
          />
        ) : null}
        {dashboard.lifecycle.data ? (
          <Pagination
            onPageChange={dashboard.setLifecyclePage}
            pagination={dashboard.lifecycle.data.pagination}
            t={t}
          />
        ) : null}
      </RemoteState>
    </section>
  )
}
