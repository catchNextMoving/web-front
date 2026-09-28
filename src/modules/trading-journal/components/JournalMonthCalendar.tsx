import { useId, useMemo } from 'react'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import { journalMonthCells, journalPnlTone, shiftJournalMonth, type JournalMonthDay } from '../model/journalMonthCalendar.ts'
import type { JournalLoadStatus } from '../model/journalOverviewTypes.ts'
import styles from './JournalMonthCalendar.module.css'

type Props = {
  days: JournalMonthDay[]
  expanded: boolean
  locale: Locale
  month: string
  today: string
  onExpandedChange: (expanded: boolean) => void
  onMonthChange: (month: string) => void
  onRetry: () => void
  status: JournalLoadStatus
  t: Translator
}

export function JournalMonthCalendar({ days, expanded, locale, month, today, onExpandedChange, onMonthChange, onRetry, status, t }: Props) {
  const panelId = useId()
  const language = locale === 'ko' ? 'ko-KR' : 'en-US'
  const cells = useMemo(() => journalMonthCells(month), [month])
  const dayMap = new Map(days.map((day) => [day.date, day]))
  const monthDays = days.filter((day) => day.date.startsWith(month) && day.available)
  const empty = status === 'success' && monthDays.length > 0 && monthDays.every((day) => day.wins === 0 && day.losses === 0)
  const monthLabel = new Intl.DateTimeFormat(language, { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`))
  const number = new Intl.NumberFormat(language, { signDisplay: 'always', maximumFractionDigits: 2 })
  const weekday = new Intl.DateTimeFormat(language, { weekday: 'short', timeZone: 'UTC' })
  return <section aria-label={t('journal.month.title')} className={styles.calendar}>
    <button aria-controls={panelId} aria-expanded={expanded} className={styles.toggle} onClick={() => onExpandedChange(!expanded)} type="button">
      <span>{t('journal.month.title')}</span><span className={styles.toggleHint}>{t(expanded ? 'journal.month.collapse' : 'journal.month.expand')} <span aria-hidden="true">{expanded ? '−' : '+'}</span></span>
    </button>
    <div hidden={!expanded} id={panelId}>
      {expanded ? <div className={styles.body}>
        <div className={styles.header}>
          <div><h3>{monthLabel}</h3><p>{t('journal.month.description')}</p></div>
          <div className={styles.controls}>
            <button onClick={() => onMonthChange(today.slice(0, 7))} type="button">{t('journal.month.today')}</button>
            <button aria-label={t('journal.month.previous')} disabled={month <= '1970-01'} onClick={() => onMonthChange(shiftJournalMonth(month, -1))} type="button">‹</button>
            <label><span className={styles.srOnly}>{t('journal.month.period')}</span><input aria-label={t('journal.month.period')} type="month" min="1970-01" max="9998-12" value={month} onChange={(event) => {
              const value = event.target.value
              if (/^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value >= '1970-01' && value <= '9998-12') onMonthChange(value)
            }} /></label>
            <button aria-label={t('journal.month.next')} disabled={month >= '9998-12'} onClick={() => onMonthChange(shiftJournalMonth(month, 1))} type="button">›</button>
          </div>
        </div>
        {status === 'loading' ? <p className={styles.state} role="status">{t('journal.calendar.loading')}</p> : null}
        {status === 'error' ? <p className={styles.state} role="alert">{t('journal.calendar.error')} <button onClick={onRetry} type="button">{t('journal.episodes.retry')}</button></p> : null}
        {empty ? <p className={styles.state} role="status">{t('journal.month.empty')}</p> : null}
        <div className={styles.scroll}>
          <table className={styles.table} aria-label={monthLabel} aria-busy={status === 'loading'}>
            <thead><tr>{Array.from({ length: 7 }, (_, day) => <th key={day} scope="col">{weekday.format(new Date(Date.UTC(2026, 0, 4 + day)))}</th>)}</tr></thead>
            <tbody>{Array.from({ length: cells.length / 7 }, (_, week) => <tr key={week}>
              {cells.slice(week * 7, week * 7 + 7).map((date, column) => {
                const day = date ? dayMap.get(date) : undefined
                const available = status === 'success' && day?.available
                const tone = available ? journalPnlTone(day.netPnlByAsset) : 'neutral'
                return <td className={date ? styles.day : styles.blank} data-date={date ?? undefined} data-tone={tone} key={date ?? `blank-${column}`}>
                  {date ? <>
                    <time className={date === today ? styles.today : styles.date} dateTime={date}>{Number(date.slice(-2))}</time>
                    {available ? <>
                      <div className={styles.counts}><span className={styles.profit}>{t('journal.month.wins')} {day.wins}</span><span className={styles.loss}>{t('journal.month.losses')} {day.losses}</span></div>
                      <span className={styles.pnlLabel}>{t('journal.month.netPnl')}</span>
                      {Object.keys(day.netPnlByAsset).length ? Object.entries(day.netPnlByAsset).map(([asset, amount]) => <strong className={amount > 0 ? styles.profit : amount < 0 ? styles.loss : styles.neutral} key={asset}>{number.format(amount)} <small>{asset}</small></strong>) : <strong className={styles.neutral}>0</strong>}
                      {tone === 'mixed' ? <small className={styles.mixed}>{t('journal.month.mixed')}</small> : null}
                    </> : <span className={styles.unavailable}>{status === 'success' ? t('journal.month.unavailable') : '—'}</span>}
                  </> : null}
                </td>
              })}
            </tr>)}</tbody>
          </table>
        </div>
      </div> : null}
    </div>
  </section>
}
