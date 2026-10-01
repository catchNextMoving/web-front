// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const api = vi.hoisted(() => ({ getStatistics: vi.fn(), getEntitlement: vi.fn(), getUsers: vi.fn(), updateEntitlement: vi.fn() }))
vi.mock('../../src/modules/admin/users/api/adminUsers.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/modules/admin/users/api/adminUsers.ts')>(),
  adminUsersClient: api,
}))

import { createTranslator } from '../../src/app/i18n.ts'
import { AdminUsersPage } from '../../src/modules/admin/pages/AdminUsersPage.tsx'
import { createLoginRange } from '../../src/modules/admin/users/model/adminUserLoginPeriod.ts'

const t = createTranslator('ko')
const props = {
  locale: 'ko' as const, onGoogleLogin: vi.fn(), onLocaleChange: vi.fn(), onLogout: vi.fn(), onWorkspaceClick: vi.fn(), t,
  user: { accountTier: 'FREE', email: 'admin@example.com', emailVerified: true, id: 'admin', name: 'Admin', provider: 'google', role: 'ADMIN' } as const,
}

beforeEach(() => {
  api.getStatistics.mockReset().mockResolvedValue(statistics)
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
  await visitor.click(screen.getByRole('button', { name: /열기 · trader@example.com · ID 108/ }))
  expect(await screen.findByText('설정 없음')).toBeTruthy()
  expect(screen.getByRole('heading', { name: '매매일지 권한 ID 108' }).parentElement?.textContent).toContain('ID 108')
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
  expect(screen.queryByRole('heading', { name: '매매일지 권한 ID 108' })).toBeNull()
  await visitor.click(screen.getByRole('button', { name: '2페이지' }))
  await waitFor(() => expect(api.getUsers).toHaveBeenLastCalledWith({ query: 'kim', page: 2, size: 20 }, expect.any(AbortSignal)))
  expect(api.getStatistics).toHaveBeenCalledTimes(1)
})

test('four global statistics and per-user usage show Korean labels even with English locale', async () => {
  render(<MemoryRouter initialEntries={['/admin/users']}><AdminUsersPage {...props} locale="en" t={createTranslator('en')} /></MemoryRouter>)
  const section = screen.getByRole('region', { name: '전체 사용자 통계' })
  await within(section).findByText('1,234명')
  for (const [label, value] of [['최근 7일 로그인 유저', '0명'], ['최근 30일 로그인 유저', '25명'], ['최근 7일 신규 유저', '4명'], ['전체 유저', '1,234명']]) {
    expect(within(section).getByText(label).parentElement?.textContent).toContain(value)
  }
  expect(within(section).getByText(/서버 조회 기준:/).textContent).toContain('2026. 9. 28. 12:00')
  expect(within(section).getByRole('button', { name: '전체 유저 목록 보기' }).getAttribute('aria-pressed')).toBe('true')
  expect(within(section).queryByRole('button', { name: '최근 7일 신규 유저 목록 보기' })).toBeNull()
  expect(within(section).getByText('가입 기간 필터 필요').getAttribute('title')).toContain('백엔드에 가입 기간 필터가 필요합니다')
  const row = (await screen.findByText('trader@example.com')).closest('tr')!
  expect(within(row).getAllByRole('cell')).toHaveLength(14)
  for (const value of ['1,234회', '2', '0', '휴면', '—', '2026. 9. 21. 12:00']) {
    expect(within(row).getByRole('cell', { name: value, exact: true })).toBeTruthy()
  }
  expect(screen.queryByText(/최근 활동/)).toBeNull()
  expect(screen.queryByRole('button', { name: 'EN' })).toBeNull()
})

test('statistics failure can retry independently while the user list and selection remain usable', async () => {
  api.getStatistics.mockRejectedValueOnce(new Error('API unavailable'))
  const visitor = userEvent.setup()
  render(<MemoryRouter><AdminUsersPage {...props} /></MemoryRouter>)
  const section = screen.getByRole('region', { name: '전체 사용자 통계' })
  expect(await within(section).findByRole('alert')).toBeTruthy()
  await visitor.click(await screen.findByRole('button', { name: /열기 · trader@example.com/ }))
  expect(await screen.findByText('설정 없음')).toBeTruthy()
  await visitor.click(within(section).getByRole('button', { name: '다시 시도' }))
  expect(await within(section).findByText('1,234명')).toBeTruthy()
  expect(api.getUsers).toHaveBeenCalledTimes(1)
  expect(api.getEntitlement).toHaveBeenCalledTimes(1)
})

