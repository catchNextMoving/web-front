// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AppHeader } from '../../src/modules/shell/components/AppHeader.tsx'
import { ProductLandingSwitch } from '../../src/modules/shell/components/ProductLandingSwitch.tsx'
import { createTranslator } from '../../src/app/i18n.ts'
import { pageFromPath, pathFromPage } from '../../src/app/routes.ts'
import type { AuthUser } from '../../src/modules/auth/api/auth.ts'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function renderHeader(user: AuthUser | null = null, path = '/') {
  const handlers = { onGoogleLogin: vi.fn(), onLocaleChange: vi.fn(), onLogout: vi.fn(), onWorkspaceClick: vi.fn() }
  render(<MemoryRouter initialEntries={[path]}>
    <AppHeader {...handlers} grafanaUrl="https://monitoring.example.com" locale="ko" t={createTranslator('ko')} user={user} />
  </MemoryRouter>)
  return handlers
}

test('journal header link is active only in the working journal, not on its landing', () => {
  renderHeader(null, '/trading-journal/intro')
  const landingLink = within(screen.getByRole('navigation', { name: 'Primary navigation' }))
    .getByRole('link', { name: '매매일지' })
  expect(landingLink.getAttribute('aria-current')).toBeNull()

  cleanup()
  renderHeader(null, '/trading-journal')
  const journalLink = within(screen.getByRole('navigation', { name: 'Primary navigation' }))
    .getByRole('link', { name: '매매일지' })
  expect(journalLink.getAttribute('aria-current')).toBe('page')
})

test('primary navigation follows the product order with a section divider', () => {
  renderHeader({
    accountTier: 'FREE', id: 'admin-user', email: 'admin@example.com', emailVerified: true,
    name: '관리자', nickname: '관리자', provider: 'google', role: 'ADMIN',
  })
  const navigation = screen.getByRole('navigation', { name: 'Primary navigation' })
  expect(within(navigation).getAllByRole('link').map((link) => link.textContent)).toEqual([
    '요금제', '차트', '커뮤니티', '차트 검색', '매매일지',
  ])
  expect(navigation.textContent).toBe('요금제차트커뮤니티|차트 검색매매일지')
  expect(within(navigation).getByRole('link', { name: '차트 검색' }).getAttribute('href')).toBe('/workspace')
  expect(within(navigation).getByRole('link', { name: '매매일지' }).getAttribute('href')).toBe('/trading-journal')
})

test('signed-in desktop account dropdown excludes the journal shortcut', async () => {
  const visitor = userEvent.setup()
  renderHeader({
    accountTier: 'FREE', id: 'test-user', email: 'test@example.com', emailVerified: true,
    name: '데스크톱 사용자', provider: 'google', role: 'ADMIN',
  })
  const identity = screen.getByText('데스크톱 사용자')
  const dropdown = identity.closest('details')
  expect(dropdown).toBeTruthy()
  await visitor.click(identity)
  const menu = within(dropdown!)
  expect(menu.queryByRole('link', { name: '매매일지' })).toBeNull()
  expect(menu.getByRole('link', { name: '마이페이지' }).getAttribute('href')).toBe('/account')
  expect(menu.getByRole('link', { name: '관리자' }).getAttribute('href')).toBe('/admin')
  expect(within(screen.getByRole('navigation', { name: 'Primary navigation' })).getByRole('link', { name: '매매일지' })).toBeTruthy()
})

test('landing switch changes the public landing while the header keeps the working journal route', () => {
  expect(pageFromPath('/')).toBe('home')
  expect(pageFromPath('/chart-search')).toBe('home')
  expect(pageFromPath('/trading-journal/intro')).toBe('journalLanding')
  expect(pageFromPath('/trading-journal')).toBe('tradingJournal')
  expect(pathFromPage('home')).toBe('/')
  expect(pathFromPage('journalLanding')).toBe('/trading-journal/intro')

  const t = createTranslator('ko')
  const { rerender } = render(<MemoryRouter><ProductLandingSwitch active="tradingJournal" t={t} /></MemoryRouter>)
  const switcher = screen.getByRole('navigation', { name: '서비스 둘러보기' })
  expect(within(switcher).getByRole('link', { name: '차트 검색' }).getAttribute('href')).toBe('/')
  expect(within(switcher).getByRole('link', { name: '매매일지' }).getAttribute('href')).toBe('/trading-journal/intro')
  expect(within(switcher).getByRole('link', { name: '매매일지' }).getAttribute('aria-current')).toBe('page')
  expect(within(switcher).getByRole('link', { name: '매매일지' }).className).not.toBe('')

  rerender(<MemoryRouter><ProductLandingSwitch active="chartSearch" t={t} /></MemoryRouter>)
  expect(within(switcher).getByRole('link', { name: '차트 검색' }).getAttribute('aria-current')).toBe('page')
  expect(within(switcher).getByRole('link', { name: '차트 검색' }).className).not.toBe('')
})

