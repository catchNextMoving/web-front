import { useMemo, useRef, useState, type FocusEvent, type MouseEvent } from 'react'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import type { JournalEpisodeCalendar, JournalEpisodeCalendarDay } from '../api/tradingJournal.ts'
import type { JournalLoadStatus } from '../model/journalOverviewTypes.ts'
import styles from './TradingJournal.module.css'

type Props = {
  calendar: JournalEpisodeCalendar | null
  historyYears: number
  locale: Locale
  onSelectDate: (date: string | undefined) => void
  onYearChange: (year: number) => void
  onRetry: () => void
  selectedDate: string
  status: JournalLoadStatus
  t: Translator
  year: number
}

function localDate(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}

export function JournalYearCalendar({ calendar, historyYears, locale, onRetry, onSelectDate, onYearChange, selectedDate, status, t, year }: Props) {
  const sectionRef = useRef<HTMLElement>(null)
  const [hovered, setHovered] = useState<{ day: JournalEpisodeCalendarDay; x: number; y: number } | null>(null)
  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: Math.min(11, Math.max(2, historyYears + 1)) }, (_, index) => currentYear - index)
  if (selectedDate && !years.includes(Number(selectedDate.slice(0, 4)))) years.push(Number(selectedDate.slice(0, 4)))
  const { days, months } = useMemo(() => {
    const first = new Date(Date.UTC(year, 0, 1))
    const last = new Date(Date.UTC(year + 1, 0, 1))
    const start = new Date(first)
    start.setUTCDate(start.getUTCDate() - start.getUTCDay())
    const cells: Array<{ date: string; inYear: boolean }> = []
    const monthColumns: Array<{ month: number; column: number }> = []
    for (const cursor = new Date(start); cursor < last; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
      if (cursor.getUTCDate() === 1 && cursor.getUTCFullYear() === year) {
        monthColumns.push({ month: cursor.getUTCMonth(), column: Math.floor(cells.length / 7) + 1 })
      }
      cells.push({ date: localDate(cursor), inYear: cursor.getUTCFullYear() === year })
    }
    while (cells.length % 7 !== 0) {
      const cursor = new Date(`${cells.at(-1)?.date}T00:00:00Z`)
      cursor.setUTCDate(cursor.getUTCDate() + 1)
      cells.push({ date: localDate(cursor), inYear: false })
    }
    return { days: cells, months: monthColumns }
  }, [year])
  const dateFormatter = new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    dateStyle: 'full', timeZone: 'UTC',
  })
  const monthFormatter = new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    month: 'short', timeZone: 'UTC',
  })
  const dayMap = new Map(calendar?.days.map((day) => [day.date, day]) ?? [])
  const weekdayFormatter = new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    weekday: 'short', timeZone: 'UTC',
  })

  function dayTone(day: JournalEpisodeCalendarDay) {
    const values = Object.values(day.netPnlByAsset)
    // The API provides a net amount per asset, not a converted cross-asset total.
    if (values.some((value) => value > 0) && values.some((value) => value < 0)) return 'neutral'
    if (values.some((value) => value > 0)) return 'profit'
    if (values.some((value) => value < 0)) return 'loss'
    return 'neutral'
  }

  function showTooltip(day: JournalEpisodeCalendarDay, target: HTMLButtonElement) {
    const section = sectionRef.current?.getBoundingClientRect()
    if (!section) return
    const bounds = target.getBoundingClientRect()
    setHovered({ day, x: Math.max(8, Math.min(section.width - 448, bounds.left - section.left - 95)),
      y: bounds.top - section.top - 6 })
  }

  function handleMouseEnter(day: JournalEpisodeCalendarDay | undefined, event: MouseEvent<HTMLButtonElement>) {
    if (day) showTooltip(day, event.currentTarget)
  }

  function handleFocus(day: JournalEpisodeCalendarDay | undefined, event: FocusEvent<HTMLButtonElement>) {
    if (day) showTooltip(day, event.currentTarget)
  }

  function dayLabel(day: JournalEpisodeCalendarDay) {
    const date = dateFormatter.format(new Date(`${day.date}T00:00:00Z`))
    const pnl = Object.entries(day.netPnlByAsset).map(([asset, value]) => `${new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { maximumFractionDigits: 2, signDisplay: 'always' }).format(value)} ${asset}`).join(', ')
    const values = Object.values(day.netPnlByAsset)
    const mixedAssets = values.some((value) => value > 0) && values.some((value) => value < 0)
    return `${date} · ${day.episodeCount} ${t('journal.calendar.trades')}${pnl ? ` · ${pnl}` : ''}${mixedAssets ? ` · ${t('journal.calendar.noCrossAssetTotal')}` : ''}`
  }

  return <section aria-label={t('journal.calendar.title')} className={styles.yearCalendar} ref={sectionRef}>
    <header className={styles.calendarHeader}>
      <div><h2>{t('journal.calendar.title')}</h2><p>{t('journal.calendar.description')}</p></div>
      <div className={styles.calendarControls}>
        {selectedDate ? <button className={styles.calendarClear} onClick={() => onSelectDate(undefined)} type="button">
          {t('journal.calendar.clear')}
        </button> : null}
        <label className={styles.calendarYear}><span>{t('journal.calendar.year')}</span><select onChange={(event) => {
          onYearChange(Number(event.target.value))
          onSelectDate(undefined)
        }} value={year}>
          {years.map((option) => <option key={option} value={option}>{option}</option>)}
        </select></label>
      </div>
    </header>
    {status === 'loading' ? <p className={styles.calendarState} role="status">{t('journal.calendar.loading')}</p> : null}
    {status === 'error' ? <p className={styles.calendarState} role="alert">{t('journal.calendar.error')} <button className={styles.textButton} onClick={onRetry} type="button">{t('journal.episodes.retry')}</button></p> : null}
    {status === 'success' && calendar?.days.every((day) => day.episodeCount === 0) ? <p className={styles.calendarState}>{t('journal.calendar.empty')}</p> : null}
    <div className={styles.calendarScroll} onScroll={() => setHovered(null)}>
      <div className={styles.calendarLayout}>
        <div aria-hidden="true" className={styles.calendarWeekdays}>
          {Array.from({ length: 7 }, (_, index) => <span key={index}>
            {weekdayFormatter.format(new Date(Date.UTC(2026, 0, 4 + index)))}
          </span>)}
        </div>
        <div className={styles.calendarBody}>
          <div className={styles.calendarMonths} style={{ gridTemplateColumns: `repeat(${days.length / 7}, var(--calendar-cell))` }}>
            {months.map(({ month, column }) => <span key={month} style={{ gridColumn: column }}>
              {monthFormatter.format(new Date(Date.UTC(year, month, 1)))}
            </span>)}
          </div>
          <div className={styles.calendarDays} style={{ gridTemplateColumns: `repeat(${days.length / 7}, var(--calendar-cell))` }}>
            {days.map(({ date, inYear }) => {
              const day = dayMap.get(date)
              return inYear ? <button aria-label={day ? dayLabel(day) : dateFormatter.format(new Date(`${date}T00:00:00Z`))}
                aria-pressed={selectedDate === date} className={styles.calendarDay} data-date={date} data-level={day ? Math.min(4, day.episodeCount) : 0}
                data-tone={day ? dayTone(day) : 'neutral'}
                disabled={!day || day.fromEpochMs === null || day.toEpochMs === null} key={date}
                onBlur={() => setHovered(null)} onClick={() => onSelectDate(selectedDate === date ? undefined : date)}
                onFocus={(event) => handleFocus(day, event)} onMouseEnter={(event) => handleMouseEnter(day, event)}
                onMouseLeave={() => setHovered(null)} type="button">{day?.episodeCount ? (day.episodeCount > 99 ? '99+' : day.episodeCount) : null}</button>
                : <span aria-hidden="true" className={styles.calendarGap} key={date} />
            })}
          </div>
        </div>
      </div>
    </div>
    {hovered ? <div className={styles.calendarTooltip} role="tooltip" style={{ left: hovered.x, top: hovered.y }}>
      {dayLabel(hovered.day)}
    </div> : null}
  </section>
}