test('pending statistics keep the user list available and abort on unmount', async () => {
  api.getStatistics.mockImplementation(() => new Promise(() => {}))
  const { unmount } = render(<MemoryRouter><AdminUsersPage {...props} /></MemoryRouter>)
  expect(screen.getByText('사용자 통계를 불러오는 중입니다.')).toBeTruthy()
  expect((screen.getByRole('button', { name: '통계 새로고침' }) as HTMLButtonElement).disabled).toBe(true)
  await screen.findByText('trader@example.com')
  const signal = api.getStatistics.mock.calls[0][0] as AbortSignal
  unmount()
  expect(signal.aborted).toBe(true)
})

test('an empty directory and zero global statistics are valid successful responses', async () => {
  api.getUsers.mockResolvedValue({ ...userPage, items: [], totalItems: 0, totalPages: 0, hasNext: false })
  api.getStatistics.mockResolvedValue({ ...statistics, loginUserCountLast30Days: 0, newUserCountLast7Days: 0, totalUserCount: 0 })
  render(<MemoryRouter><AdminUsersPage {...props} /></MemoryRouter>)
  expect(await screen.findByText('조건에 맞는 사용자가 없습니다.')).toBeTruthy()
  const section = screen.getByRole('region', { name: '전체 사용자 통계' })
  expect(within(section).getAllByText('0명')).toHaveLength(4)
  expect(screen.queryByRole('alert')).toBeNull()
})

test('statistics stay visible when the user list fails and retry only reloads the list', async () => {
  api.getUsers.mockRejectedValueOnce(new Error('list unavailable'))
  render(<MemoryRouter><AdminUsersPage {...props} /></MemoryRouter>)
  await screen.findByRole('alert')
  expect(await screen.findByText('1,234명')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
  expect(await screen.findByText('trader@example.com')).toBeTruthy()
  expect(api.getStatistics).toHaveBeenCalledTimes(1)
})

test('statistics refresh keeps the selected user and loads the new server snapshot', async () => {
  render(<MemoryRouter initialEntries={['/admin/users?userId=108']}><AdminUsersPage {...props} /></MemoryRouter>)
  await screen.findByText('설정 없음')
  api.getStatistics.mockResolvedValue({ ...statistics, totalUserCount: 2000 })
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: '통계 새로고침' })) })
  expect(await screen.findByText('2,000명')).toBeTruthy()
  expect(screen.getByRole('heading', { name: '매매일지 권한 ID 108' })).toBeTruthy()
  expect(api.getUsers).toHaveBeenCalledTimes(1)
})

test('entitlement expands directly below its user row, closes, and switches users with a fresh confirmation', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter><AdminUsersPage {...props} /></MemoryRouter>)
  const traderRow = (await screen.findByText('trader@example.com')).closest('tr')!
  expect(api.getEntitlement).not.toHaveBeenCalled()
  const open = within(traderRow).getByRole('button', { name: /열기/ })
  expect(open.getAttribute('aria-expanded')).toBe('false')
  await visitor.click(open)
  const detail = await screen.findByRole('region', { name: '매매일지 권한 · trader@example.com' })
  await within(detail).findByText('설정 없음')
  expect(traderRow.nextElementSibling).toBe(detail.closest('tr'))
  expect(traderRow.nextElementSibling?.nextElementSibling?.textContent).toContain('admin@example.com')
  const close = within(traderRow).getByRole('button', { name: /접기/ })
  expect(close.getAttribute('aria-expanded')).toBe('true')
  expect(close.getAttribute('aria-controls')).toBe(detail.id)
  await visitor.click(within(detail).getByRole('checkbox', { name: /사용자 ID 108/ }))

  await visitor.click(screen.getByRole('button', { name: /열기 · admin@example.com/ }))
  const adminDetail = await screen.findByRole('region', { name: '매매일지 권한 · admin@example.com' })
  expect(screen.queryByRole('region', { name: '매매일지 권한 · trader@example.com' })).toBeNull()
  await within(adminDetail).findByRole('checkbox', { name: /사용자 ID 1/ })
  expect((within(adminDetail).getByRole('checkbox') as HTMLInputElement).checked).toBe(false)

  await visitor.click(screen.getByRole('button', { name: /접기 · admin@example.com/ }))
  expect(screen.queryByRole('region', { name: '매매일지 권한 · admin@example.com' })).toBeNull()
  expect(traderRow.nextElementSibling?.textContent).toContain('admin@example.com')
})