test('mobile menu focuses its controls and Escape returns focus to the trigger', async () => {
  const user = userEvent.setup()
  renderHeader()
  expect(screen.queryByRole('region', { name: '계정 및 언어 메뉴' })).toBeNull()
  await user.click(screen.getByRole('button', { name: '메뉴 열기' }))
  const menu = screen.getByRole('region', { name: '계정 및 언어 메뉴' })
  expect(document.activeElement).toBe(within(menu).getByRole('button', { name: 'Google로 로그인' }))
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('region', { name: '계정 및 언어 메뉴' })).toBeNull()
  expect(document.activeElement).toBe(screen.getByRole('button', { name: '메뉴 열기' }))
})

test('language selection invokes the existing action and closes the menu', async () => {
  const user = userEvent.setup()
  const handlers = renderHeader()
  await user.click(screen.getByRole('button', { name: '메뉴 열기' }))
  await user.click(within(screen.getByRole('region')).getByRole('button', { name: 'English' }))
  expect(handlers.onLocaleChange).toHaveBeenCalledWith('en')
  expect(screen.queryByRole('region')).toBeNull()
})

test('outside clicks and tabbing out dismiss the menu without hiding primary navigation', async () => {
  const user = userEvent.setup()
  renderHeader()
  await user.click(screen.getByRole('button', { name: '메뉴 열기' }))
  fireEvent.pointerDown(screen.getByRole('link', { name: '차트' }))
  expect(screen.queryByRole('region')).toBeNull()
  await user.click(screen.getByRole('button', { name: '메뉴 열기' }))
  await user.tab()
  await user.tab()
  await user.tab()
  expect(screen.queryByRole('region')).toBeNull()
  expect(document.activeElement).toBe(screen.getByRole('link', { name: '차트' }))
})

test.each(['USER', 'ADMIN'])('signed-in %s receives account actions directly in the mobile menu', async (role) => {
  const user = userEvent.setup()
  const handlers = renderHeader({
    accountTier: 'FREE', id: 'test-user', email: 'test@example.com', emailVerified: true,
    name: '테스트 사용자', nickname: '모바일 사용자', provider: 'google', role,
  })
  await user.click(screen.getByRole('button', { name: '메뉴 열기' }))
  const menu = within(screen.getByRole('region'))
  expect(menu.getByText('모바일 사용자')).toBeTruthy()
  expect(menu.getByRole('link', { name: '마이페이지' }).getAttribute('href')).toBe('/account')
  expect(menu.queryByRole('link', { name: '매매일지' })).toBeNull()
  expect(menu.queryAllByRole('link').some((link) => link.getAttribute('href') === '/admin')).toBe(role === 'ADMIN')
  expect(menu.queryAllByRole('link').some((link) => link.getAttribute('href') === 'https://monitoring.example.com')).toBe(role === 'ADMIN')
  await user.click(menu.getByRole('button', { name: '로그아웃' }))
  expect(handlers.onLogout).toHaveBeenCalledOnce()
  expect(screen.queryByRole('region')).toBeNull()
})

test('switching to desktop closes an open mobile menu and cleans up its listener', async () => {
  const user = userEvent.setup()
  let onResize = () => {}
  const media = {
    matches: true,
    addEventListener: vi.fn((_event, listener) => { onResize = listener }),
    removeEventListener: vi.fn(),
  }
  vi.stubGlobal('matchMedia', vi.fn(() => media))
  renderHeader()
  await user.click(screen.getByRole('button', { name: '메뉴 열기' }))
  act(() => { media.matches = false; onResize() })
  expect(screen.queryByRole('region')).toBeNull()
  expect(media.removeEventListener).toHaveBeenCalledWith('change', onResize)
})
