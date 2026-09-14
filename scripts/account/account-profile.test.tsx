// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../src/modules/account/communityActivity/components/AccountCommunityActivity.tsx', () => ({
  AccountCommunityActivity: () => null,
}))

import { createTranslator } from '../../src/app/i18n.ts'
import { AuthApiError, type AuthUser } from '../../src/modules/auth/api/auth.ts'
import { AccountPage } from '../../src/modules/account/pages/AccountPage.tsx'

const t = createTranslator('ko')
const baseUser: AuthUser = {
  accountTier: 'FREE',
  email: 'user@example.com',
  emailVerified: true,
  id: 'google-sub',
  name: 'Google Name',
  nickname: '기존 닉네임',
  phoneNumber: '+821011112222',
  provider: 'google',
  status: 'active',
}

afterEach(() => {
  cleanup()
})

describe('account profile editor', () => {
  test.each([
    ['PAID', 'user', 0, 'account.tier.paid'],
    ['FREE', 'admin', 10000, 'account.tier.free'],
  ] as const)('shows %s tier separately from %s permissions and balance', (accountTier, role, tokenBalance, key) => {
    renderAccount({ user: { ...baseUser, accountTier, role, tokenBalance } })
    expect(screen.getByText(t('account.tier'))).not.toBeNull()
    expect(screen.getByText(t(key))).not.toBeNull()
    expect(screen.queryByRole('textbox', { name: t('account.tier') })).toBeNull()
  })
  test('shows read-only account data and editable profile rows without rendering account status', () => {
    renderAccount()

    expect(screen.getByText(baseUser.name)).not.toBeNull()
    expect(screen.getByText(baseUser.email)).not.toBeNull()
    expect((screen.getByRole('textbox', { name: t('account.nickname') }) as HTMLInputElement).value)
      .toBe(baseUser.nickname)
    expect((screen.getByRole('textbox', { name: t('account.phoneNumber') }) as HTMLInputElement).value)
      .toBe('01011112222')
    expect(screen.getByRole('combobox', {
      name: t('account.phoneCountryCode'),
    }).textContent).toContain('+82')
    expect(screen.queryByText('active')).toBeNull()
    expect(screen.getAllByText(t('account.temporarilyUnavailable'))).toHaveLength(4)
  })

  test('normalizes and saves changed nickname and phone fields', async () => {
    const user = userEvent.setup()
    const updatedUser = {
      ...baseUser,
      nickname: '새 닉네임',
      nicknameChangeAvailableAt: '2099-09-02T00:00:00Z',
      phoneNumber: '+821012345678',
    }
    const onProfileUpdate = vi.fn().mockResolvedValue(updatedUser)
    const showToast = vi.fn()
    renderAccount({ onProfileUpdate, showToast })

    const nicknameInput = screen.getByRole('textbox', { name: t('account.nickname') })
    const phoneInput = screen.getByRole('textbox', { name: t('account.phoneNumber') })
    await user.clear(nicknameInput)
    await user.type(nicknameInput, '  새   닉네임  ')
    await user.clear(phoneInput)
    await user.type(phoneInput, '010-1234-5678')
    expect((phoneInput as HTMLInputElement).value).toBe('01012345678')
    await user.click(screen.getByRole('button', { name: t('account.profileSave') }))

    await waitFor(() => expect(onProfileUpdate).toHaveBeenCalledWith({
      nickname: '새 닉네임',
      phoneNumber: '+821012345678',
    }))
    expect(showToast).toHaveBeenCalledWith(t('account.profileSaveSuccess'), 'success')
  })

  test('locks nickname during cooldown while allowing phone updates', async () => {
    const user = userEvent.setup()
    const onProfileUpdate = vi.fn().mockResolvedValue({
      ...baseUser,
      phoneNumber: '+821033334444',
    })
    renderAccount({
      onProfileUpdate,
      user: {
        ...baseUser,
        nicknameChangeAvailableAt: '2099-09-02T00:00:00Z',
      },
    })

    const nicknameInput = screen.getByRole('textbox', { name: t('account.nickname') })
    expect((nicknameInput as HTMLInputElement).disabled).toBe(true)

    const phoneInput = screen.getByRole('textbox', { name: t('account.phoneNumber') })
    await user.clear(phoneInput)
    await user.type(phoneInput, '010-3333-4444')
    await user.click(screen.getByRole('button', { name: t('account.profileSave') }))

    await waitFor(() => expect(onProfileUpdate).toHaveBeenCalledWith({
      phoneNumber: '+821033334444',
    }))
  })

  test('supports international numbers through the country calling code selector', async () => {
    const user = userEvent.setup()
    const onProfileUpdate = vi.fn().mockResolvedValue({
      ...baseUser,
      phoneNumber: '+442079460958',
    })
    renderAccount({ onProfileUpdate })

    await user.click(screen.getByRole('combobox', { name: t('account.phoneCountryCode') }))
    await user.click(screen.getByRole('option', { name: /\(\+44\)/ }))
    const phoneInput = screen.getByRole('textbox', { name: t('account.phoneNumber') })
    await user.clear(phoneInput)
    await user.type(phoneInput, '20-7946-0958')
    expect((phoneInput as HTMLInputElement).value).toBe('2079460958')
    await user.click(screen.getByRole('button', { name: t('account.profileSave') }))

    await waitFor(() => expect(onProfileUpdate).toHaveBeenCalledWith({
      phoneNumber: '+442079460958',
    }))
  })

  test('supports arrow-key navigation in the country calling code selector', async () => {
    const user = userEvent.setup()
    renderAccount()
    const trigger = screen.getByRole('combobox', { name: t('account.phoneCountryCode') })
    trigger.focus()

    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(document.activeElement).toBe(
      screen.getByRole('option', { name: /\(\+82\)/ }),
    ))
    await user.keyboard('{ArrowDown}{Enter}')

    expect(trigger.textContent).toContain('+1')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  test('rejects a number that is invalid for the selected country', async () => {
    const user = userEvent.setup()
    const onProfileUpdate = vi.fn().mockResolvedValue(baseUser)
    renderAccount({ onProfileUpdate })
    const phoneInput = screen.getByRole('textbox', { name: t('account.phoneNumber') })

    await user.clear(phoneInput)
    await user.type(phoneInput, '123')
    await user.click(screen.getByRole('button', { name: t('account.profileSave') }))

    expect((await screen.findByRole('alert')).textContent).toBe(t('account.phoneNumberInvalid'))
    expect(onProfileUpdate).not.toHaveBeenCalled()
  })

  test('keeps the form open and identifies a duplicate nickname', async () => {
    const user = userEvent.setup()
    const onProfileUpdate = vi.fn().mockRejectedValue(new AuthApiError({
      code: 'NICKNAME_ALREADY_EXISTS',
      details: { parameter: 'nickname' },
      message: 'Nickname is already in use.',
      status: 409,
    }))
    renderAccount({ onProfileUpdate })

    const nicknameInput = screen.getByRole('textbox', { name: t('account.nickname') })
    await user.clear(nicknameInput)
    await user.type(nicknameInput, '중복 닉네임')
    await user.click(screen.getByRole('button', { name: t('account.profileSave') }))

    expect((await screen.findByRole('alert')).textContent).toBe(t('account.nicknameAlreadyExists'))
    expect(screen.getByRole('textbox', { name: t('account.nickname') })).not.toBeNull()
  })
})

function renderAccount({
  onProfileUpdate = vi.fn().mockResolvedValue(baseUser),
  showToast = vi.fn(),
  user = baseUser,
}: {
  onProfileUpdate?: (input: { nickname?: string; phoneNumber?: string }) => Promise<AuthUser>
  showToast?: (message: string, tone?: 'error' | 'info' | 'success') => void
  user?: AuthUser
} = {}) {
  return render(
    <MemoryRouter>
      <AccountPage
        locale="ko"
        onGoogleLogin={vi.fn()}
        onLocaleChange={vi.fn()}
        onLogout={vi.fn()}
        onProfileUpdate={onProfileUpdate}
        onWorkspaceClick={vi.fn()}
        showToast={showToast}
        t={t}
        user={user}
      />
    </MemoryRouter>,
  )
}