test('inline entitlement loading and errors stay under the selected row without hiding other users', async () => {
  let fail!: (reason: Error) => void
  api.getEntitlement.mockImplementation(() => new Promise((_, reject) => { fail = reject }))
  render(<MemoryRouter><AdminUsersPage {...props} /></MemoryRouter>)
  const row = (await screen.findByText('trader@example.com')).closest('tr')!
  fireEvent.click(within(row).getByRole('button'))
  const detail = await screen.findByRole('region', { name: '매매일지 권한 · trader@example.com' })
  expect(within(detail).getByText('매매일지 권한을 불러오는 중입니다.')).toBeTruthy()
  expect(row.nextElementSibling).toBe(detail.closest('tr'))
  expect(screen.getByText('admin@example.com')).toBeTruthy()
  await act(async () => { fail(new Error('unavailable')) })
  expect(within(detail).getByRole('alert').textContent).toContain('매매일지 권한을 불러오지 못했습니다.')
  expect(screen.getByRole('button', { name: /열기 · admin@example.com/ })).toBeTruthy()
})

test('emails display at most 30 characters while the full target remains available for confirmation', async () => {
  const fullEmail = 'community-test-ec6be803-4654-4baf-8ae2-7b780c8db43d@example.com'
  const boundaryEmail = `${'a'.repeat(18)}@example.com`
  api.getUsers.mockResolvedValue({ ...userPage, items: [
    { ...users[0], email: fullEmail }, { ...users[1], email: boundaryEmail },
  ] })
  const visitor = userEvent.setup()
  render(<MemoryRouter><AdminUsersPage {...props} /></MemoryRouter>)
  const open = await screen.findByRole('button', { name: `열기 · ${fullEmail} · ID 108` })
  expect(open.textContent).toBe('열기')
  const emailCell = within(open.closest('tr')!).getAllByRole('cell')[2]
  expect(Array.from(emailCell.textContent!).length).toBe(30)
  expect(emailCell.textContent).toMatch(/…$/)
  expect(emailCell.getAttribute('title')).toBe(fullEmail)
  expect(screen.getByText(boundaryEmail).textContent).toBe(boundaryEmail)

  await visitor.click(open)
  const confirmation = await screen.findByRole('checkbox', { name: new RegExp(fullEmail) })
  expect(confirmation.closest('label')?.textContent).toContain(emailCell.textContent)
  expect(confirmation.closest('label')?.textContent).not.toContain(fullEmail)
  expect(screen.getByRole('button', { name: `접기 · ${fullEmail} · ID 108` }).textContent).toBe('접기')
  expect(screen.queryByRole('heading', { name: '선택한 사용자' })).toBeNull()
  const policy = screen.getByText('적용 내역 및 보존 정책').closest('details')!
  expect(policy.open).toBe(false)
  await visitor.click(screen.getByText('적용 내역 및 보존 정책'))
  expect(policy.open).toBe(true)
  expect(within(policy).getByText('마지막 변경 관리자 ID')).toBeTruthy()
  await visitor.selectOptions(screen.getByLabelText('설정할 매매일지 등급'), 'PAID')
  await visitor.click(confirmation)
  await visitor.click(screen.getByRole('button', { name: '권한 저장' }))
  await waitFor(() => expect(api.updateEntitlement).toHaveBeenCalledWith(108, { tier: 'PAID', validFrom: null, validUntil: null }))
})

