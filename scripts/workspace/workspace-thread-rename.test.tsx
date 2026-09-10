// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { defaultSearchPreferences } from '../../src/modules/search/model/searchPreferences.ts'
import { createTranslator } from '../../src/app/i18n.ts'
import type { ChatThread } from '../../src/modules/workspace/api/chat.ts'
import { WorkspacePage } from '../../src/modules/workspace/pages/WorkspacePage.tsx'

const t = createTranslator('ko')
const thread: ChatThread = {
  createdAt: 1,
  id: 14,
  lastMessageAt: 1,
  lastMessagePreview: '유사 차트 검색 결과',
  messageCount: 2,
  status: 'ACTIVE',
  title: 'test4.jpg',
  updatedAt: 1,
}

afterEach(() => {
  cleanup()
})

describe('workspace thread rename dialog', () => {
  test('closes the session actions menu when another part of the page is clicked', async () => {
    const user = userEvent.setup()
    renderWorkspace(vi.fn().mockResolvedValue(undefined))

    await user.click(screen.getByRole('button', { name: t('workspace.threadActions') }))
    expect(screen.getByRole('button', { name: t('workspace.threadRename') })).not.toBeNull()

    await user.click(document.body)

    expect(screen.queryByRole('button', { name: t('workspace.threadRename') })).toBeNull()
  })

  test('normalizes and submits a new session title from the thread actions menu', async () => {
    const user = userEvent.setup()
    const onThreadRename = vi.fn().mockResolvedValue(undefined)
    renderWorkspace(onThreadRename)

    expect(screen.queryByText(thread.lastMessagePreview)).toBeNull()

    await user.click(screen.getByRole('button', { name: t('workspace.threadActions') }))
    await user.click(screen.getByRole('button', { name: t('workspace.threadRename') }))

    const dialog = screen.getByRole('dialog', { name: t('workspace.threadRenameTitle') })
    const input = screen.getByRole('textbox', { name: t('workspace.threadRenameLabel') })
    expect(dialog).not.toBeNull()
    expect((input as HTMLInputElement).value).toBe(thread.title)

    await user.clear(input)
    await user.type(input, '  새   분석 세션  ')
    await user.click(screen.getByRole('button', { name: t('workspace.threadRenameSubmit') }))

    await waitFor(() => expect(onThreadRename).toHaveBeenCalledWith(thread, '새 분석 세션'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  test('rejects session titles longer than 40 characters', async () => {
    const user = userEvent.setup()
    const onThreadRename = vi.fn().mockResolvedValue(undefined)
    renderWorkspace(onThreadRename)

    await user.click(screen.getByRole('button', { name: t('workspace.threadActions') }))
    await user.click(screen.getByRole('button', { name: t('workspace.threadRename') }))
    const input = screen.getByRole('textbox', { name: t('workspace.threadRenameLabel') })
    await user.clear(input)
    await user.type(input, '가'.repeat(41))
    await user.click(screen.getByRole('button', { name: t('workspace.threadRenameSubmit') }))

    expect(screen.getByRole('alert').textContent).toBe(t('workspace.threadRenameTooLong'))
    expect(onThreadRename).not.toHaveBeenCalled()
  })

  test('keeps the dialog open and shows an actionable message when the API fails', async () => {
    const user = userEvent.setup()
    const onThreadRename = vi.fn().mockRejectedValue(new Error('request failed'))
    renderWorkspace(onThreadRename)

    await user.click(screen.getByRole('button', { name: t('workspace.threadActions') }))
    await user.click(screen.getByRole('button', { name: t('workspace.threadRename') }))
    const input = screen.getByRole('textbox', { name: t('workspace.threadRenameLabel') })
    await user.clear(input)
    await user.type(input, '새 이름')
    await user.click(screen.getByRole('button', { name: t('workspace.threadRenameSubmit') }))

    expect((await screen.findByRole('alert')).textContent).toBe(t('workspace.threadRenameError'))
    expect(screen.getByRole('dialog', { name: t('workspace.threadRenameTitle') })).not.toBeNull()
  })
})

function renderWorkspace(onThreadRename: (thread: ChatThread, title: string) => Promise<void>) {
  return render(
    <WorkspacePage
      canSubmit={false}
      deletingThreadIds={[]}
      file={null}
      isFileAttaching={false}
      isResponsePending={false}
      messageListErrorMessage={null}
      messageListStatus="success"
      messages={[]}
      onDrop={vi.fn()}
      onFileChange={vi.fn()}
      onPaste={vi.fn()}
      onRemoveFile={vi.fn()}
      onNavigateHome={vi.fn()}
      onNewAnalysis={vi.fn()}
      onPromptChange={vi.fn()}
      onSubmit={vi.fn()}
      onThreadDelete={vi.fn()}
      onThreadRename={onThreadRename}
      onThreadSelect={vi.fn()}
      previewUrl={null}
      prompt=""
      searchPreferences={defaultSearchPreferences}
      selectedThreadId={thread.id}
      sendErrorMessage={null}
      sendStatus="idle"
      setSearchPreferences={vi.fn()}
      t={t}
      threadListErrorMessage={null}
      threadListStatus="success"
      threads={[thread]}
    />,
  )
}
