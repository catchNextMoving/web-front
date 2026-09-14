// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { AppHeader } from '../../src/modules/shell/components/AppHeader.tsx'
import { resolveGrafanaUrl } from '../../src/shared/config/monitoring.ts'
import { createTranslator } from '../../src/app/i18n.ts'
import type { AuthUser } from '../../src/modules/auth/api/auth.ts'
import type { ChatMessage } from '../../src/modules/workspace/api/chat.ts'
import { MessageTimeline } from '../../src/modules/workspace/components/WorkspaceMessageTimeline.tsx'
import { AssistantSearchContent } from '../../src/modules/workspace/components/WorkspaceSearchResults.tsx'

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

  test.each(['ko', 'en'] as const)('renders replacement history in %s without progress or missing-field jargon', (language) => {
    const translate = createTranslator(language)
    render(<MemoryRouter><MessageTimeline
      isSearchPending={false} messageListStatus="success" messageListErrorMessage={null}
      messages={[createMessage(1, 'USER'), createMessage(2, 'ASSISTANT', {
        status: 'NEEDS_INPUT', stage: 'ANALYZING_IMAGE', errorCode: 'IMAGE_REPLACEMENT_REQUIRED',
        message: 'server message', errorMessage: 'server error', missingFields: ['image'],
        inputPattern: null, resultSet: null,
      })]} selectedThreadId={1} t={translate}
    /></MemoryRouter>)
    expect(screen.getByText(translate('workspace.results.imageReplacementDescription'))).not.toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByText('server error')).toBeNull()
    expect(screen.queryByText('image')).toBeNull()
    expect(screen.queryByText(translate('workspace.inputPattern.title'))).toBeNull()
    expect(screen.queryByText(translate('workspace.results.failed'))).toBeNull()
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

describe('workspace search failure localization', () => {
  test.each([
    {
      code: 'SEARCH_CAPACITY_EXCEEDED',
      en: 'Search traffic is currently high. Please try again shortly.',
      ko: '현재 검색 요청이 많습니다. 잠시 후 다시 시도해 주세요.',
    },
    {
      code: 'SEARCH_ENGINE_UNAVAILABLE',
      en: 'Unable to connect to the search engine. Please try again in a moment.',
      ko: '검색 엔진 서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.',
    },
    {
      code: 'SEARCH_ENGINE_TIMEOUT',
      en: 'The search engine took too long to respond. Please try again in a moment.',
      ko: '검색 엔진의 응답 시간이 초과되었습니다. 잠시 후 다시 시도하세요.',
    },
    {
      code: 'IMAGE_ANALYSIS_FAILED',
      en: "We couldn't analyze the chart image. Check that the image is clear and try again.",
      ko: '차트 이미지를 분석하지 못했습니다. 이미지가 선명한지 확인한 뒤 다시 시도하세요.',
    },
    {
      code: 'PATTERN_EXTRACTION_FAILED',
      en: "We couldn't extract a chart pattern for the search. Try again with a different chart image.",
      ko: '검색에 사용할 차트 패턴을 추출하지 못했습니다. 다른 차트 이미지로 다시 시도하세요.',
    },
    {
      code: 'INVALID_REQUEST',
      en: 'The search request is invalid. Check the attached image and search settings, then try again.',
      ko: '검색 요청이 올바르지 않습니다. 첨부 이미지와 검색 설정을 확인한 뒤 다시 시도하세요.',
    },
    {
      code: 'UNKNOWN_SEARCH_ERROR',
      en: 'An unexpected error occurred during the search. Please try again in a moment.',
      ko: '검색 중 알 수 없는 오류가 발생했습니다. 잠시 후 다시 시도하세요.',
    },
  ])('$code uses locale-specific copy', ({ code, en, ko }) => {
    const contentJson = {
      errorCode: code,
      errorMessage: 'private backend error details',
      message: 'private backend diagnostics',
      status: 'FAILED',
    }
    const view = render(
      <AssistantSearchContent contentJson={contentJson} t={createTranslator('ko')} />,
    )
    expect(screen.getByText(ko)).not.toBeNull()
    expect(screen.queryByText('private backend error details')).toBeNull()
    expect(screen.queryByText('private backend diagnostics')).toBeNull()

    view.rerender(
      <AssistantSearchContent contentJson={contentJson} t={createTranslator('en')} />,
    )
    expect(screen.queryByText(ko)).toBeNull()
    expect(screen.getByText(en)).not.toBeNull()
  })

  test('uses the localized unknown fallback and ignores backend-authored messages', () => {
    render(
      <AssistantSearchContent
        contentJson={{
          errorCode: 'NEW_UNSUPPORTED_CODE',
          errorMessage: '백엔드 오류 원문',
          message: 'Backend error copy',
          status: 'FAILED',
        }}
        t={t}
      />,
    )

    expect(screen.getByText('검색 중 알 수 없는 오류가 발생했습니다. 잠시 후 다시 시도하세요.')).not.toBeNull()
    expect(screen.queryByText('백엔드 오류 원문')).toBeNull()
    expect(screen.queryByText('Backend error copy')).toBeNull()
  })

  test('does not expose assistant text for structured chart-search failures', () => {
    const assistantMessage = {
      ...createMessage(2, 'ASSISTANT', {
        errorCode: 'SEARCH_ENGINE_UNAVAILABLE',
        status: 'FAILED',
      }),
      content: '백엔드에서 작성한 실패 문장',
    }

    renderTimeline([createMessage(1, 'USER'), assistantMessage], false)

    expect(screen.queryByText('백엔드에서 작성한 실패 문장')).toBeNull()
    expect(screen.getByText('검색 엔진 서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.')).not.toBeNull()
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