test('login cards reset page and entitlement selection, preserve the range through search and pagination, and clear back to all users', async () => {
  api.getUsers.mockImplementation(async (input) => ({ ...userPage, page: input.page, totalItems: 41, totalPages: 3 }))
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/admin/users?page=2&userId=108']}><AdminUsersPage {...props} /></MemoryRouter>)
  await screen.findByText('설정 없음')
  const card = screen.getByRole('button', { name: '최근 7일 로그인 유저 목록 보기' })
  await visitor.click(card)
  const range = { lastLoginFrom: '2026-09-21T03:00:00.000Z', lastLoginTo: statistics.asOf }
  await waitFor(() => expect(api.getUsers).toHaveBeenLastCalledWith({ ...range, query: '', page: 1, size: 20 }, expect.any(AbortSignal)))
  expect(screen.queryByRole('region', { name: '매매일지 권한 · trader@example.com' })).toBeNull()
  expect(card.getAttribute('aria-pressed')).toBe('true')
  expect(await screen.findByText('검색 결과 41명')).toBeTruthy()
  expect(screen.queryByText(/조회 기간:/)).toBeNull()
  expect(screen.queryByRole('button', { name: '전체 유저 보기' })).toBeNull()
  await visitor.click(screen.getByRole('button', { name: '2페이지' }))
  await waitFor(() => expect(api.getUsers).toHaveBeenLastCalledWith({ ...range, query: '', page: 2, size: 20 }, expect.any(AbortSignal)))
  await visitor.type(screen.getByLabelText('이메일, 닉네임 또는 이름'), 'kim')
  await visitor.click(screen.getByRole('button', { name: '검색' }))
  await waitFor(() => expect(api.getUsers).toHaveBeenLastCalledWith({ ...range, query: 'kim', page: 1, size: 20 }, expect.any(AbortSignal)))
  await visitor.click(screen.getByRole('button', { name: '3페이지' }))
  await visitor.click(screen.getByRole('button', { name: '최근 30일 로그인 유저 목록 보기' }))
  await waitFor(() => expect(api.getUsers).toHaveBeenLastCalledWith({ lastLoginFrom: '2026-08-29T03:00:00.000Z', lastLoginTo: statistics.asOf, query: 'kim', page: 1, size: 20 }, expect.any(AbortSignal)))
  await visitor.click(await screen.findByRole('button', { name: /열기 · trader@example.com/ }))
  await screen.findByRole('region', { name: '매매일지 권한 · trader@example.com' })
  await visitor.click(screen.getByRole('button', { name: '전체 유저 목록 보기' }))
  await waitFor(() => expect(api.getUsers).toHaveBeenLastCalledWith({ query: '', page: 1, size: 20 }, expect.any(AbortSignal)))
  expect((screen.getByLabelText('이메일, 닉네임 또는 이름') as HTMLInputElement).value).toBe('')
  expect(screen.queryByRole('region', { name: '매매일지 권한 · trader@example.com' })).toBeNull()
  expect(screen.getByRole('button', { name: '전체 유저 목록 보기' }).getAttribute('aria-pressed')).toBe('true')
  expect(screen.queryByText(/조회 기간:/)).toBeNull()
  expect(api.getStatistics).toHaveBeenCalledTimes(1)
})

test('a bookmarked login range is preserved across statistics refresh and list retry until the card is chosen again', async () => {
  const range = { lastLoginFrom: '2026-09-21T03:00:00.000Z', lastLoginTo: statistics.asOf }
  const params = new URLSearchParams({ ...range, loginPeriod: '7', page: '2', query: 'kim' })
  api.getUsers.mockImplementation(async (input) => ({ ...userPage, page: input.page, totalItems: 41, totalPages: 3 }))
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={[`/admin/users?${params}`]}><AdminUsersPage {...props} /></MemoryRouter>)
  await screen.findByText('trader@example.com')
  expect(api.getUsers).toHaveBeenLastCalledWith({ ...range, query: 'kim', page: 2, size: 20 }, expect.any(AbortSignal))
  api.getStatistics.mockResolvedValue({ ...statistics, asOf: '2026-09-30T03:00:00.123456Z' })
  await visitor.click(screen.getByRole('button', { name: '통계 새로고침' }))
  await screen.findByText(/서버 조회 기준: 2026. 9. 30./)
  expect(api.getUsers).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('button', { name: '최근 7일 로그인 유저 목록 보기' }).getAttribute('aria-pressed')).toBe('true')
  api.getUsers.mockRejectedValueOnce(new Error('list unavailable'))
  await visitor.click(screen.getByRole('button', { name: '3페이지' }))
  await screen.findByRole('alert')
  await visitor.click(screen.getByRole('button', { name: '다시 시도' }))
  await waitFor(() => expect(api.getUsers).toHaveBeenLastCalledWith({ ...range, query: 'kim', page: 3, size: 20 }, expect.any(AbortSignal)))
  await screen.findByText('trader@example.com')
  await visitor.click(screen.getByRole('button', { name: '최근 7일 로그인 유저 목록 보기' }))
  await waitFor(() => expect(api.getUsers).toHaveBeenLastCalledWith({ query: 'kim', page: 1, size: 20, lastLoginFrom: '2026-09-23T03:00:00.123456Z', lastLoginTo: '2026-09-30T03:00:00.123456Z' }, expect.any(AbortSignal)))
})

