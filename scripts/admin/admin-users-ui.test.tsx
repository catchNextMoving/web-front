// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const api = vi.hoisted(() => ({ getEntitlement: vi.fn(), getUsers: vi.fn(), updateEntitlement: vi.fn() }))
vi.mock('../../src/modules/admin/users/api/adminUsers.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/modules/admin/users/api/adminUsers.ts')>(),
  adminUsersClient: api,
}))

import { createTranslator } from '../../src/app/i18n.ts'
import { AdminUsersPage } from '../../src/modules/admin/pages/AdminUsersPage.tsx'

const t = createTranslator('ko')
const props = {
  locale: 'ko' as const, onGoogleLogin: vi.fn(), onLocaleChange: vi.fn(), onLogout: vi.fn(), onWorkspaceClick: vi.fn(), t,
  user: { accountTier: 'FREE', email: 'admin@example.com', emailVerified: true, id: 'admin', name: 'Admin', provider: 'google', role: 'ADMIN' } as const,
}

beforeEach(() => {
  api.getUsers.mockReset().mockResolvedValue(userPage)
  api.getEntitlement.mockReset().mockResolvedValue(noSettingEntitlement)
  api.updateEntitlement.mockReset().mockResolvedValue({
    ...noSettingEntitlement, configuredTier: 'PAID', validFrom: '2026-09-22T01:00:00.000Z',
    validUntil: '2026-10-01T01:00:00.000Z', source: 'support-upgrade', updatedByUserId: 1,
    updatedAt: '2026-09-21T09:00:00Z',
  })
})
afterEach(cleanup)

test('search, selection, target confirmation, validation, and entitlement save stay user-scoped', async () => {
  api.getEntitlement.mockResolvedValue({ ...noSettingEntitlement, limits: { historyYears: 6, maxFills: 150_000, maxLedgerEvents: 300_000 } })
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/admin/users']}><AdminUsersPage {...props} /></MemoryRouter>)

  expect(await screen.findByText('trader@example.com')).toBeTruthy()
  expect(screen.getAllByText('FREE').length).toBeGreaterThan(0)
  expect(screen.getAllByText('PAID').length).toBeGreaterThan(0)
  await visitor.click(screen.getByRole('button', { name: /권한 관리 · trader@example.com · ID 108/ }))
  expect(await screen.findByText('설정 없음')).toBeTruthy()
  expect(screen.getByRole('heading', { name: '선택한 사용자' }).parentElement?.textContent).toContain('ID 108')
  expect(screen.getByText(/보존 기간과 건수 한도는 서버가 반환한 해당 사용자의 정책/)).toBeTruthy()
  expect(screen.getByText('최근 6년')).toBeTruthy()
  expect(screen.getByText('150,000')).toBeTruthy()
  expect(screen.getByText('300,000')).toBeTruthy()

  await visitor.selectOptions(screen.getByLabelText('설정할 매매일지 등급'), 'PAID')
  fireEvent.change(screen.getByLabelText('적용 시작 시각 (선택)'), { target: { value: '2026-10-01T10:00' } })
  fireEvent.change(screen.getByLabelText('만료 시각 (선택)'), { target: { value: '2026-09-30T10:00' } })
  expect(screen.getByRole('alert').textContent).toContain('만료 시각은')
  expect((screen.getByRole('button', { name: '권한 저장' }) as HTMLButtonElement).disabled).toBe(true)

  fireEvent.change(screen.getByLabelText('만료 시각 (선택)'), { target: { value: '2026-10-10T10:00' } })
  await visitor.type(screen.getByLabelText('설정 출처 (선택)'), 'support-upgrade')
  expect(screen.getByLabelText('설정 출처 (선택)').getAttribute('maxlength')).toBe('40')
  await visitor.click(screen.getByRole('checkbox', { name: /사용자 ID 108 · trader@example.com/ }))
  await visitor.click(screen.getByRole('button', { name: '권한 저장' }))

  await waitFor(() => expect(api.updateEntitlement).toHaveBeenCalledTimes(1))
  expect(api.updateEntitlement).toHaveBeenCalledWith(108, expect.objectContaining({
    tier: 'PAID', source: 'support-upgrade',
    validFrom: new Date('2026-10-01T10:00').toISOString(),
    validUntil: new Date('2026-10-10T10:00').toISOString(),
  }))
  expect(await screen.findByText(/매매일지 권한을 저장했습니다/)).toBeTruthy()
  expect((screen.getByRole('checkbox', { name: /사용자 ID 108 · trader@example.com/ }) as HTMLInputElement).checked).toBe(false)
})

test('admin effective paid is explained even when the configured tier is explicitly free', async () => {
  api.getEntitlement.mockResolvedValue({ ...noSettingEntitlement, userId: 1, configuredTier: 'FREE' })
  render(<MemoryRouter initialEntries={['/admin/users?userId=1']}><AdminUsersPage {...props} /></MemoryRouter>)
  expect(await screen.findByText('admin@example.com')).toBeTruthy()
  expect(await screen.findByText(/ADMIN 사용자는 설정된 등급과 관계없이/)).toBeTruthy()
  expect(screen.getByText('설정된 등급').parentElement?.textContent).toContain('FREE')
  expect(screen.getByText('현재 적용 등급').parentElement?.textContent).toContain('PAID')
})

test('search and numeric pagination reset selection and use server query state', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/admin/users?userId=108']}><AdminUsersPage {...props} /></MemoryRouter>)
  await screen.findByText('trader@example.com')
  const search = screen.getByLabelText('이메일, 닉네임 또는 이름')
  await visitor.type(search, 'kim')
  await visitor.click(screen.getByRole('button', { name: '검색' }))
  await waitFor(() => expect(api.getUsers).toHaveBeenLastCalledWith({ query: 'kim', page: 1, size: 20 }, expect.any(AbortSignal)))
  expect(screen.getByText('사용자를 선택하면 매매일지 권한을 조회합니다.')).toBeTruthy()
  await visitor.click(screen.getByRole('button', { name: '2페이지' }))
  await waitFor(() => expect(api.getUsers).toHaveBeenLastCalledWith({ query: 'kim', page: 2, size: 20 }, expect.any(AbortSignal)))
})

const users = [
  { userId: 108, email: 'trader@example.com', nickname: '차트복기', name: '김트레이더', role: 'USER', searchAccountTier: 'FREE', effectiveJournalTier: 'PAID' },
  { userId: 1, email: 'admin@example.com', nickname: '운영자', name: '관리자', role: 'ADMIN', searchAccountTier: 'FREE', effectiveJournalTier: 'PAID' },
] as const
const userPage = { items: users, page: 1, size: 20, totalItems: 21, totalPages: 2, hasPrevious: false, hasNext: true }
const noSettingEntitlement = {
  userId: 108, configuredTier: null, validFrom: null, validUntil: null, source: null,
  updatedByUserId: null, updatedAt: null, effectiveJournalTier: 'PAID',
  limits: { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 },
} as const
