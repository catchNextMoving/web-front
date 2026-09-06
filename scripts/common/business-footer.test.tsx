// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { BusinessFooter } from '../../src/components/BusinessFooter.tsx'
import { createTranslator } from '../../src/i18n/messages.ts'

afterEach(() => cleanup())

describe('business footer localization', () => {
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
