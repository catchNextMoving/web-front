// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, test } from 'vitest'
import { createTranslator } from '../../src/app/i18n.ts'
import { TradingJournalSetupGuidePage } from '../../src/modules/trading-journal/pages/TradingJournalSetupGuidePage.tsx'

afterEach(cleanup)

test.each(['ko', 'en'] as const)('%s guide is public and switches between official web and app screenshots', async (locale) => {
  const visitor = userEvent.setup()
  const t = createTranslator(locale)
  render(<MemoryRouter><TradingJournalSetupGuidePage locale={locale} t={t} user={null}
    onGoogleLogin={() => {}} onLocaleChange={() => {}} onLogout={() => {}} onWorkspaceClick={() => {}} /></MemoryRouter>)
  expect(screen.getByRole('heading', { level: 1, name: t('journal.guide.title') })).toBeTruthy()
  const guide = within(screen.getByRole('main'))
  expect(guide.getAllByRole('img').map((img) => img.getAttribute('src'))).toEqual([
    '/images/binance-api-guide/web-account.png', '/images/binance-api-guide/web-create.png', '/images/binance-api-guide/web-key-type.png',
  ])
  await visitor.click(screen.getByRole('button', { name: t('journal.guide.app') }))
  expect(screen.getByRole('button', { name: t('journal.guide.app') }).getAttribute('aria-pressed')).toBe('true')
  expect(guide.getAllByRole('img').map((img) => img.getAttribute('src'))).toEqual([
    '/images/binance-api-guide/app-more.png', '/images/binance-api-guide/app-services.png', '/images/binance-api-guide/app-create.jpeg',
  ])
  expect(screen.getByText(t('journal.guide.permissions.disable'))).toBeTruthy()
  expect(screen.getByText(t('journal.connection.encrypted'))).toBeTruthy()
  expect(screen.getByRole('link', { name: new RegExp(t('journal.guide.register.cta')) }).getAttribute('href')).toBe('/trading-journal')
  expect(screen.getByRole('link', { name: new RegExp(t('journal.guide.source')) }).getAttribute('href')).toBe('https://www.binance.com/en/support/faq/detail/360002502072')
})
