// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createTranslator } from '../../src/app/i18n'
import { HomePage } from '../../src/modules/home/pages/HomePage'
import styles from '../../src/modules/home/pages/HomePage.module.css'
import { useGuestChartSearch } from '../../src/modules/search/model/useGuestChartSearch'
import { GuestChartSearchProvider } from '../../src/modules/search/model/GuestChartSearchProvider'
import { dailyInputPattern, guestResult, guestSession, patternSources } from '../search/guest-search-fixture'

const chartMocks = vi.hoisted(() => ({ setData: vi.fn(), remove: vi.fn() }))
vi.mock('lightweight-charts', () => ({
  CandlestickSeries: {}, ColorType: { Solid: 'solid' },
  createChart: () => ({ addSeries: () => ({ setData: chartMocks.setData }), timeScale: () => ({ fitContent: vi.fn() }), remove: chartMocks.remove }),
}))
const fetchMock = vi.fn<typeof fetch>()
const file = new File(['image'], 'chart.png', { type: 'image/png' })
const onMemberSearch = vi.fn()
function props(locale: 'ko' | 'en' = 'ko') {
  return { canSearch: false, file: null, locale, onDrop: vi.fn(), onFileChange: vi.fn(), onGoogleLogin: vi.fn(), onLocaleChange: vi.fn(), onLogout: vi.fn(), onRemoveFile: vi.fn(), onSearch: onMemberSearch, onWorkspaceClick: vi.fn(), previewUrl: null, status: 'idle' as const, t: createTranslator(locale), user: null }
}
function mount(locale: 'ko' | 'en' = 'ko') {
  return render(
    <MemoryRouter>
      <GuestChartSearchProvider t={createTranslator(locale)}>
        <Routes>
          <Route path="/" element={<HomePage {...props(locale)} />} />
          <Route path="*" element={<Link to="/">Back to search</Link>} />
        </Routes>
      </GuestChartSearchProvider>
    </MemoryRouter>,
  )
}
function select(locale: 'ko' | 'en' = 'ko') { fireEvent.change(screen.getByLabelText(createTranslator(locale)('upload.browse')), { target: { files: [file] } }) }
function api(result: unknown = guestResult, status = 200, headers = {}) {
  fetchMock.mockImplementation(async (url, init) => {
    if (String(url).endsWith('/session')) return Response.json(guestSession)
    if (init?.method === 'POST') return Response.json(result, { status, headers })
    if (String(url).includes('/market/candles?')) return Response.json({ candles: [{ time: 1700000000, open: 1, high: 2, low: 0, close: 1.5, volume: 10 }] })
    throw new Error(`Unexpected API: ${String(url)}`)
  })
}
beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true })))
  vi.stubGlobal('Image', class {
    onload: (() => void) | null = null
    set src(_url: string) { queueMicrotask(() => this.onload?.()) }
    decode() { return Promise.resolve() }
  })
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:guest-image') })
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() })
  document.cookie = 'XSRF-TOKEN=token; path=/'
})
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); vi.clearAllMocks(); fetchMock.mockReset(); document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/' })

test.each(['ko', 'en'] as const)('%s guests upload, search and view real result components using public candle requests', async (locale) => {
  api()
  const storage = vi.spyOn(Storage.prototype, 'setItem')
  const t = createTranslator(locale)
  const view = mount(locale)
  select(locale)
  await waitFor(() => expect((screen.getByRole('button', { name: t('search.cta') }) as HTMLButtonElement).disabled).toBe(false))
  fireEvent.click(screen.getByRole('button', { name: t('search.cta') }))
  const card = await screen.findByRole('link', { name: /Bitcoin/ })
  const target = new URL(card.getAttribute('href')!, 'https://example.test')
  expect(target.pathname).toBe('/charts')
  expect(Object.fromEntries(target.searchParams)).toMatchObject({ listingId: 'binance-btc', timeframe: '1h', startTime: '1700000000', endTime: '1700003600' })
  expect(screen.getByText(t('workspace.inputPattern.title'))).toBeTruthy()
  await waitFor(() => expect(chartMocks.setData).toHaveBeenCalledWith([expect.objectContaining({ close: 1.5 })]))
  expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([expect.stringMatching(/public\/chart-search\/session$/), expect.stringMatching(/public\/chart-search$/), expect.stringMatching(/\/market\/candles\?/)] )
  expect(onMemberSearch).not.toHaveBeenCalled()
  expect(screen.queryByText(t('auth.loginRequired'))).toBeNull()
  expect(screen.queryByText('로그인 없이 이용 가능')).toBeNull()
  expect(storage).not.toHaveBeenCalled()
  view.unmount()
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:guest-image')
  mount(locale)
  expect(screen.queryByRole('link', { name: /Bitcoin/ })).toBeNull()
  expect((screen.getByRole('button', { name: t('search.cta') }) as HTMLButtonElement).disabled).toBe(true)
  storage.mockRestore()
})

