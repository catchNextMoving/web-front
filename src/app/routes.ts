import type { Page } from '../shared/types'

export function pageFromPath(pathname: string): Page {
  if (pathname === '/' || pathname === '/trading-journal/intro') {
    return 'journalLanding'
  }

  if (pathname === '/chart-search') {
    return 'home'
  }

  if (pathname === '/admin/batch/binance') {
    return 'adminBatch'
  }

  if (pathname === '/admin') {
    return 'admin'
  }

  if (pathname === '/account') {
    return 'account'
  }

  if (pathname === '/workspace') {
    return 'workspace'
  }

  if (pathname === '/trading-journal' || pathname.startsWith('/trading-journal/')) {
    return 'tradingJournal'
  }

  if (pathname === '/community' || pathname.startsWith('/community/')) {
    return 'community'
  }

  if (pathname === '/charts') {
    return 'marketChart'
  }

  if (pathname === '/pricing') {
    return 'pricing'
  }

  if (pathname === '/payment/redirect') {
    return 'paymentRedirect'
  }

  if (pathname === '/identity-verification/redirect') {
    return 'identityVerificationRedirect'
  }

  if (pathname === '/legal') {
    return 'legal'
  }

  if (pathname === '/terms') {
    return 'terms'
  }

  if (pathname === '/privacy') {
    return 'privacy'
  }

  if (pathname === '/refund-policy') {
    return 'refundPolicy'
  }

  if (pathname === '/auth/callback') {
    return 'authCallback'
  }

  return 'journalLanding'
}

export function pathFromPage(page: Page) {
  if (page === 'home') {
    return '/chart-search'
  }

  if (page === 'journalLanding') {
    return '/'
  }

  if (page === 'adminBatch') {
    return '/admin/batch/binance'
  }

  if (page === 'admin') {
    return '/admin'
  }

  if (page === 'account') {
    return '/account'
  }

  if (page === 'workspace') {
    return '/workspace'
  }

  if (page === 'tradingJournal') {
    return '/trading-journal'
  }

  if (page === 'community') {
    return '/community/free'
  }

  if (page === 'marketChart') {
    return '/charts'
  }

  if (page === 'pricing') {
    return '/pricing'
  }

  if (page === 'paymentRedirect') {
    return '/payment/redirect'
  }

  if (page === 'identityVerificationRedirect') {
    return '/identity-verification/redirect'
  }

  if (page === 'legal') {
    return '/legal'
  }

  if (page === 'terms') {
    return '/terms'
  }

  if (page === 'privacy') {
    return '/privacy'
  }

  if (page === 'refundPolicy') {
    return '/refund-policy'
  }

  if (page === 'authCallback') {
    return '/auth/callback'
  }

  return '/'
}
