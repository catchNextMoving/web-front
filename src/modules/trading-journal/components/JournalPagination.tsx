import type { Translator } from '../../../shared/types'
import { getJournalPageNumbers } from '../model/journalPagination.ts'
import styles from './TradingJournal.module.css'

export function JournalPagination({ ariaLabel, currentPage, onPageChange, t, totalPages }: {
  ariaLabel: string
  currentPage: number
  onPageChange: (page: number) => void
  t: Translator
  totalPages: number
}) {
  if (totalPages <= 0) return null
  const pages = getJournalPageNumbers(currentPage, totalPages)
  return (
    <nav aria-label={ariaLabel} className={styles.pagination}>
      <button
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        type="button"
      >
        {t('journal.pagination.previous')}
      </button>
      <span className={styles.pageNumbers}>
        {pages.map((page) => (
          <button
            aria-current={page === currentPage ? 'page' : undefined}
            aria-label={t('journal.pagination.page').replace('{page}', String(page))}
            key={page}
            onClick={() => onPageChange(page)}
            type="button"
          >
            {page}
          </button>
        ))}
      </span>
      <button
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        type="button"
      >
        {t('journal.pagination.next')}
      </button>
    </nav>
  )
}