test.each(patternSources)('guest upload sends only the image and shows the Korean %s badge from the final response', async (extractionMethod, label) => {
  api({ ...guestResult, inputPattern: { ...dailyInputPattern, extractionMethod } })
  mount()
  select()
  const button = screen.getByRole('button', { name: createTranslator('ko')('search.cta') })
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
  fireEvent.click(button)

  const card = within((await screen.findByText('검색에 사용된 입력 패턴')).closest('details')!)
  expect(card.getByText(label).closest('summary')).not.toBeNull()
  expect(card.getByText('MAGMAUSDT')).toBeTruthy()
  expect(card.getByText('1D')).toBeTruthy()
  expect(card.getByText('2026-05-24 – 2026-12-28')).toBeTruthy()
  const posts = fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')
  expect(posts).toHaveLength(1)
  expect(String(posts[0][0])).toMatch(/public\/chart-search$/)
  const form = posts[0][1]?.body as FormData
  expect(Array.from(form.keys())).toEqual(['image'])
  expect(form.get('image')).toBe(file)
})

test.each(['ko', 'en'] as const)('%s page navigation retains the image and latest result without submitting another search', async (locale) => {
  api()
  const t = createTranslator(locale)
  mount(locale)
  select(locale)
  const button = screen.getByRole('button', { name: t('search.cta') })
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
  fireEvent.click(button)
  fireEvent.click(await screen.findByRole('link', { name: /Bitcoin/ }))
  expect(await screen.findByRole('link', { name: 'Back to search' })).toBeTruthy()
  expect(screen.queryByText(`${t('upload.selected')}: ${file.name}`)).toBeNull()
  expect(URL.revokeObjectURL).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('link', { name: 'Back to search' }))
  expect(await screen.findByRole('link', { name: /Bitcoin/ })).toBeTruthy()
  expect(screen.getByText(`${t('upload.selected')}: ${file.name}`)).toBeTruthy()
  expect(screen.getByRole('button', { name: t('upload.preview.open') }).querySelector('img')?.getAttribute('src')).toBe('blob:guest-image')
  expect(URL.createObjectURL).toHaveBeenCalledOnce()
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)

  fireEvent.click(screen.getByRole('button', { name: t('upload.remove') }))
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:guest-image')
  fireEvent.click(screen.getByRole('link', { name: t('nav.marketChart') }))
  fireEvent.click(await screen.findByRole('link', { name: 'Back to search' }))
  expect(screen.queryByText(`${t('upload.selected')}: ${file.name}`)).toBeNull()
  expect(screen.queryByRole('link', { name: /Bitcoin/ })).toBeNull()
})

test.each([200, 429])('navigation preserves one pending request and its eventual HTTP %s result or cooldown', async (status) => {
  const t = createTranslator('ko')
  let complete!: (response: Response) => void
  let signal: AbortSignal | undefined
  fetchMock.mockImplementation(async (_url, init) => {
    if (init?.method !== 'POST') return Response.json(guestSession)
    signal = init.signal ?? undefined
    return await new Promise<Response>((resolve) => { complete = resolve })
  })
  const view = mount()
  select()
  const button = screen.getByRole('button', { name: t('search.cta') })
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
  fireEvent.click(button)
  await waitFor(() => expect(signal).toBeDefined())
  fireEvent.click(screen.getByRole('link', { name: t('nav.marketChart') }))
  fireEvent.click(await screen.findByRole('link', { name: 'Back to search' }))
  expect((screen.getByRole('button', { name: t('search.loading') }) as HTMLButtonElement).disabled).toBe(true)
  expect((screen.getByRole('button', { name: t('upload.remove') }) as HTMLButtonElement).disabled).toBe(true)
  expect(signal?.aborted).toBe(false)
  fireEvent.click(screen.getByRole('link', { name: t('nav.marketChart') }))
  await act(async () => {
    complete(Response.json(status === 200
      ? { ...guestResult, status: 'NOT_FOUND', inputPattern: null, resultSet: null }
      : { code: 'GUEST_SEARCH_RATE_LIMIT_EXCEEDED', details: { retryAfterSeconds: 60 } }, { status }))
  })
  fireEvent.click(screen.getByRole('link', { name: 'Back to search' }))
  expect(await screen.findByText(t(status === 200 ? 'workspace.results.empty' : 'guestSearch.rateLimit'))).toBeTruthy()
  expect((screen.getByRole('button', { name: t('search.cta') }) as HTMLButtonElement).disabled).toBe(status === 429)
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
  view.unmount()
  mount()
  expect(screen.queryByText(t('workspace.results.empty'))).toBeNull()
  expect(screen.queryByText(t('guestSearch.rateLimit'))).toBeNull()
  expect(screen.queryByText(`${t('upload.selected')}: ${file.name}`)).toBeNull()
})

