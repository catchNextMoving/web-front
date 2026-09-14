// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { BusinessFooter } from '../../src/modules/shell/components/BusinessFooter.tsx'
import { createTranslator } from '../../src/app/i18n.ts'

afterEach(() => cleanup())

describe('business footer localization', () => {
  test.each(['ko', 'en'] as const)('provides creator attribution and readable license links in %s', (locale) => {
    const t = createTranslator(locale)
    render(<MemoryRouter><BusinessFooter t={t} /></MemoryRouter>)

    expect(screen.getByRole('link', { name: 'TradingView Lightweight Charts™' }).getAttribute('href')).toBe('https://www.tradingview.com/')
    expect(screen.getByText('Copyright (с) 2025 TradingView, Inc.')).toBeTruthy()
    expect(screen.getByRole('link', { name: t('footer.chartLicense') }).getAttribute('href')).toBe('/licenses/lightweight-charts-LICENSE.txt')
    expect(screen.getByRole('link', { name: t('footer.chartNotice') }).getAttribute('href')).toBe('/licenses/lightweight-charts-NOTICE.txt')
  })

  test('renders the disclaimer in the active locale', () => {
    const { rerender } = render(
      <MemoryRouter>
        <BusinessFooter t={createTranslator('ko')} />
      </MemoryRouter>,
    )

    expect(screen.getByText(/본 서비스는 사용자가 업로드한 차트 이미지/)).toBeTruthy()

    rerender(
      <MemoryRouter>
        <BusinessFooter t={createTranslator('en')} />
      </MemoryRouter>,
    )

    expect(screen.getByText(/This service is a data tool that searches historical chart segments/)).toBeTruthy()
  })
})
