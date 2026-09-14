// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useChartAttachment, type UploadFileRejectionReason } from '../../src/modules/search/model/useChartAttachment'
import { defaultSearchPreferences } from '../../src/modules/search/model/searchPreferences'
import { createTranslator } from '../../src/app/i18n'
import { WorkspacePage } from '../../src/modules/workspace/pages/WorkspacePage'
import { maxImageFileBytes } from '../../src/modules/search/model/chartImagePolicy.ts'
import type { ChartSearchStreamFallbackReason } from '../../src/modules/search/model/chartSearchRealtimeTypes.ts'

const t = createTranslator('ko')
const createObjectURL = vi.fn()
const revokeObjectURL = vi.fn()
const onSubmit = vi.fn()
const onRejected = vi.fn()
const pendingImages: Array<() => void> = []

beforeEach(() => {
  createObjectURL.mockReset().mockImplementation(() => `blob:paste-${createObjectURL.mock.calls.length}`)
  revokeObjectURL.mockReset()
  onSubmit.mockReset()
  onRejected.mockReset()
  pendingImages.length = 0
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = createObjectURL
    static revokeObjectURL = revokeObjectURL
  })
  vi.stubGlobal('Image', class {
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    set src(_value: string) { pendingImages.push(() => this.onload?.()) }
  })
})

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

function WorkspaceHarness({
  realtimeFallbackReason = null,
  searchRateLimitRemainingSeconds = null,
  sendErrorMessage = null,
  sendStatus = 'idle',
}: {
  realtimeFallbackReason?: ChartSearchStreamFallbackReason | null
  searchRateLimitRemainingSeconds?: number | null
  sendErrorMessage?: string | null
  sendStatus?: 'error' | 'idle'
} = {}) {
  const attachment = useChartAttachment({ onFileRejected: (reason: UploadFileRejectionReason) => onRejected(reason) })
  const [prompt, setPrompt] = useState('')
  return <WorkspacePage
    canSubmit={Boolean(attachment.selectedFile) && !attachment.isFileAttaching}
    deletingThreadIds={[]} file={attachment.selectedFile} isFileAttaching={attachment.isFileAttaching}
    isResponsePending={false} messageListErrorMessage={null} messageListStatus="success" messages={[]}
    onDrop={attachment.handleDrop} onFileChange={attachment.handleFileChange} onPaste={attachment.handlePaste}
    onRemoveFile={attachment.clearFile}
    onNavigateHome={vi.fn()} onNewAnalysis={attachment.clearFile} onPromptChange={setPrompt}
    onSubmit={() => onSubmit(attachment.selectedFile, prompt)} onThreadDelete={vi.fn()}
    onThreadRename={vi.fn()} onThreadSelect={vi.fn()} previewUrl={attachment.previewUrl} prompt={prompt}
    realtimeFallbackReason={realtimeFallbackReason} searchPreferences={defaultSearchPreferences}
    searchRateLimitRemainingSeconds={searchRateLimitRemainingSeconds} selectedThreadId={null}
    sendErrorMessage={sendErrorMessage} sendStatus={sendStatus}
    setSearchPreferences={vi.fn()} t={t} threadListStatus="success"
    threadListErrorMessage={null} threads={[]}
  />
}

test('renders a localized search cooldown and distinct live-connection fallback guidance', () => {
  const { rerender } = render(<WorkspaceHarness
    realtimeFallbackReason="connection-limit-exceeded"
    searchRateLimitRemainingSeconds={65}
    sendErrorMessage="ACCOUNT_SEARCH_RATE_LIMIT_EXCEEDED"
    sendStatus="error"
  />)

  expect(screen.getByText(t('workspace.searchRateLimitExceeded'))).not.toBeNull()
  expect(screen.getByText('1:05 후 다시 시도할 수 있습니다.')).not.toBeNull()
  expect(screen.getByText(t('realtime.fallback.connectionLimit'))).not.toBeNull()
  expect(screen.getByText(t('realtime.fallback.connectionLimitHint'))).not.toBeNull()

  rerender(<WorkspaceHarness realtimeFallbackReason="service-unavailable" />)
  expect(screen.getByText(t('realtime.fallback.serviceUnavailable'))).not.toBeNull()
  expect(screen.queryByText(t('realtime.fallback.connectionLimitHint'))).toBeNull()
})

function imageFile(name = 'screenshot.png', type = 'image/png') {
  return new File(['clipboard image'], name, { type })
}

function pasteImages(files: File[], filesOnly = false) {
  return fireEvent.paste(screen.getByRole('textbox'), {
    clipboardData: {
      items: filesOnly ? [] : files.map((file) => ({ kind: 'file', type: file.type, getAsFile: () => file })),
      files,
    },
  })
}

async function finishImage(index = pendingImages.length - 1) {
  await act(async () => pendingImages[index]!())
}

