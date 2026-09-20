import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { AuthUser } from '../../auth/api'
import { AppHeader, BusinessFooter } from '../../shell/ui'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import type { JournalEpisodeDetail, JournalTradeEvent, JournalTimeframe } from '../api/tradingJournal.ts'
import { JournalCandlestickChart } from '../components/JournalCandlestickChart.tsx'
import { useTradingJournalDetail } from '../model/useTradingJournalDetail.ts'
import styles from '../components/TradingJournal.module.css'

type TradingJournalDetailPageProps = {
  locale: Locale
  onGoogleLogin: () => void
  onLocaleChange: (locale: Locale) => void
  onLogout: () => void
  onWorkspaceClick: () => void
  t: Translator
  user: AuthUser | null
}

export function TradingJournalDetailPage(props: TradingJournalDetailPageProps) {
  const { episodeId = '' } = useParams()
  const { detail, noteStatus, reload, saveNote, status } = useTradingJournalDetail(episodeId)
  const { locale, t } = props

  return (
    <section className={styles.page}>
      <div className={styles.shell}>
        <AppHeader {...props} />
        <main className={styles.main}>
          <Link className={styles.backLink} to="/trading-journal">← {t('journal.detail.back')}</Link>
          {status === 'loading' ? <DetailSkeleton label={t('journal.detail.loading')} /> : null}
          {status === 'error' || !detail && status !== 'loading' ? (
            <div className={styles.state} role="alert">
              <strong>{t('journal.detail.errorTitle')}</strong>
              <p>{t('journal.detail.errorDescription')}</p>
              <button className={styles.secondaryButton} onClick={reload} type="button">{t('journal.episodes.retry')}</button>
            </div>
          ) : null}
          {detail && status === 'success' ? (
            <>
              <DetailHero detail={detail} locale={locale} t={t} />
              <PositionNote detail={detail} key={detail.id} noteStatus={noteStatus} onSave={saveNote} t={t} />
              <section className={styles.eventList}>
                <header className={styles.timelineHeader}>
                  <h2>{t('journal.detail.timeline')}</h2>
                  <span>{detail.events.length}</span>
                </header>
                {detail.events.map((event) => <EventCard event={event} key={event.id} locale={locale} t={t} />)}
              </section>
            </>
          ) : null}
        </main>
        <BusinessFooter t={t} />
      </div>
    </section>
  )
}

function DetailHero({ detail, locale, t }: { detail: JournalEpisodeDetail; locale: Locale; t: Translator }) {
  const metrics: Array<[string, string, string?]> = [
    [t('journal.episodes.openedAt'), formatDateTime(detail.openedAt, locale)],
    [t('journal.episodes.closedAt'), formatDateTime(detail.closedAt, locale)],
    [t('journal.episodes.entryPrice'), formatNumber(detail.averageEntryPrice, locale)],
    [t('journal.episodes.exitPrice'), formatNumber(detail.averageExitPrice, locale)],
    [t('journal.episodes.realizedPnl'), `${formatSigned(detail.realizedPnl, locale)} USDT`, tone(detail.realizedPnl)],
    [t('journal.episodes.netPnl'), `${formatSigned(detail.netPnl, locale)} USDT`, tone(detail.netPnl)],
  ]
  return (
    <header className={styles.detailHero}>
      <div className={styles.detailTopline}>
        <div>
          <p className={styles.eyebrow}>{t('journal.badge')}</p>
          <h1>{detail.symbol} · {t(`journal.side.${detail.direction}`)}</h1>
        </div>
        <span className={styles.badge} data-result={detail.result}>{t(`journal.result.${detail.result}`)}</span>
      </div>
      <div className={styles.detailMetrics}>
        {metrics.map(([label, value, valueTone]) => <div className={styles.detailMetric} key={label}>
          <span>{label}</span><strong className={valueTone === 'positive' ? styles.positive : valueTone === 'negative' ? styles.negative : undefined}>{value}</strong>
        </div>)}
      </div>
      <div className={styles.policyNotes}>
        <p>{t('journal.detail.chartPolicy')}</p><p>{t('journal.detail.noFuture')}</p>
      </div>
    </header>
  )
}

