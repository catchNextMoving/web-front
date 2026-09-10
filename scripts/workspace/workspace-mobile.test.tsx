// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { defaultSearchPreferences } from '../../src/modules/search/model/searchPreferences.ts'
import { createTranslator } from '../../src/app/i18n.ts'
import type { ChatThread } from '../../src/modules/workspace/api/chat.ts'
import { WorkspacePage } from '../../src/modules/workspace/pages/WorkspacePage.tsx'

const t = createTranslator('ko')
const thread: ChatThread = {
  createdAt: 1, id: 14, lastMessageAt: 1, lastMessagePreview: '', messageCount: 2,
  status: 'ACTIVE', title: '모바일 테스트 세션', updatedAt: 1,
}
let media: EventTarget & { matches: boolean }
const originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close')

beforeEach(() => {
  media = Object.assign(new EventTarget(), { matches: true })
  vi.stubGlobal('matchMedia', vi.fn(() => media))
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: function (this: HTMLDialogElement) {
    this.open = true
    this.querySelector<HTMLElement>('button')?.focus()
  } })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: function (this: HTMLDialogElement) { this.open = false } })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  for (const [key, descriptor] of [['showModal', originalShowModal], ['close', originalClose]] as const) {
    if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, key, descriptor)
    else Reflect.deleteProperty(HTMLDialogElement.prototype, key)
  }
})

test('mobile sessions are reachable, selection invokes the existing callback and restores focus', async () => {
  const user = userEvent.setup()
  const props = renderWorkspace()
  expect(screen.queryByRole('complementary', { name: t('workspace.history') })).toBeNull()
  const trigger = screen.getByRole('button', { name: t('workspace.history') })
  expect(trigger.textContent).toBe('')
  expect(screen.queryByText(t('workspace.title'))).toBeNull()
  await user.click(screen.getByRole('button', { name: `+ ${t('workspace.newSearch')}` }))
  expect(props.onNewAnalysis).toHaveBeenCalledOnce()
  await user.click(trigger)
  const drawer = screen.getByRole('dialog', { name: t('workspace.history') })
  await user.click(within(drawer).getByRole('button', { name: /모바일 테스트 세션/ }))
  expect(props.onThreadSelect).toHaveBeenCalledWith(thread)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(trigger)
})

test('new analysis, backdrop and native Escape cancellation dismiss the drawer', async () => {
  const user = userEvent.setup()
  const props = renderWorkspace()
  const trigger = screen.getByRole('button', { name: t('workspace.history') })
  await user.click(trigger)
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: t('workspace.newSearch'), exact: true }))
  expect(props.onNewAnalysis).toHaveBeenCalledOnce()
  expect(screen.queryByRole('dialog')).toBeNull()
  await user.click(trigger)
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
  expect(screen.queryByRole('dialog')).toBeNull()
  await user.click(trigger)
  fireEvent.click(screen.getByRole('dialog'))
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('renaming inside the mobile drawer remains accessible and Escape closes only the rename dialog', async () => {
  const user = userEvent.setup()
  renderWorkspace()
  await user.click(screen.getByRole('button', { name: t('workspace.history') }))
  await user.click(screen.getByRole('button', { name: t('workspace.threadActions') }))
  await user.click(screen.getByRole('button', { name: t('workspace.threadRename') }))
  expect(screen.getByRole('textbox', { name: t('workspace.threadRenameLabel') })).toBe(document.activeElement)
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('dialog', { name: t('workspace.threadRenameTitle') })).toBeNull()
  expect(screen.getByRole('dialog', { name: t('workspace.history') })).toBeTruthy()
})

test('desktop transition restores the sidebar and does not reopen the drawer on return', async () => {
  const user = userEvent.setup()
  renderWorkspace()
  await user.click(screen.getByRole('button', { name: t('workspace.history') }))
  act(() => { media.matches = false; media.dispatchEvent(new Event('change')) })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.getByRole('complementary', { name: t('workspace.history') })).toBeTruthy()
  act(() => { media.matches = true; media.dispatchEvent(new Event('change')) })
  expect(screen.getByRole('button', { name: t('workspace.history') }).getAttribute('aria-expanded')).toBe('false')
})

test('mobile preferences retain selection callbacks and close on Escape or outside press', async () => {
  const user = userEvent.setup()
  const props = renderWorkspace()
  const summary = screen.getByLabelText(t('workspace.preferences.title'))
  const panel = summary.closest('details')!
  await user.click(summary)
  expect(props.onSubmit).not.toHaveBeenCalled()
  await user.click(within(panel).getByRole('radio', { name: '10', exact: true }))
  expect(props.setSearchPreferences).toHaveBeenCalledWith({ ...defaultSearchPreferences, resultLimit: 10 })
  await user.keyboard('{Escape}')
  expect(panel.open).toBe(false)
  expect(document.activeElement).toBe(summary)
  await user.click(summary)
  fireEvent.pointerDown(screen.getByRole('textbox', { name: t('workspace.promptLabel') }))
  expect(panel.open).toBe(false)
  expect(screen.getByPlaceholderText(t('workspace.mobileComposerPlaceholder'))).toBeTruthy()
  const guide = screen.getByText(t('workspace.preferenceGuideTitle')).closest('details')!
  expect(guide.open).toBe(false)
  await user.click(within(guide).getByText(t('workspace.preferenceGuideTitle')))
  expect(guide.open).toBe(true)
})

test.each(['loading', 'error', 'success'] as const)('session drawer exposes the %s state even with no sessions', async (status) => {
  const user = userEvent.setup()
  renderWorkspace({ threadListStatus: status, threads: [] })
  await user.click(screen.getByRole('button', { name: t('workspace.history') }))
  const messageKey = status === 'loading' ? 'workspace.historyLoading' : status === 'error' ? 'workspace.historyError' : 'workspace.noHistory'
  expect(within(screen.getByRole('dialog')).getByText(t(messageKey))).toBeTruthy()
})

function renderWorkspace(overrides: { threadListStatus?: 'loading' | 'error' | 'success'; threads?: ChatThread[] } = {}) {
  const handlers = {
    onDrop: vi.fn(), onFileChange: vi.fn(), onPaste: vi.fn(), onRemoveFile: vi.fn(), onNavigateHome: vi.fn(),
    onNewAnalysis: vi.fn(), onPromptChange: vi.fn(), onSubmit: vi.fn(), onThreadDelete: vi.fn(),
    onThreadRename: vi.fn().mockResolvedValue(undefined), onThreadSelect: vi.fn(), setSearchPreferences: vi.fn(),
  }
  render(<WorkspacePage {...handlers} canSubmit={false} deletingThreadIds={[]} file={null}
    isFileAttaching={false} isResponsePending={false} messageListErrorMessage={null} messageListStatus="success"
    messages={[]} previewUrl={null} prompt="" searchPreferences={defaultSearchPreferences} selectedThreadId={null}
    sendErrorMessage={null} sendStatus="idle" t={t} threadListErrorMessage={null} threadListStatus="success"
    threads={[thread]} {...overrides} />)
  return handlers
}
