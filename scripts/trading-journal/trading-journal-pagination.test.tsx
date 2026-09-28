// @vitest-environment jsdom

import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { createTranslator } from '../../src/app/i18n.ts'
import { JournalPagination } from '../../src/modules/trading-journal/components/JournalPagination.tsx'

afterEach(cleanup)

test.each([12, 18])('episode page %i advances to the next group start, page 21', async (currentPage) => {
  const onPageChange = vi.fn()
  const user = userEvent.setup()
  render(<JournalPagination ariaLabel="포지션 에피소드 페이지" currentPage={currentPage} groupNavigation
    onPageChange={onPageChange} t={createTranslator('ko')} totalPages={95} />)

  const pagination = screen.getByRole('navigation', { name: '포지션 에피소드 페이지' })
  expect(within(pagination).getByRole('button', { name: `${currentPage}페이지` }).getAttribute('aria-current')).toBe('page')
  expect(within(pagination).getAllByRole('button').slice(2, 12).map((button) => button.textContent)).toEqual(
    ['11', '12', '13', '14', '15', '16', '17', '18', '19', '20'],
  )
  await user.click(within(pagination).getByRole('button', { name: '다음 10페이지 묶음' }))
  expect(onPageChange).toHaveBeenLastCalledWith(21)
  await user.click(within(pagination).getByRole('button', { name: '이전 10페이지 묶음' }))
  expect(onPageChange).toHaveBeenLastCalledWith(1)
  await user.click(within(pagination).getByRole('button', { name: '첫 페이지' }))
  expect(onPageChange).toHaveBeenLastCalledWith(1)
  await user.click(within(pagination).getByRole('button', { name: '마지막 페이지' }))
  expect(onPageChange).toHaveBeenLastCalledWith(95)
})

test('the final page group has no next group, but can jump to its last page', async () => {
  const onPageChange = vi.fn()
  const user = userEvent.setup()
  render(<JournalPagination ariaLabel="Episodes" currentPage={23} groupNavigation
    onPageChange={onPageChange} t={createTranslator('ko')} totalPages={25} />)
  expect((screen.getByRole('button', { name: '다음 10페이지 묶음' }) as HTMLButtonElement).disabled).toBe(true)
  await user.click(screen.getByRole('button', { name: '마지막 페이지' }))
  expect(onPageChange).toHaveBeenCalledWith(25)
})

test('ledger and wallet pagination retain single-page previous and next controls', async () => {
  const onPageChange = vi.fn()
  const user = userEvent.setup()
  render(<JournalPagination ariaLabel="Ledger" currentPage={12} onPageChange={onPageChange}
    t={createTranslator('en')} totalPages={95} />)
  expect(screen.queryByRole('button', { name: 'First page' })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Next' }))
  expect(onPageChange).toHaveBeenLastCalledWith(13)
  await user.click(screen.getByRole('button', { name: 'Previous' }))
  expect(onPageChange).toHaveBeenLastCalledWith(11)
})