function PositionNote({ detail, noteStatus, onSave, t }: {
  detail: JournalEpisodeDetail
  noteStatus: 'idle' | 'saving' | 'success' | 'error'
  onSave: (note: string) => Promise<boolean>
  t: Translator
}) {
  const persistedNote = detail.note ?? ''
  const [note, setNote] = useState(persistedNote)
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void onSave(note)
  }
  return (
    <form className={styles.noteCard} onSubmit={handleSubmit}>
      <h2>{t('journal.note.title')}</h2><p>{t('journal.note.description')}</p>
      <textarea aria-label={t('journal.note.title')} maxLength={4000} onChange={(event) => setNote(event.target.value)} placeholder={t('journal.note.placeholder')} value={note} />
      <div className={styles.noteFooter}>
        <div><span>{note.length}/4,000 · {t('journal.note.limit')}</span><div aria-live="polite" className={styles.noteFeedback} data-error={noteStatus === 'error'}>
          {noteStatus === 'success' ? t('journal.note.saved') : noteStatus === 'error' ? t('journal.note.error') : ''}
        </div></div>
        <button className={styles.primaryButton} disabled={noteStatus === 'saving' || note === persistedNote} type="submit">
          {t(noteStatus === 'saving' ? 'journal.note.saving' : 'journal.note.save')}
        </button>
      </div>
    </form>
  )
}

function EventCard({ event, locale, t }: { event: JournalTradeEvent; locale: Locale; t: Translator }) {
  const available = event.charts.map((chart) => chart.timeframe)
  const [timeframe, setTimeframe] = useState<JournalTimeframe>(available[0] ?? '5m')
  const chart = event.charts.find((item) => item.timeframe === timeframe) ?? event.charts[0]
  return (
    <article className={styles.eventCard}>
      <header className={styles.eventHeader}>
        <div>
          <h3><span className={styles.badge}>{event.type}</span>{t(`journal.event.${event.type}`)}</h3>
          <dl>
            <div><dt>{t('journal.event.executedAt')}</dt><dd><time dateTime={new Date(event.executedAtEpochMs).toISOString()}>{formatExactTime(event.executedAtEpochMs, locale)}</time></dd></div>
            <div><dt>{t('journal.event.price')}</dt><dd>{formatNumber(event.averagePrice, locale)}</dd></div>
            <div><dt>{t('journal.event.quantity')}</dt><dd>{formatNumber(event.quantity, locale)}</dd></div>
            <div><dt>{t(`journal.event.${event.orderSide}`)}</dt><dd>{event.orderSide}</dd></div>
          </dl>
        </div>
        <div aria-label="Timeframe" className={styles.timeframeTabs}>
          {available.map((value) => <button aria-pressed={value === timeframe} key={value} onClick={() => setTimeframe(value)} type="button">{value}</button>)}
        </div>
      </header>
      {chart ? <JournalCandlestickChart chart={chart} locale={locale} t={t} /> : <div className={styles.chartEmpty}>{t('journal.chart.empty')}</div>}
    </article>
  )
}

function DetailSkeleton({ label }: { label: string }) {
  return <div aria-label={label} className={styles.skeletonList}><div className={styles.skeleton} /><div className={styles.skeleton} /><div className={styles.skeleton} /></div>
}
function tone(value: number) { return value > 0 ? 'positive' : value < 0 ? 'negative' : undefined }
function formatDateTime(value: string | null, locale: Locale) {
  return value ? new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—'
}
function formatExactTime(value: number, locale: Locale) {
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    day: '2-digit', fractionalSecondDigits: 3, hour: '2-digit', minute: '2-digit',
    month: 'short', second: '2-digit', year: 'numeric',
  }).format(new Date(value))
}
function formatNumber(value: number | null, locale: Locale) {
  return value === null ? '—' : new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { maximumFractionDigits: 8 }).format(value)
}
function formatSigned(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { maximumFractionDigits: 2, signDisplay: 'always' }).format(value)
}
