import type {
  AdminSymbolAssetClass,
  AdminSymbolExchange,
} from '../api/adminBatch'
import type { Translator } from '../../../../shared/types'
import type { AdminBatchViewFormatters } from '../model/adminBatchViewTypes'
import type { AdminSymbolLifecycleController } from '../model/useAdminSymbolLifecycle'
import { LifecycleSummary, LifecycleTable } from './AdminBatchLifecycle'
import { Pagination, PanelHeader, RemoteState } from './AdminBatchUi'
import sharedStyles from './AdminBatchDashboard.module.css'
import currentSymbolsStyles from './AdminBatchCurrentSymbols.module.css'

const styles = { ...sharedStyles, ...currentSymbolsStyles }

export function AdminBatchCurrentSymbols({
  controller,
  formatters,
  t,
}: {
  controller: AdminSymbolLifecycleController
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
              onChange={(event) => controller.setLifecycleAssetClass(
                event.target.value as AdminSymbolAssetClass,
              )}
              value={controller.lifecycleAssetClass}
            >
              <option value="crypto">{t('adminBatch.assetClassCrypto')}</option>
            </select>
          </label>
          <label>
            <span>{t('adminBatch.exchange')}</span>
            <select
              onChange={(event) => controller.setLifecycleExchange(
                event.target.value as AdminSymbolExchange,
              )}
              value={controller.lifecycleExchange}
            >
              <option value="BINANCE">Binance</option>
            </select>
          </label>
        </div>
        <RemoteState onRetry={controller.retryLifecycleSummary} state={controller.lifecycleSummary} t={t}>
          <LifecycleSummary
            category={controller.lifecycleCategory}
            formatDateTime={formatters.formatDateTime}
            formatNumber={formatters.formatNumber}
            onCategoryChange={controller.setLifecycleCategory}
            state={controller.lifecycleSummary}
            t={t}
          />
        </RemoteState>
      </div>
      <RemoteState
        empty={controller.lifecycle.data?.items.length === 0}
        emptyDescription={t('adminBatch.emptyLifecycleDescription')}
        emptyTitle={t('adminBatch.emptyLifecycleTitle')}
        onRetry={controller.retryLifecycle}
        state={controller.lifecycle}
        t={t}
      >
        {controller.lifecycle.data ? (
          <LifecycleTable
            data={controller.lifecycle.data}
            formatDateTime={formatters.formatLifecycleDateTime}
            formatNumber={formatters.formatNumber}
            t={t}
          />
        ) : null}
        {controller.lifecycle.data ? (
          <Pagination
            onPageChange={controller.setLifecyclePage}
            pagination={controller.lifecycle.data.pagination}
            t={t}
          />
        ) : null}
      </RemoteState>
    </section>
  )
}