test.each(['ko', 'en'] as const)('%s image preview opens without changing the file and supports keyboard and backdrop dismissal', async (locale) => {
  const user = userEvent.setup()
  const t = createTranslator(locale)
  mount(locale)
  select(locale)
  const preview = await screen.findByRole('button', { name: t('upload.preview.open') })
  const input = screen.getByLabelText(t('upload.browse'))
  const chooseFile = vi.fn()
  input.addEventListener('click', chooseFile)
  await user.click(preview)
  const dialog = screen.getByRole('dialog', { name: t('upload.preview.title') })
  expect(dialog.parentElement?.parentElement).toBe(document.body)
  expect(within(dialog).getByRole('img', { name: file.name }).getAttribute('src')).toBe('blob:guest-image')
  const close = within(dialog).getByRole('button', { name: t('upload.preview.close') })
  expect(document.activeElement).toBe(close)
  expect(document.body.style.overflow).toBe('hidden')
  await user.tab()
  expect(document.activeElement).toBe(close)
  await user.tab({ shift: true })
  expect(document.activeElement).toBe(close)
  await user.click(within(dialog).getByRole('img'))
  expect(screen.getByRole('dialog')).toBeTruthy()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(preview)
  expect(document.body.style.overflow).toBe('')
  await user.click(preview)
  fireEvent.click(screen.getByRole('dialog').parentElement!)
  expect(screen.queryByRole('dialog')).toBeNull()
  await user.click(preview)
  await user.click(screen.getByRole('button', { name: t('upload.preview.close') }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(chooseFile).not.toHaveBeenCalled()
  expect(fetchMock).not.toHaveBeenCalled()
  expect(screen.getByText(`${t('upload.selected')}: ${file.name}`)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: t('upload.remove') }))
  expect(screen.queryByRole('button', { name: t('upload.preview.open') })).toBeNull()
})

test('file dragging highlights the dropzone across its children and resets on leave or drop', async () => {
  mount()
  const t = createTranslator('ko')
  const dropzone = screen.getByLabelText(t('upload.browse')).closest('label')!.parentElement!
  const child = dropzone.querySelector('strong')!
  const dataTransfer = { types: ['Files'], files: [file], dropEffect: 'none' }

  fireEvent.dragEnter(dropzone, { dataTransfer: { types: ['text/plain'] } })
  expect(dropzone.classList.contains(styles.dragActive)).toBe(false)
  fireEvent.dragEnter(dropzone, { dataTransfer })
  expect(dropzone.classList.contains(styles.dragActive)).toBe(true)
  fireEvent.dragEnter(child, { dataTransfer })
  fireEvent.dragLeave(child, { dataTransfer })
  expect(dropzone.classList.contains(styles.dragActive)).toBe(true)
  fireEvent.dragLeave(dropzone, { dataTransfer })
  expect(dropzone.classList.contains(styles.dragActive)).toBe(false)

  fireEvent.dragEnter(dropzone, { dataTransfer })
  fireEvent.dragOver(dropzone, { dataTransfer })
  expect(dataTransfer.dropEffect).toBe('copy')
  fireEvent.drop(dropzone, { dataTransfer })
  expect(dropzone.classList.contains(styles.dragActive)).toBe(false)
  await screen.findByText(`${t('upload.selected')}: ${file.name}`)
  expect(fetchMock).not.toHaveBeenCalled()
})

