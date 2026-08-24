// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createTranslator } from '../src/i18n/messages.ts'
import type { ChatMessage } from '../src/lib/api/chat.ts'
import { MessageTimeline } from '../src/pages/WorkspacePage.tsx'

const t = createTranslator('ko')

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0)
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('workspace message timeline', () => {
  test('shows analysis copy before the input pattern is ready', () => {
    renderTimeline([
      createMessage(1, 'USER'),
      createMessage(2, 'ASSISTANT', { status: 'RUNNING' }),
    ], true)

    const description = t('workspace.searchPendingAnalyzing')

    expect(screen.getByRole('status', { name: description })).not.toBeNull()
    expect(screen.getByText(description)).not.toBeNull()
  })

  test('shows one progress indicator before a progressively available input pattern', () => {
    renderTimeline([
      createMessage(1, 'USER'),
      createMessage(2, 'ASSISTANT', {
        inputPattern: {
          points: [0.1, 0.5, 0.3],
          symbol: 'BTCUSDT',
          timeframe: '4h',
        },
        status: 'RUNNING',
      }),
    ], true)

    const description = t('workspace.searchPendingSearching')
    const progress = screen.getByRole('status', { name: description })
    const patternTitle = screen.getByText(t('workspace.inputPattern.title'))

    expect(screen.getAllByRole('status')).toHaveLength(1)
    expect(screen.getByText(description)).not.toBeNull()
    expect(screen.queryByText(t('workspace.assistantResult'))).toBeNull()
    expect(progress.compareDocumentPosition(patternTitle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  test('removes progress and adds a separator after each completed question-answer turn', () => {
    renderTimeline([
      createMessage(1, 'USER'),
      createMessage(2, 'ASSISTANT', { status: 'NOT_FOUND' }),
      createMessage(3, 'USER'),
      createMessage(4, 'ASSISTANT', { status: 'FAILED' }),
    ], false)

    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getAllByRole('separator')).toHaveLength(2)
  })
})

function renderTimeline(messages: ChatMessage[], isSearchPending: boolean) {
  return render(
    <MessageTimeline
      isSearchPending={isSearchPending}
      messageListErrorMessage={null}
      messageListStatus="success"
      messages={messages}
      selectedThreadId={1}
      t={t}
    />,
  )
}

function createMessage(
  id: number,
  role: ChatMessage['role'],
  contentJson: Record<string, unknown> | null = null,
): ChatMessage {
  return {
    attachments: [],
    content: '',
    contentJson,
    createdAt: id,
    id,
    role,
    threadId: 1,
    userTurnIndex: role === 'USER' ? Math.ceil(id / 2) : null,
  }
}
