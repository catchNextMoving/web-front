// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AppHeader } from '../../src/modules/shell/components/AppHeader.tsx'
import { resolveGrafanaUrl } from '../../src/shared/config/monitoring.ts'
import { createTranslator } from '../../src/app/i18n.ts'
import type { AuthUser } from '../../src/modules/auth/api/auth.ts'
import { parseChartSearchStateData } from '../../src/modules/search/api/chartSearchStream.ts'
import type { ChatMessage } from '../../src/modules/workspace/api/chat.ts'
import { MessageTimeline } from '../../src/modules/workspace/components/WorkspaceMessageTimeline.tsx'
import { mergeChartSearchStatesIntoMessages } from '../../src/modules/workspace/model/chartSearchMessageState.ts'
import { dailyInputPattern, guestResult, patternSources } from '../search/guest-search-fixture'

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
  test('removing a rejected attachment closes an already open image preview', () => {
    const user = { ...createMessage(1, 'USER'), attachments: [createImageAttachment(201, 'rejected.png')] }
    const view = renderTimeline([user], false)
    fireEvent.click(screen.getByAltText('rejected.png'))
    expect(screen.getByRole('dialog')).not.toBeNull()
    view.rerender(<MessageTimeline
      isSearchPending={false} messageListStatus="success" messageListErrorMessage={null}
      messages={[{ ...user, attachments: [] }]} selectedThreadId={1} t={t}
    />)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByAltText('rejected.png')).toBeNull()
    expect(screen.queryByText('rejected.png')).toBeNull()
  })

  test('shows original image filenames supplied with a user message', () => {
    const userMessage = {
      ...createMessage(1, 'USER'),
      attachments: [createImageAttachment(201, 'bitcoin chart 2026.png')],
    }

    renderTimeline([userMessage], false)

    expect(screen.getByText('bitcoin chart 2026.png')).not.toBeNull()
    expect(screen.getByRole('list', { name: t('workspace.userRequestImageNames') })).not.toBeNull()
  })

  test('shows rate-limit, beta, clean-image, and search-option guidance in an empty analysis', () => {
    renderTimeline([], false)

    expect(screen.getByText(t('workspace.searchRateLimitNotice'))).not.toBeNull()
    expect(screen.getByText(t('workspace.betaDescription'))).not.toBeNull()
    expect(screen.getByText(t('workspace.cleanChartDescription'))).not.toBeNull()
    expect(screen.getByText(t('workspace.preferenceGuideTitle'))).not.toBeNull()
    expect(screen.getByText(t('workspace.preferences.timeframe.description'))).not.toBeNull()
    expect(screen.getByText(t('workspace.preferences.timeframe.sameUnit.summary'))).not.toBeNull()
    expect(screen.getByText(t('workspace.coverageTimeframes'))).not.toBeNull()
    expect(screen.getByText(t('workspace.coverageStockInput'))).not.toBeNull()
  })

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

  test.each(patternSources)('keeps the Korean %s badge from input readiness through completion', (extractionMethod, label) => {
    const inputPattern = { ...dailyInputPattern, extractionMethod }
    const messages = [createMessage(1, 'USER'), createMessage(2, 'ASSISTANT')]
    function timeline(pending: boolean) {
      const status = pending ? 'RUNNING' : 'SUCCEEDED'
      const stage = pending ? 'INPUT_PATTERN_READY' : 'COMPLETED'
      const resultSet = pending ? null : { ...guestResult.resultSet, chartPreviewLimit: 0 }
      const state = parseChartSearchStateData(JSON.stringify({
        threadId: 1, requestId: 10, userMessageId: 1, assistantMessageId: 2, status, stage,
        assistantContentJson: { requestId: 10, status, stage, inputPattern, resultSet },
      }))
      return (
        <MemoryRouter>
          <MessageTimeline
            isSearchPending={pending} messageListStatus="success" messageListErrorMessage={null}
            messages={mergeChartSearchStatesIntoMessages(messages, [state])} selectedThreadId={1} t={t}
          />
        </MemoryRouter>
      )
    }

    const view = render(timeline(true))
    expect(screen.getByRole('status', { name: t('workspace.searchPendingSearching') })).toBeTruthy()
    expect(screen.getByText(label).closest('summary')).not.toBeNull()
    expect(screen.queryByText(t('workspace.results.title'))).toBeNull()

    view.rerender(timeline(false))
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getByText(label).closest('summary')).not.toBeNull()
    expect(screen.getByText(t('workspace.results.title'))).toBeTruthy()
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

describe('header navigation', () => {
  test('shows the beta badge but hides pricing from a regular user', () => {
    renderHeader({ ...baseUser, accountTier: 'PAID', role: 'USER' }, 'https://grafana.example.com')

    expect(screen.getByText(t('app.beta'))).not.toBeNull()
    expect(screen.queryByRole('link', { name: t('nav.pricing') })).toBeNull()
    expect(screen.queryByRole('link', { name: t('admin.grafanaNav') })).toBeNull()
  })

  test('shows pricing and the configured Grafana dashboard to an admin user', () => {
    renderHeader({ ...baseUser, role: 'ADMIN' }, 'https://grafana.example.com/d/overview')

    expect(screen.getByRole('link', { name: t('nav.pricing') })).not.toBeNull()
    const grafanaLink = screen.getByRole('link', { name: t('admin.grafanaNav') })

    expect(grafanaLink.getAttribute('href')).toBe('https://grafana.example.com/d/overview')
    expect(grafanaLink.getAttribute('target')).toBe('_blank')
    expect(grafanaLink.getAttribute('rel')).toBe('noreferrer')
  })

  test('hides the Grafana dashboard when an admin deployment has no valid URL', () => {
    renderHeader({ ...baseUser, role: 'ADMIN' }, null)

    expect(screen.queryByRole('link', { name: t('admin.grafanaNav') })).toBeNull()
  })
})

describe('Grafana dashboard configuration', () => {
  test('uses the local dashboard only during development', () => {
    expect(resolveGrafanaUrl(undefined, true)).toBe('http://localhost:3001/')
    expect(resolveGrafanaUrl(undefined, false)).toBeNull()
  })

  test('accepts HTTP(S) dashboard URLs and rejects unsafe schemes', () => {
    expect(resolveGrafanaUrl(' https://grafana.example.com/d/overview ', false))
      .toBe('https://grafana.example.com/d/overview')
    expect(resolveGrafanaUrl('javascript:alert(1)', false)).toBeNull()
    expect(resolveGrafanaUrl('not-a-url', false)).toBeNull()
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

const baseUser: AuthUser = {
  accountTier: 'FREE',
  email: 'user@example.com',
  emailVerified: true,
  id: 'user-1',
  name: '테스트 사용자',
  provider: 'google',
}

function renderHeader(user: AuthUser, grafanaUrl?: string | null) {
  return render(
    <MemoryRouter>
      <AppHeader
        grafanaUrl={grafanaUrl}
        locale="ko"
        onGoogleLogin={vi.fn()}
        onLocaleChange={vi.fn()}
        onLogout={vi.fn()}
        onWorkspaceClick={vi.fn()}
        t={t}
        user={user}
      />
    </MemoryRouter>,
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

function createImageAttachment(id: number, originalFilename: string) {
  return {
    contentUrl: `/api/v1/chat/attachments/${id}/content`,
    createdAt: 1,
    fileSizeBytes: 1024,
    height: 1080,
    id,
    metadataJson: null,
    mimeType: 'image/png',
    originalFilename,
    sha256: null,
    storageKey: `chat-attachments/${id}/display.png`,
    storageProvider: 'LOCAL',
    type: 'IMAGE',
    width: 1920,
  }
}
