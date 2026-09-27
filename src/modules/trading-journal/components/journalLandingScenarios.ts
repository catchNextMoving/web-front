import { btcLandingCandles, ethLandingCandles, type LandingCandle } from './journalLandingCandleData'

export type LandingAction = {
  candleIndex: number
  kind: 'initialEntry' | 'additionalEntry' | 'fullExit'
  quantity: number
}

export type LandingScenario = {
  candles: readonly LandingCandle[]
  direction: 'long' | 'short'
  outcome: 'profit' | 'loss'
  startTimeUtc: string
  symbol: 'ETHUSDT' | 'BTCUSDT'
  actions: readonly LandingAction[]
}

const hourlyMs = 60 * 60 * 1000
// Fixed hypothetical taker fee for internally consistent example P&L, not a user's actual Binance fee.
const takerFeeRate = 0.0004

export function landingActionPrice(scenario: LandingScenario, action: LandingAction) {
  return scenario.candles[action.candleIndex][3]
}

export function landingActionTime(scenario: LandingScenario, action: LandingAction) {
  // Hypothetical fills occur at the close of the referenced hourly candle.
  return new Date(Date.parse(scenario.startTimeUtc) + (action.candleIndex + 1) * hourlyMs - 1)
}

export function landingScenarioStats(scenario: LandingScenario) {
  const entries = scenario.actions.filter((action) => action.kind !== 'fullExit')
  const exit = scenario.actions.find((action) => action.kind === 'fullExit')!
  const quantity = entries.reduce((sum, action) => sum + action.quantity, 0)
  const entryNotional = entries.reduce((sum, action) => sum + landingActionPrice(scenario, action) * action.quantity, 0)
  const exitPrice = landingActionPrice(scenario, exit)
  const fee = (entryNotional + exitPrice * quantity) * takerFeeRate
  const grossPnl = (scenario.direction === 'short' ? 1 : -1) * (entryNotional - exitPrice * quantity)

  return {
    averageEntry: entryNotional / quantity,
    exitPrice,
    fee,
    grossPnl,
    netPnl: grossPnl - fee,
    quantity,
    holdHours: exit.candleIndex - entries[0].candleIndex,
  }
}

const ethScenarioBase = {
  actions: [
    { candleIndex: 8, kind: 'initialEntry', quantity: 0.18 },
    { candleIndex: 25, kind: 'additionalEntry', quantity: 0.12 },
    { candleIndex: 44, kind: 'fullExit', quantity: 0.3 },
  ],
  candles: ethLandingCandles,
  direction: 'short',
  outcome: 'profit',
  startTimeUtc: '2026-09-22T16:00:00Z',
  symbol: 'ETHUSDT',
} as const

const btcScenarioBase = {
  actions: [
    { candleIndex: 8, kind: 'initialEntry', quantity: 0.012 },
    { candleIndex: 44, kind: 'fullExit', quantity: 0.012 },
  ],
  candles: btcLandingCandles,
  direction: 'long',
  outcome: 'loss',
  startTimeUtc: '2026-09-22T13:00:00Z',
  symbol: 'BTCUSDT',
} as const

export const landingScenarios: readonly LandingScenario[] = [
  ethScenarioBase,
  btcScenarioBase,
]