test.each([200, 503])('a pending search shows a spinner, locks image changes, and unlocks after HTTP %s', async (status) => {
  const t = createTranslator('ko')
  let complete!: (response: Response) => void
  fetchMock.mockImplementation(async (_url, init) => init?.method === 'POST' ? await new Promise<Response>((resolve) => { complete = resolve }) : Response.json(guestSession))
  mount()
  select()
  const button = screen.getByRole('button', { name: t('search.cta') })
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
  fireEvent.click(button); fireEvent.click(button)
  await screen.findByRole('button', { name: t('search.loading') })
  expect(screen.getAllByText(t('search.loading'))).toHaveLength(1)
  expect(button.getAttribute('aria-busy')).toBe('true')
  expect(button.querySelector(`.${styles.loadingSpinner}`)?.getAttribute('aria-hidden')).toBe('true')
  expect((button as HTMLButtonElement).disabled).toBe(true)
  const input = screen.getByLabelText(t('upload.browse')) as HTMLInputElement
  const remove = screen.getByRole('button', { name: t('upload.remove') }) as HTMLButtonElement
  const dropzone = input.closest('label')!.parentElement!
  expect(input.disabled).toBe(true)
  expect(remove.disabled).toBe(true)
  expect(input.closest('label')?.getAttribute('aria-disabled')).toBe('true')
  const preview = screen.getByRole('button', { name: t('upload.preview.open') }) as HTMLButtonElement
  expect(preview.disabled).toBe(false)
  fireEvent.click(preview)
  expect(screen.getByRole('dialog', { name: t('upload.preview.title') })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: t('upload.preview.close') }))
  fireEvent.click(remove)
  const replacement = new File(['replacement'], 'replacement.png', { type: 'image/png' })
  fireEvent.change(input, { target: { files: [replacement] } })
  const dataTransfer = { types: ['Files'], files: [replacement], dropEffect: 'copy' }
  fireEvent.dragEnter(dropzone, { dataTransfer })
  fireEvent.dragOver(dropzone, { dataTransfer })
  expect(dataTransfer.dropEffect).toBe('none')
  expect(dropzone.classList.contains(styles.dragActive)).toBe(false)
  fireEvent.drop(dropzone, { dataTransfer })
  expect(screen.getByText(`${t('upload.selected')}: ${file.name}`)).toBeTruthy()
  expect(screen.queryByText(`${t('upload.selected')}: ${replacement.name}`)).toBeNull()
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
  await act(async () => {
    complete(Response.json(status === 200
      ? { ...guestResult, status: 'NOT_FOUND', inputPattern: null, resultSet: null }
      : { code: 'SEARCH_CAPACITY_EXCEEDED' }, { status }))
  })
  expect(await screen.findByText(t(status === 200 ? 'workspace.results.empty' : 'guestSearch.capacity'))).toBeTruthy()
  expect(button.querySelector(`.${styles.loadingSpinner}`)).toBeNull()
  expect(button.getAttribute('aria-busy')).toBe('false')
  expect((button as HTMLButtonElement).disabled).toBe(false)
  expect(input.disabled).toBe(false)
  expect(remove.disabled).toBe(false)
  fireEvent.click(remove)
  expect(screen.queryByText(`${t('upload.selected')}: ${file.name}`)).toBeNull()
})

test.each(['NOT_FOUND', 'NEEDS_INPUT'] as const)('%s gives localized next steps without a member continuation flow', async (status) => {
  const t = createTranslator('en')
  api({ ...guestResult, status, inputPattern: null, resultSet: null, missingFields: ['timeframe'], warnings: [{ code: 'internal-diagnostic', message: 'Do not show this' }] })
  mount('en'); select('en')
  await waitFor(() => expect((screen.getByRole('button', { name: t('search.cta') }) as HTMLButtonElement).disabled).toBe(false))
  fireEvent.click(screen.getByRole('button', { name: t('search.cta') }))
  expect(await screen.findByText(t(status === 'NOT_FOUND' ? 'workspace.results.emptyDescription' : 'guestSearch.needsInput'))).toBeTruthy()
  expect(screen.queryByText('Do not show this')).toBeNull()
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
})

