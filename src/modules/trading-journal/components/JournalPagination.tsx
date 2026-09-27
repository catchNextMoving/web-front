import type { Translator } from '../../../shared/types'
import { getJournalPageGroupTargets, getJournalPageNumbers } from '../model/journalPagination.ts'
import styles from './TradingJournal.module.css'

export function JournalPagination({ ariaLabel, currentPage, groupNavigation = false, onPageChange, t, totalPages }: {
  ariaLabel: string
  currentPage: number
  groupNavigation?: boolean
  onPageChange: (page: number) => void
  t: Translator
  totalPages: number
}) {
  if (totalPages <= 0) return null
  const pages = getJournalPageNumbers(currentPage, totalPages)
  const groupTargets = groupNavigation ? getJournalPageGroupTargets(currentPage, totalPages) : null
  return (
    <nav aria-label={ariaLabel} className={styles.pagination}>
      {groupNavigation ? <button aria-label={t('journal.pagination.first')} disabled={currentPage <= 1}
        onClick={() => onPageChange(1)} type="button">{'<<'}</button> : null}
      <button
        aria-label={groupNavigation ? t('journal.pagination.previousGroup') : undefined}
        disabled={groupNavigation ? groupTargets?.previous === null : currentPage <= 1}
        onClick={() => onPageChange(groupNavigation ? groupTargets?.previous ?? 1 : currentPage - 1)}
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
        aria-label={groupNavigation ? t('journal.pagination.nextGroup') : undefined}
        disabled={groupNavigation ? groupTargets?.next === null : currentPage >= totalPages}
        onClick={() => onPageChange(groupNavigation ? groupTargets?.next ?? totalPages : currentPage + 1)}
        type="button"
      >
        {t('journal.pagination.next')}
      </button>
      {groupNavigation ? <button aria-label={t('journal.pagination.last')} disabled={currentPage >= totalPages}
        onClick={() => onPageChange(totalPages)} type="button">{'>>'}</button> : null}
    </nav>
  )
}
