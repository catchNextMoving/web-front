import { useState } from 'react'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import { LandingCandlestickChart } from './LandingCandlestickChart'
import {
  landingActionPrice,
  landingActionTime,
  landingScenarioStats,
  landingScenarios,
  type LandingAction,
} from './journalLandingScenarios'
import styles from './JournalLandingTradePreview.module.css'

type PreviewProps = { locale: Locale; t: Translator }

function formatAmount(value: number, locale: Locale, digits = 2) {
  return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

function formatSignedAmount(value: number, locale: Locale) {
  return `${value >= 0 ? '+' : '−'}${formatAmount(Math.abs(value), locale)}`
}

function formatTime(date: Date, locale: Locale) {
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    day: '2-digit', hour: '2-digit', hour12: false, minute: '2-digit', month: '2-digit',
    timeZone: 'Asia/Seoul', year: 'numeric',
  }).format(date)
}

export function PositionReviewPreview({ locale, t }: PreviewProps) {
  return (
    <div className={styles.previewStack}>
      {landingScenarios.map((scenario) => {
        const stats = landingScenarioStats(scenario)
        const entry = scenario.actions[0]
        const exit = scenario.actions.at(-1)!
        const entryTime = landingActionTime(scenario, entry)
        const exitTime = landingActionTime(scenario, exit)
        return <article className={styles.positionCard} key={scenario.symbol}>
          <div className={styles.positionInfo}>
            <div className={styles.symbolRow}>
              <span aria-hidden="true" className={styles.coin}>{scenario.symbol.slice(0, 1)}</span>
              <strong>{scenario.symbol}</strong>
              <span className={scenario.direction === 'short' ? styles.shortBadge : styles.longBadge}>
                {t(`journal.landing.position.${scenario.direction}`)}
              </span>
              <span className={scenario.outcome === 'profit' ? styles.profitBadge : styles.lossBadge}>
                {t(`journal.landing.position.${scenario.outcome}`)}
              </span>
            </div>
            <dl className={styles.positionMetrics}>
              <div><dt>{t('journal.landing.position.entryTime')}</dt><dd><time dateTime={entryTime.toISOString()}>{formatTime(entryTime, locale)}</time></dd></div>
              <div><dt>{t('journal.landing.position.exitTime')}</dt><dd><time dateTime={exitTime.toISOString()}>{formatTime(exitTime, locale)}</time></dd></div>
              <div><dt>{t('journal.landing.position.holding')}</dt><dd>{stats.holdHours} {t('journal.landing.position.hours')}</dd></div>
              <div><dt>{t('journal.landing.position.averageEntry')}</dt><dd>{formatAmount(stats.averageEntry, locale)} USDT</dd></div>
              <div><dt>{t('journal.landing.position.averageExit')}</dt><dd>{formatAmount(stats.exitPrice, locale)} USDT</dd></div>
              <div><dt>{t('journal.landing.position.realizedPnl')}</dt><dd className={scenario.outcome === 'profit' ? styles.profitText : styles.lossText}>{formatSignedAmount(stats.grossPnl, locale)} USDT</dd></div>
              <div><dt>{t('journal.landing.position.fee')}</dt><dd>−{formatAmount(stats.fee, locale)} USDT</dd></div>
            </dl>
          </div>
          <div className={styles.positionChart}>
            <div className={styles.chartHeader}><span>{t('journal.landing.position.candlePreview')}</span><span>1h</span></div>
            <LandingCandlestickChart locale={locale} scenario={scenario} t={t} />
            <p>{t('journal.landing.candle.source')} · 2026.09.22–24</p>
          </div>
          <div className={styles.positionResult}>
            <span>{t('journal.landing.position.netPnl')}</span>
            <strong className={scenario.outcome === 'profit' ? styles.profitText : styles.lossText}>
              {formatSignedAmount(stats.netPnl, locale)} <small>USDT</small>
            </strong>
            <span>{t('journal.landing.preview.virtual')}</span>
          </div>
        </article>
      })}
    </div>
  )
}

function actionMessageKey(action: LandingAction) {
  return `journal.landing.timeline.${action.kind}` as const
}

export function ActionTimelinePreview({ locale, t }: PreviewProps) {
  const scenario = landingScenarios[0]
  const [selectedActionIndex, setSelectedActionIndex] = useState(1)
  const selectedAction = scenario.actions[selectedActionIndex]
  const actionTime = landingActionTime(scenario, selectedAction)

  return (
    <div className={styles.timelinePreview}>
      <div className={styles.timelineTop}>
        <div>
          <p className={styles.timelineEyebrow}>ORDER TIMELINE · ETHUSDT</p>
          <h3>{t('journal.landing.timeline.actions')} <sup>{scenario.actions.length}</sup></h3>
        </div>
        <span className={styles.virtualLabel}>{t('journal.landing.preview.virtual')}</span>
      </div>
      <div aria-label={t('journal.landing.timeline.actions')} className={styles.actionTabs}>
        {scenario.actions.map((action, index) => (
          <button aria-pressed={selectedActionIndex === index} className={selectedActionIndex === index ? styles.selectedAction : undefined}
            key={action.kind} onClick={() => setSelectedActionIndex(index)} type="button">
            <span>{index + 1}</span>{t(actionMessageKey(action))}
          </button>
        ))}
      </div>
      <div className={styles.timelinePanel}>
        <div className={styles.timelinePanelHeader}>
          <strong>{t(actionMessageKey(selectedAction))}</strong>
          <span>ETHUSDT · 1h</span>
        </div>
        <dl className={styles.actionMetrics}>
          <div><dt>{t('journal.landing.timeline.fillTime')}</dt><dd><time dateTime={actionTime.toISOString()}>{formatTime(actionTime, locale)}</time></dd></div>
          <div><dt>{t('journal.landing.timeline.fillPrice')}</dt><dd>{formatAmount(landingActionPrice(scenario, selectedAction), locale)} USDT</dd></div>
          <div><dt>{t('journal.landing.timeline.quantity')}</dt><dd>{formatAmount(selectedAction.quantity, locale)} ETH</dd></div>
          <div><dt>{t('journal.landing.timeline.side')}</dt><dd>{selectedAction.kind === 'fullExit' ? 'BUY' : 'SELL'}</dd></div>
        </dl>
        <div className={styles.timelineChart}>
          <LandingCandlestickChart locale={locale} scenario={scenario} selectedActionIndex={selectedActionIndex} t={t} />
        </div>
        <p className={styles.timelineSource}>{t('journal.landing.candle.source')} · 2026.09.22–24 <span>{t('journal.landing.timeline.markerNote')}</span></p>
      </div>
    </div>
  )
}
