import type { Translator } from '../../../shared/types'
import { sampleCalendarDays, sampleJournalTradeCount } from './JournalLandingSample'
import styles from './JournalLandingIllustrations.module.css'

function TransferMarker({ direction, x, y }: { direction: 'deposit' | 'withdrawal'; x: number; y: number }) {
  return (
    <g className={direction === 'deposit' ? styles.depositMarker : styles.withdrawalMarker} data-transfer={direction} transform={`translate(${x} ${y})`}>
      <circle r="10" />
      <path d={direction === 'deposit' ? 'M-4 0h8M0-4v8' : 'M-4 0h8'} />
    </g>
  )
}

export function CapitalFlowIllustration({ t }: { t: Translator }) {
  return (
    <div aria-label={t('journal.landing.flow.chart')} className={styles.flowVisual} role="img">
      <div className={styles.flowMetrics}>
        <div><span>{t('journal.landing.flow.inflow')}</span><strong>+7,640 <small>USDT</small></strong></div>
        <div><span>{t('journal.landing.flow.outflow')}</span><strong className={styles.outflow}>−5,920 <small>USDT</small></strong></div>
      </div>
      <div className={styles.flowChart}>
        <div className={styles.chartHeading}><span>{t('journal.landing.flow.net')}</span><strong>+1,720 <small>USDT</small></strong></div>
        <svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 650 190">
          <defs>
            <linearGradient id="journalFlowFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#66ebd6" stopOpacity=".28" />
              <stop offset="100%" stopColor="#66ebd6" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path className={styles.gridLine} d="M0 42H650M0 96H650M0 150H650" />
          <path d="M0 160L35 151L68 156L94 122L127 128L153 110L185 119L211 80L238 89L269 70L300 75L330 100L362 88L392 57L421 66L451 38L481 51L508 54L537 30L565 43L593 27L620 38L650 18V190H0Z" fill="url(#journalFlowFill)" />
          <path className={styles.flowLine} d="M0 160L35 151L68 156L94 122L127 128L153 110L185 119L211 80L238 89L269 70L300 75L330 100L362 88L392 57L421 66L451 38L481 51L508 54L537 30L565 43L593 27L620 38L650 18" />
          <TransferMarker direction="deposit" x={94} y={122} />
          <TransferMarker direction="deposit" x={211} y={80} />
          <TransferMarker direction="withdrawal" x={300} y={75} />
          <TransferMarker direction="deposit" x={392} y={57} />
          <TransferMarker direction="withdrawal" x={481} y={51} />
          <TransferMarker direction="deposit" x={565} y={43} />
          <circle cx="650" cy="18" r="7" className={styles.flowPoint} />
        </svg>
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
