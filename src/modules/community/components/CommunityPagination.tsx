import { Link } from 'react-router-dom'
import { COMMUNITY_PAGE_GROUP_SIZE } from '../api/community'
import type { Translator } from '../../../shared/types'
import styles from './Community.module.css'

type CommunityPaginationProps = {
  basePath: string
  currentPage: number
  t: Translator
  totalPages: number
}

export function CommunityPagination({
  basePath,
  currentPage,
  t,
  totalPages,
}: CommunityPaginationProps) {
  if (totalPages <= 1) {
    return null
  }

  const groupStart = Math.floor((currentPage - 1) / COMMUNITY_PAGE_GROUP_SIZE)
    * COMMUNITY_PAGE_GROUP_SIZE + 1
  const groupEnd = Math.min(groupStart + COMMUNITY_PAGE_GROUP_SIZE - 1, totalPages)
  const pages = Array.from({ length: groupEnd - groupStart + 1 }, (_, index) => groupStart + index)

  return (
    <nav className={styles.pagination} aria-label={t('community.pagination.label')}>
      <PageLink
        disabled={currentPage === 1}
        label={t('community.pagination.previous')}
        page={currentPage - 1}
        path={basePath}
      />
      <div className={styles.pageNumbers}>
        {pages.map((page) => (
          <Link
            aria-current={page === currentPage ? 'page' : undefined}
            aria-label={`${t('community.pagination.page')} ${page}`}
            key={page}
            to={`${basePath}?page=${page}`}
          >
            {page}
          </Link>
        ))}
      </div>
      <PageLink
        disabled={currentPage === totalPages}
        label={t('community.pagination.next')}
        page={currentPage + 1}
        path={basePath}
      />
    </nav>
  )
}

function PageLink({
  disabled,
  label,
  page,
  path,
}: {
  disabled: boolean
  label: string
  page: number
  path: string
}) {
  if (disabled) {
    return <span aria-disabled="true" className={styles.paginationDirection}>{label}</span>
  }

  return (
    <Link className={styles.paginationDirection} to={`${path}?page=${page}`}>
      {label}
    </Link>
  )
}