test('an empty login period uses the server result even when the earlier statistics count was nonzero', async () => {
  api.getUsers.mockImplementation(async (input) => input.lastLoginFrom
    ? { ...userPage, items: [], totalItems: 0, totalPages: 0, hasNext: false }
    : userPage)
  render(<MemoryRouter><AdminUsersPage {...props} /></MemoryRouter>)
  fireEvent.click(await screen.findByRole('button', { name: '최근 30일 로그인 유저 목록 보기' }))
  expect(await screen.findByText('조건에 맞는 사용자가 없습니다.')).toBeTruthy()
  expect(screen.getByText('검색 결과 0명')).toBeTruthy()
  expect(screen.getByText('25명')).toBeTruthy()
  expect(screen.queryByRole('button', { name: '2페이지' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '전체 유저 목록 보기' }))
  expect(await screen.findByText('trader@example.com')).toBeTruthy()
})

test('an old list request cannot replace the chosen login period after it is aborted', async () => {
  let resolveAll!: (page: typeof userPage) => void
  api.getUsers.mockImplementationOnce(() => new Promise((resolve) => { resolveAll = resolve }))
    .mockResolvedValue({ ...userPage, items: [users[0]], totalItems: 1, totalPages: 1, hasNext: false })
  render(<MemoryRouter><AdminUsersPage {...props} /></MemoryRouter>)
  fireEvent.click(await screen.findByRole('button', { name: '최근 7일 로그인 유저 목록 보기' }))
  expect(await screen.findByText('검색 결과 1명')).toBeTruthy()
  expect((api.getUsers.mock.calls[0][1] as AbortSignal).aborted).toBe(true)
  await act(async () => { resolveAll(userPage) })
  expect(screen.getByText('검색 결과 1명')).toBeTruthy()
  expect(screen.queryByRole('button', { name: /열기 · admin@example.com/ })).toBeNull()
})

test('login ranges subtract exact UTC days and keep server fractional-second precision', () => {
  expect(createLoginRange(7, '2026-09-28T03:00:00.123456789Z')).toEqual({ lastLoginFrom: '2026-09-21T03:00:00.123456789Z', lastLoginTo: '2026-09-28T03:00:00.123456789Z' })
  expect(createLoginRange(30, '2026-09-28T03:00:00Z')).toEqual({ lastLoginFrom: '2026-08-29T03:00:00.000Z', lastLoginTo: '2026-09-28T03:00:00Z' })
  expect(createLoginRange(7, 'invalid')).toBeNull()
})

const users = [
  { userId: 108, email: 'trader@example.com', nickname: '차트복기', name: '김트레이더', role: 'USER', searchAccountTier: 'FREE', effectiveJournalTier: 'PAID', status: 'DORMANT', createdAt: '2026-09-21T03:00:00Z', lastLoginAt: null, searchRequestCount: 1234, communityPostCount: 2, communityCommentCount: 0 },
  { userId: 1, email: 'admin@example.com', nickname: '운영자', name: '관리자', role: 'ADMIN', searchAccountTier: 'FREE', effectiveJournalTier: 'PAID', status: 'ACTIVE', createdAt: null, lastLoginAt: '2026-09-28T03:00:00Z', searchRequestCount: 0, communityPostCount: 0, communityCommentCount: 0 },
] as const
const userPage = { items: users, page: 1, size: 20, totalItems: 21, totalPages: 2, hasPrevious: false, hasNext: true }
const statistics = { asOf: '2026-09-28T03:00:00Z', loginUserCountLast7Days: 0, loginUserCountLast30Days: 25, newUserCountLast7Days: 4, totalUserCount: 1234 }
const noSettingEntitlement = {
  userId: 108, configuredTier: null, validFrom: null, validUntil: null, source: null,
  updatedByUserId: null, updatedAt: null, effectiveJournalTier: 'PAID',
  limits: { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 },
} as const
