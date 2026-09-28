import type { Translator } from '../../../shared/types'
import { sampleCalendarDays, sampleJournalTradeCount } from './JournalLandingSample'
import styles from './JournalLandingIllustrations.module.css'

const transferExamples = [
  { direction: 'deposit', amount: '+3,240', x: 94, y: 122, cardX: 102, cardY: 72 },
  { direction: 'withdrawal', amount: '−2,120', x: 300, y: 75, cardX: 145, cardY: 25 },
  { direction: 'deposit', amount: '+4,400', x: 392, y: 57, cardX: 305, cardY: 7 },
  { direction: 'withdrawal', amount: '−3,800', x: 620, y: 38, cardX: 468, cardY: -12 },
] as const

function TransferMarker({ amount, cardX, cardY, direction, t, x, y }: {
  amount: string
  cardX: number
  cardY: number
  direction: 'deposit' | 'withdrawal'
  t: Translator
  x: number
  y: number
}) {
  return (
    <g data-transfer={direction}>
      <g className={direction === 'deposit' ? styles.depositMarker : styles.withdrawalMarker} transform={`translate(${x} ${y})`}>
        <circle r="10" />
        <path d={direction === 'deposit' ? 'M-4 0h8M0-4v8' : 'M-4 0h8'} />
      </g>
      <g className={direction === 'deposit' ? styles.depositCallout : styles.withdrawalCallout} transform={`translate(${cardX} ${cardY})`}>
        <rect height="42" rx="7" width="145" />
        <text className={styles.transferLabel} x="10" y="16">{t(direction === 'deposit' ? 'journal.landing.flow.inflow' : 'journal.landing.flow.outflow')}</text>
        <text className={styles.transferAmount} x="10" y="34">{amount} USDT</text>
      </g>
    </g>
  )
}

export function CapitalFlowIllustration({ t }: { t: Translator }) {
  return (
    <div aria-description={transferExamples.map(({ amount, direction }) => `${t(direction === 'deposit' ? 'journal.landing.flow.inflow' : 'journal.landing.flow.outflow')} ${amount} USDT`).join(', ')}
      aria-label={t('journal.landing.flow.chart')} className={styles.flowVisual} role="img">
      <div className={styles.flowMetrics}>
        <div><span>{t('journal.landing.flow.inflow')}</span><strong>+7,640 <small>USDT</small></strong></div>
        <div><span>{t('journal.landing.flow.outflow')}</span><strong className={styles.outflow}>−5,920 <small>USDT</small></strong></div>
      </div>
      <div className={styles.flowChart}>
        <div className={styles.chartHeading}><span>{t('journal.landing.flow.net')}</span><strong>+1,720 <small>USDT</small></strong></div>
        <div className={styles.flowPlot}>
          <svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 650 235">
            <defs>
              <linearGradient id="journalFlowFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#66ebd6" stopOpacity=".28" />
                <stop offset="100%" stopColor="#66ebd6" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g transform="translate(0 45)">
              <path className={styles.gridLine} d="M0 42H650M0 96H650M0 150H650" />
              <path d="M0 160L35 151L68 156L94 122L127 128L153 110L185 119L211 80L238 89L269 70L300 75L330 100L362 88L392 57L421 66L451 38L481 51L508 54L537 30L565 43L593 27L620 38L650 18V190H0Z" fill="url(#journalFlowFill)" />
              <path className={styles.flowLine} d="M0 160L35 151L68 156L94 122L127 128L153 110L185 119L211 80L238 89L269 70L300 75L330 100L362 88L392 57L421 66L451 38L481 51L508 54L537 30L565 43L593 27L620 38L650 18" />
              {transferExamples.map((transfer) => <TransferMarker {...transfer} key={`${transfer.direction}-${transfer.x}`} t={t} />)}
              <circle cx="650" cy="18" r="7" className={styles.flowPoint} />
            </g>
          </svg>
        </div>
      </div>
    </div>
  )
}

export function TradeCalendarIllustration({ t }: { t: Translator }) {
  return (
    <div aria-label={t('journal.landing.calendar.chart')} className={styles.calendarVisual} role="img">
      <div className={styles.calendarTop}>
        <span>{t('journal.landing.calendar.total')}</span>
        <strong>{sampleJournalTradeCount} <small>{t('journal.landing.calendar.unit')}</small></strong>
      </div>
      <div aria-hidden="true" className={styles.calendarMonths}><span>07</span><span>08</span><span>09</span></div>
      <div aria-hidden="true" className={styles.heatmap}>
        {sampleCalendarDays.map(({ count, date, tone }) => (
          <span className={`${styles.heatCell} ${count ? styles[tone] : styles.heatEmpty}`}
            data-level={Math.min(4, count)} key={date}>{count || null}</span>
        ))}
      </div>
      <div className={styles.calendarFooter}>
        <span className={styles.calendarDate}>2026.09.17 <b>3 {t('journal.landing.calendar.unit')}</b></span>
        <span className={styles.calendarLoss}>−14.28 USDT</span>
      </div>
      <div className={styles.calendarLegend}>
        <span><i className={styles.profitSwatch} />{t('journal.landing.calendar.profit')}</span>
        <span><i className={styles.lossSwatch} />{t('journal.landing.calendar.loss')}</span>
      </div>
    </div>
  )
}