test.each([
  [429, 'GUEST_SEARCH_RATE_LIMIT_EXCEEDED', 'guestSearch.rateLimit'],
  [429, 'GUEST_SEARCH_ALREADY_RUNNING', 'guestSearch.alreadyRunning'],
  [503, 'SEARCH_CAPACITY_EXCEEDED', 'guestSearch.capacity'],
  [503, 'GUEST_SEARCH_LIMITER_UNAVAILABLE', 'guestSearch.unavailable'],
  [504, 'SEARCH_ENGINE_TIMEOUT', 'guestSearch.timeout'],
  [403, 'FORBIDDEN', 'guestSearch.sessionError'],
  [400, 'GUEST_SEARCH_SESSION_REQUIRED', 'guestSearch.sessionError'],
  [413, 'INVALID_REQUEST', 'guestSearch.invalidImage'],
  [422, 'PATTERN_EXTRACTION_FAILED', 'guestSearch.invalidImage'],
] as const)('%s %s is actionable and never automatically replays the POST', async (status, code, messageKey) => {
  const t = createTranslator('ko')
  api({ code, message: 'Raw server diagnostics', details: { retryAfterSeconds: 60 } }, status)
  mount(); select()
  const button = screen.getByRole('button', { name: t('search.cta') })
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
  fireEvent.click(button)
  expect(await screen.findByText(t(messageKey))).toBeTruthy()
  expect(screen.queryByText('Raw server diagnostics')).toBeNull()
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
})

test('cooldown survives changing the image and ends without auto submission', async () => {
  vi.useFakeTimers()
  api({ code: 'GUEST_SEARCH_RATE_LIMIT_EXCEEDED', details: { retryAfterSeconds: 2 } }, 429)
  const t = createTranslator('ko')
  const { result } = renderHook(() => useGuestChartSearch(t))
  await act(async () => result.current.handleFileChange({ target: { files: [file], value: '' } } as unknown as import('react').ChangeEvent<HTMLInputElement>))
  await act(async () => { await result.current.search() })
  expect(result.current.remainingSeconds).toBe(2)
  expect(result.current.canSearch).toBe(false)
  await act(async () => result.current.handleFileChange({ target: { files: [file], value: '' } } as unknown as import('react').ChangeEvent<HTMLInputElement>))
  expect(result.current.canSearch).toBe(false)
  await act(async () => { await vi.advanceTimersByTimeAsync(2000) })
  expect(result.current.canSearch).toBe(true)
  expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
})

test('unmounting the application during a request aborts the browser wait and resets the next application', async () => {
  let signal: AbortSignal | undefined
  fetchMock.mockImplementation(async (_url, init) => {
    if (init?.method !== 'POST') return Response.json(guestSession)
    signal = init.signal ?? undefined
    return await new Promise<Response>((_resolve, reject) => signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError'))))
  })
  const t = createTranslator('ko')
  const view = mount(); select()
  const button = screen.getByRole('button', { name: t('search.cta') })
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
  fireEvent.click(button)
  await waitFor(() => expect(signal).toBeDefined())
  view.unmount()
  expect(signal?.aborted).toBe(true)
  mount()
  expect(screen.queryByRole('link', { name: /Bitcoin/ })).toBeNull()
})


test.each([
  ['text/plain', 5, 'upload.errorInvalidType'],
  ['image/png', 8 * 1024 * 1024 + 1, 'upload.errorFileTooLarge'],
] as const)('invalid %s image of %s bytes is rejected before any API call', async (type, size, message) => {
  const t = createTranslator('ko')
  mount()
  const invalid = new File(['x'], 'invalid.png', { type })
  Object.defineProperty(invalid, 'size', { value: size })
  fireEvent.change(screen.getByLabelText(t('upload.browse')), { target: { files: [invalid] } })
  expect(await screen.findByText(t(message))).toBeTruthy()
  expect(fetchMock).not.toHaveBeenCalled()
  expect((screen.getByRole('button', { name: t('search.cta') }) as HTMLButtonElement).disabled).toBe(true)
})

test('initialization failure stops before the billable POST and leaves a manual retry', async () => {
  fetchMock.mockRejectedValue(new TypeError('Network error'))
  const t = createTranslator('ko')
  mount(); select()
  const button = screen.getByRole('button', { name: t('search.cta') })
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
  fireEvent.click(button)
  expect(await screen.findByText(t('guestSearch.networkError'))).toBeTruthy()
  expect(fetchMock).toHaveBeenCalledOnce()
  expect(String(fetchMock.mock.calls[0][0])).toMatch(/session$/)
  expect((button as HTMLButtonElement).disabled).toBe(false)
})
