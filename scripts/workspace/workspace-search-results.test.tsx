// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { createTranslator } from '../../src/app/i18n.ts'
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

describe('workspace search needs-input localization', () => {
  test.each(['ko', 'en'] as const)('renders replacement history in %s without progress or missing-field jargon', (language) => {
    const translate = createTranslator(language)
    render(<MemoryRouter><MessageTimeline
      isSearchPending={false} messageListStatus="success" messageListErrorMessage={null}
      messages={[createMessage(1, 'USER'), createMessage(2, 'ASSISTANT', {
        status: 'NEEDS_INPUT', stage: 'ANALYZING_IMAGE', errorCode: 'IMAGE_REPLACEMENT_REQUIRED',
        message: null, warnings: [{ code: 'image_replacement_required' }], missingFields: ['image'],
        inputPattern: null, resultSet: null,
      })]} selectedThreadId={1} t={translate}
    /></MemoryRouter>)
    expect(screen.getByText(translate('workspace.results.imageReplacementDescription'))).not.toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByText('image')).toBeNull()
    expect(screen.queryByText(translate('workspace.inputPattern.title'))).toBeNull()
    expect(screen.queryByText(translate('workspace.results.failed'))).toBeNull()
  })

  test('localizes structured clarification history and never renders server-authored copy', () => {
    const contentJson = {
      status: 'NEEDS_INPUT',
      errorCode: 'SEARCH_NEEDS_INPUT',
      warnings: [{ code: 'missing_chart_metadata', message: 'Server warning copy' }],
      missingFields: ['symbol', 'timeframe', 'asset_class', 'instrument_type', 'product_form', 'image'],
      message: 'English server message',
      errorMessage: 'English server error',
    }
    const messages = [createMessage(1, 'USER'), createMessage(2, 'ASSISTANT', contentJson)]
    const view = render(<MemoryRouter><MessageTimeline
      isSearchPending={false} messageListStatus="success" messageListErrorMessage={null}
      messages={messages} selectedThreadId={1} t={createTranslator('ko')}
    /></MemoryRouter>)

    expect(screen.getByText('검색에 필요한 차트 정보를 보완한 뒤 다시 검색하세요.')).not.toBeNull()
    for (const label of ['종목(심볼)', '봉 단위', '자산군', '상품 유형', '현물/파생상품 구분', '차트 이미지']) {
      expect(screen.getByText(label)).not.toBeNull()
    }
    for (const serverCopy of ['English server message', 'English server error', 'Server warning copy']) {
      expect(screen.queryByText(serverCopy)).toBeNull()
    }

    view.rerender(<MemoryRouter><MessageTimeline
      isSearchPending={false} messageListStatus="success" messageListErrorMessage={null}
      messages={messages} selectedThreadId={1} t={createTranslator('en')}
    /></MemoryRouter>)
    expect(screen.queryByText('검색에 필요한 차트 정보를 보완한 뒤 다시 검색하세요.')).toBeNull()
    expect(screen.getByText('Add the required chart details and search again.')).not.toBeNull()
    for (const label of ['Symbol', 'Timeframe', 'Asset class', 'Instrument type', 'Cash/derivative form', 'Chart image']) {
      expect(screen.getByText(label)).not.toBeNull()
    }
  })

  test('normalizes legacy missing-field aliases without exposing their raw values', () => {
    render(
      <AssistantSearchContent
        contentJson={{
          status: 'NEEDS_INPUT',
          warnings: [{ code: 'missing_chart_metadata' }],
          missing_fields: ['interval', 'assetClass', 'instrumentType', 'productForm', 'date_range', 'dateRange'],
        }}
        t={createTranslator('en')}
      />,
    )

    for (const label of ['Timeframe', 'Asset class', 'Instrument type', 'Cash/derivative form']) {
      expect(screen.getByText(label)).not.toBeNull()
    }
    expect(screen.getAllByText('Chart image')).toHaveLength(1)
    for (const alias of ['interval', 'assetClass', 'instrumentType', 'productForm', 'date_range', 'dateRange']) {
      expect(screen.queryByText(alias)).toBeNull()
    }
  })

  test('falls back to localized general guidance for unknown or absent legacy fields', () => {
    const view = render(
      <AssistantSearchContent
        contentJson={{
          status: 'NEEDS_INPUT',
          errorCode: 'SEARCH_NEEDS_INPUT',
          missingFields: ['future_backend_field'],
          message: 'Supply future_backend_field',
          errorMessage: 'Legacy English diagnostics',
        }}
        t={createTranslator('ko')}
      />,
    )

    expect(screen.getByText('검색에 필요한 차트 정보를 보완한 뒤 다시 검색하세요.')).not.toBeNull()
    expect(screen.queryByText('future_backend_field')).toBeNull()
    expect(screen.queryByText('Supply future_backend_field')).toBeNull()
    expect(screen.queryByText('Legacy English diagnostics')).toBeNull()
    expect(screen.queryByText(t('workspace.results.missingFields'))).toBeNull()

    view.rerender(
      <AssistantSearchContent
        contentJson={{
          status: 'NEEDS_INPUT',
          errorCode: 'SEARCH_NEEDS_INPUT',
          message: 'Add symbol and interval.',
          errorMessage: 'Old English error message',
        }}
        t={createTranslator('ko')}
      />,
    )
    expect(screen.getByText('검색에 필요한 차트 정보를 보완한 뒤 다시 검색하세요.')).not.toBeNull()
    expect(screen.queryByText('Add symbol and interval.')).toBeNull()
    expect(screen.queryByText('Old English error message')).toBeNull()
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

    renderTimeline([createMessage(1, 'USER'), assistantMessage])

    expect(screen.queryByText('백엔드에서 작성한 실패 문장')).toBeNull()
    expect(screen.getByText('검색 엔진 서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.')).not.toBeNull()
  })
})

function renderTimeline(messages: ChatMessage[]) {
  return render(
    <MessageTimeline
      isSearchPending={false}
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
