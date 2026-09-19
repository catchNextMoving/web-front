// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { createTranslator } from '../../src/app/i18n'
import { SearchPreferencePanel } from '../../src/modules/workspace/components/WorkspaceSearchPreferences'
import { defaultSearchPreferences } from '../../src/modules/search/model/searchPreferences'
import { formatWorkspaceErrorMessage } from '../../src/modules/workspace/model/workspacePresentation'

afterEach(cleanup)

test.each([
  ['ko', 'Search V2 · 현재 선택할 수 없습니다.'],
  ['en', 'Search V2 · This engine is currently unavailable.'],
] as const)('shows generic disabled-engine guidance in %s', (locale, guidance) => {
  render(
    <SearchPreferencePanel
      engineVersions={{
        catalog: {
          defaultVersion: 'v1',
          versions: [
            { version: 'v1', displayName: 'Search V1', selectable: true },
            { version: 'v2', displayName: 'Search V2', selectable: false },
          ],
        },
        onReload: () => undefined,
        onSelect: () => undefined,
        selectedVersion: 'v2',
        status: 'success',
      }}
      preferences={defaultSearchPreferences}
      setPreferences={() => undefined}
      t={createTranslator(locale)}
    />,
  )

  expect((screen.getByRole('radio', { name: 'Search V2' }) as HTMLInputElement).disabled).toBe(true)
  expect(screen.getByText(guidance)).not.toBeNull()
})

test('does not render the engine selector without the admin control', () => {
  render(
    <SearchPreferencePanel
      preferences={defaultSearchPreferences}
      setPreferences={() => undefined}
      t={createTranslator('en')}
    />,
  )

  expect(screen.queryByText('Search engine version')).toBeNull()
})

test('offers a retry when the admin catalog cannot be loaded', () => {
  let retries = 0
  render(
    <SearchPreferencePanel
      engineVersions={{
        catalog: null,
        onReload: () => { retries += 1 },
        onSelect: () => undefined,
        selectedVersion: null,
        status: 'error',
      }}
      preferences={defaultSearchPreferences}
      setPreferences={() => undefined}
      t={createTranslator('en')}
    />,
  )

  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(retries).toBe(1)
})

test.each([
  ['ko', 'CHAT_SEARCH_ENGINE_VERSION_FORBIDDEN', '이 계정에서는 선택한 검색 엔진 버전을 사용할 수 없습니다. 페이지를 새로고침해 권한을 확인해 주세요.'],
  ['en', 'CHAT_SEARCH_ENGINE_VERSION_FORBIDDEN', 'This account cannot use the selected search engine version. Refresh the page to check your access.'],
  ['ko', 'CHAT_SEARCH_ENGINE_VERSION_UNAVAILABLE', '선택한 검색 엔진 버전을 현재 사용할 수 없습니다. 다른 버전을 선택한 뒤 다시 시도해 주세요.'],
  ['en', 'CHAT_SEARCH_ENGINE_VERSION_UNAVAILABLE', 'The selected search engine version is currently unavailable. Choose another version and try again.'],
] as const)('localizes %s engine error without server text', (locale, code, expected) => {
  expect(formatWorkspaceErrorMessage(code, createTranslator(locale))).toBe(expected)
})
