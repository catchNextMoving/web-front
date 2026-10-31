// @vitest-environment jsdom

import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, test, vi } from 'vitest'
import { createTranslator } from '../../src/app/i18n'
import { HomePage } from '../../src/modules/home/pages/HomePage'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test.each(['ko', 'en'] as const)('the %s story returns to the top without clearing a selected file or starting a search', async (locale) => {
  const user = userEvent.setup()
  const t = createTranslator(locale)
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: locale === 'en' })))
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
  const file = new File(['chart'], 'my-chart.png', { type: 'image/png' })
  const onSearch = vi.fn()
  const onFileChange = vi.fn()
  const props = {
    canSearch: false,
    file: null,
    locale,
    onDrop: vi.fn(),
    onFileChange,
    onGoogleLogin: vi.fn(),
    onLocaleChange: vi.fn(),
    onLogout: vi.fn(),
    onRemoveFile: vi.fn(),
    onSearch,
    onWorkspaceClick: vi.fn(),
    previewUrl: null,
    status: 'idle' as const,
    t,
    user: { id: '1', name: 'Tester', email: 'tester@example.com', emailVerified: true, accountTier: 'FREE', provider: 'google' } as import('../../src/modules/auth/api').AuthUser,
  }
  const { rerender } = render(<MemoryRouter><HomePage {...props} /></MemoryRouter>)
  const landingSwitch = screen.getByRole('navigation', { name: t('landing.switch.label') })
  expect(within(landingSwitch).getByRole('link', { name: t('nav.analysis') }).getAttribute('href')).toBe('/')
  expect(within(landingSwitch).getByRole('link', { name: t('nav.tradingJournal') }).getAttribute('href')).toBe('/trading-journal/intro')
  const input = screen.getByLabelText(t('upload.browse')) as HTMLInputElement
  await user.upload(input, file)
  expect(onFileChange).toHaveBeenCalledOnce()

  rerender(<MemoryRouter><HomePage {...props} canSearch file={file} previewUrl="blob:test-chart" /></MemoryRouter>)
  const story = document.getElementById('why-history')!
  const scrollIntoView = vi.fn()
  Object.defineProperty(story, 'scrollIntoView', { configurable: true, value: scrollIntoView })
  await user.click(screen.getByRole('link', { name: t('home.story.explore') }))
  expect(document.activeElement).toBe(story)
  expect(scrollIntoView).toHaveBeenCalledWith({ behavior: locale === 'en' ? 'instant' : 'smooth', block: 'start' })
  expect(input.files?.[0]).toBe(file)

  await user.click(screen.getByRole('button', { name: t('home.story.cta.button') }))

  expect(document.activeElement).toBe(input)
  expect(input.files?.[0]).toBe(file)
  expect(onSearch).not.toHaveBeenCalled()
  expect(props.onRemoveFile).not.toHaveBeenCalled()
  expect(scrollTo).toHaveBeenCalledWith({ behavior: locale === 'en' ? 'instant' : 'smooth', top: 0 })
  expect(screen.getByText(`${t('upload.selected')}: my-chart.png`)).toBeTruthy()

  await user.click(screen.getByRole('button', { name: t('search.cta') }))
  expect(onSearch).toHaveBeenCalledOnce()
})
