import type { ReactNode } from 'react'
import type { Translator } from '../../../shared/types'
import styles from './TradingJournal.module.css'

export function JournalMarketTabs({ children, t }: { children: ReactNode; t: Translator }) {
  return <>
    <section aria-label={t('journal.market.title')} className={styles.marketSelector}>
      <div aria-label={t('journal.market.title')} className={styles.marketTabs} role="tablist">
        <button aria-controls="journal-futures-panel" aria-selected="true" className={styles.activeMarketTab}
          id="journal-futures-tab" role="tab" type="button">{t('journal.market.futures')}</button>
        <button aria-describedby="journal-market-notice" aria-selected="false" disabled role="tab" type="button">
          {t('journal.market.spot')} <small>{t('journal.market.comingSoon')}</small>
        </button>
      </div>
      <p id="journal-market-notice">{t('journal.market.futuresOnly')}</p>
    </section>
    <div aria-labelledby="journal-futures-tab" className={styles.marketContent} id="journal-futures-panel" role="tabpanel">
      {children}
    </div>
  </>
}