test('pasting a screenshot previews one attachment and enables sending only after preparation', async () => {
  render(<WorkspaceHarness />)
  const file = imageFile()
  expect(pasteImages([file])).toBe(false)
  expect(screen.getByText(t('workspace.filePreparing'))).not.toBeNull()
  expect((screen.getByRole('button', { name: t('workspace.send') }) as HTMLButtonElement).disabled).toBe(true)
  expect(createObjectURL).toHaveBeenCalledWith(file)
  expect(onSubmit).not.toHaveBeenCalled()
  await finishImage()
  expect(screen.getByText('screenshot.png')).not.toBeNull()
  fireEvent.click(screen.getByRole('button', { name: t('workspace.send') }))
  expect(onSubmit).toHaveBeenCalledWith(file, '')
})

test('ordinary text pastes normally and preserves the attached image', async () => {
  const user = userEvent.setup()
  render(<WorkspaceHarness />)
  const file = imageFile()
  pasteImages([file])
  await finishImage()
  await user.click(screen.getByRole('textbox'))
  await user.paste('이 차트의 유사 구간을 찾아줘')
  expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('이 차트의 유사 구간을 찾아줘')
  expect(screen.getByText('screenshot.png')).not.toBeNull()
  expect(createObjectURL).toHaveBeenCalledTimes(1)
  await user.click(screen.getByRole('button', { name: t('workspace.send') }))
  expect(onSubmit).toHaveBeenCalledWith(file, '이 차트의 유사 구간을 찾아줘')
})

test('removing a pending attachment clears the image while preserving the prompt', async () => {
  const user = userEvent.setup()
  render(<WorkspaceHarness />)
  pasteImages([imageFile()])
  await user.click(screen.getByRole('textbox'))
  await user.paste('이 문구는 유지해줘')

  await user.click(screen.getByRole('button', { name: t('workspace.removeAttachment') }))

  expect(screen.queryByText(t('workspace.filePreparing'))).toBeNull()
  expect(screen.queryByRole('button', { name: t('workspace.removeAttachment') })).toBeNull()
  expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('이 문구는 유지해줘')
  expect((screen.getByRole('button', { name: t('workspace.send') }) as HTMLButtonElement).disabled).toBe(true)
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:paste-1')

  await finishImage()
  expect(screen.queryByText('screenshot.png')).toBeNull()
  expect(onSubmit).not.toHaveBeenCalled()
})

test('clipboard files fallback accepts JPEG and ignores non-image content', async () => {
  render(<WorkspaceHarness />)
  expect(pasteImages([new File(['text'], 'note.txt', { type: 'text/plain' })])).toBe(true)
  expect(createObjectURL).not.toHaveBeenCalled()
  const file = imageFile('capture.jpg', 'image/jpeg')
  expect(pasteImages([file], true)).toBe(false)
  await finishImage()
  expect(screen.getByText('capture.jpg')).not.toBeNull()
})

test('unsupported and oversized clipboard images use the existing rejection policy', () => {
  render(<WorkspaceHarness />)
  pasteImages([imageFile('capture.gif', 'image/gif')])
  expect(onRejected).toHaveBeenLastCalledWith('invalidType')
  const large = imageFile()
  Object.defineProperty(large, 'size', { value: maxImageFileBytes + 1 })
  pasteImages([large])
  expect(onRejected).toHaveBeenLastCalledWith('fileTooLarge')
  expect(createObjectURL).not.toHaveBeenCalled()
  expect(onSubmit).not.toHaveBeenCalled()
})

test('one image is selected per paste; replacing and unmounting revoke previews', async () => {
  const view = render(<WorkspaceHarness />)
  const first = imageFile('first.png')
  const second = imageFile('second.png')
  pasteImages([first, second])
  expect(createObjectURL).toHaveBeenCalledTimes(1)
  expect(createObjectURL).toHaveBeenLastCalledWith(first)
  pasteImages([second])
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:paste-1')
  await finishImage(0)
  expect(screen.getByText(t('workspace.filePreparing'))).not.toBeNull()
  await finishImage(1)
  expect(screen.getByText('second.png')).not.toBeNull()
  view.unmount()
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:paste-2')
})

test('file selection and drag-and-drop continue to share the attachment pipeline', async () => {
  const view = render(<WorkspaceHarness />)
  const picker = view.container.querySelector('input[type="file"]')!
  const file = imageFile('selected.png')
  fireEvent.change(picker, { target: { files: [file] } })
  await finishImage()
  expect(screen.getByText('selected.png')).not.toBeNull()
  fireEvent.drop(screen.getByRole('textbox'), { dataTransfer: { files: [imageFile('dropped.png')] } })
  await finishImage()
  await waitFor(() => expect(screen.getByText('dropped.png')).not.toBeNull())
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:paste-1')
})
