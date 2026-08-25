import type { MarketCandle } from '../../lib/api/marketData'

export type IndicatorPoint = {
  time: number
  value: number
}

export type BollingerBandPoint = {
  lower: number
  middle: number
  time: number
  upper: number
}

export type MacdPoint = {
  histogram: number | null
  macd: number
  signal: number | null
  time: number
}

export type MultiValueIndicatorPoint = {
  time: number
  values: Record<string, number>
}

export function calculateSimpleMovingAverage(candles: MarketCandle[], period: number) {
  if (!isValidPeriod(period)) return []
  const result: IndicatorPoint[] = []
  let sum = 0

  candles.forEach((candle, index) => {
    sum += candle.close

    if (index >= period) {
      sum -= candles[index - period].close
    }

    if (index >= period - 1) {
      result.push({ time: candle.time, value: sum / period })
    }
  })

  return result
}

export function calculateExponentialMovingAverage(candles: MarketCandle[], period = 20) {
  return valuesToPoints(candles, calculateEmaValues(candles.map((candle) => candle.close), period))
}

export function calculateSimpleMovingAveragePoints(points: IndicatorPoint[], period: number) {
  if (!isValidPeriod(period)) return []
  return points.flatMap((point, index): IndicatorPoint[] => {
    if (index < period - 1) return []
    const window = points.slice(index - period + 1, index + 1)
    return [{
      time: point.time,
      value: window.reduce((sum, item) => sum + item.value, 0) / period,
    }]
  })
}

export function calculateExponentialMovingAveragePoints(points: IndicatorPoint[], period: number) {
  if (!isValidPeriod(period)) return []
  const values = calculateEmaValues(points.map((point) => point.value), period)
  return points.flatMap((point, index): IndicatorPoint[] => (
    values[index] === null ? [] : [{ time: point.time, value: values[index] ?? 0 }]
  ))
}

export function calculateAtr(candles: MarketCandle[], period = 14) {
  if (!isValidPeriod(period)) return []
  if (candles.length < period + 1) return []
  const trueRanges = candles.map((candle, index) => index === 0
    ? candle.high - candle.low
    : Math.max(
      candle.high - candle.low,
      Math.abs(candle.high - candles[index - 1].close),
      Math.abs(candle.low - candles[index - 1].close),
    ))
  const values = wilderAverage(trueRanges, period)
  return valuesToPoints(candles, values)
}

export function calculateDmi(candles: MarketCandle[], period = 14) {
  if (!isValidPeriod(period)) return []
  if (candles.length < period + 1) return []
  const trueRanges = candles.map((candle, index) => index === 0 ? 0 : Math.max(
    candle.high - candle.low,
    Math.abs(candle.high - candles[index - 1].close),
    Math.abs(candle.low - candles[index - 1].close),
  ))
  const plusDm = candles.map((candle, index) => {
    if (index === 0) return 0
    const up = candle.high - candles[index - 1].high
    const down = candles[index - 1].low - candle.low
    return up > down && up > 0 ? up : 0
  })
  const minusDm = candles.map((candle, index) => {
    if (index === 0) return 0
    const up = candle.high - candles[index - 1].high
    const down = candles[index - 1].low - candle.low
    return down > up && down > 0 ? down : 0
  })
  const atr = wilderAverage(trueRanges, period)
  const plus = wilderAverage(plusDm, period)
  const minus = wilderAverage(minusDm, period)
  const dx = candles.map<number | null>((_, index) => {
    if (atr[index] === null || !atr[index]) return null
    const plusDi = 100 * (plus[index] ?? 0) / atr[index]
    const minusDi = 100 * (minus[index] ?? 0) / atr[index]
    const denominator = plusDi + minusDi
    return denominator === 0 ? 0 : 100 * Math.abs(plusDi - minusDi) / denominator
  })
  const firstDx = dx.findIndex((value) => value !== null)
  const adxTail = firstDx < 0 ? [] : wilderAverage(dx.slice(firstDx).map((value) => value ?? 0), period)
  return candles.flatMap((candle, index): MultiValueIndicatorPoint[] => {
    if (atr[index] === null || !atr[index]) return []
    const adx = firstDx < 0 || index < firstDx ? null : adxTail[index - firstDx]
    if (adx === null) return []
    return [{ time: candle.time, values: {
      adx,
      minusDi: 100 * (minus[index] ?? 0) / atr[index],
      plusDi: 100 * (plus[index] ?? 0) / atr[index],
    } }]
  })
}

export function calculateParabolicSar(candles: MarketCandle[], step = 0.02, maximum = 0.2) {
  if (!Number.isFinite(step) || !Number.isFinite(maximum) || step <= 0 || maximum <= 0 || step > maximum) return []
  if (candles.length < 2) return []
  let rising = candles[1].close >= candles[0].close
  let sar = rising ? candles[0].low : candles[0].high
  let extreme = rising ? Math.max(candles[0].high, candles[1].high) : Math.min(candles[0].low, candles[1].low)
  let acceleration = step
  const result: IndicatorPoint[] = [{ time: candles[1].time, value: sar }]
  for (let index = 2; index < candles.length; index += 1) {
    sar += acceleration * (extreme - sar)
    if (rising) {
      sar = Math.min(sar, candles[index - 1].low, candles[index - 2].low)
      if (candles[index].low < sar) {
        rising = false; sar = extreme; extreme = candles[index].low; acceleration = step
      } else if (candles[index].high > extreme) {
        extreme = candles[index].high; acceleration = Math.min(maximum, acceleration + step)
      }
    } else {
      sar = Math.max(sar, candles[index - 1].high, candles[index - 2].high)
      if (candles[index].high > sar) {
        rising = true; sar = extreme; extreme = candles[index].high; acceleration = step
      } else if (candles[index].low < extreme) {
        extreme = candles[index].low; acceleration = Math.min(maximum, acceleration + step)
      }
    }
    result.push({ time: candles[index].time, value: sar })
  }
  return result
}

export function calculateSupertrend(candles: MarketCandle[], period = 10, multiplier = 3) {
  if (!isValidPeriod(period) || !Number.isFinite(multiplier) || multiplier <= 0) return []
  const atrByTime = new Map(calculateAtr(candles, period).map((point) => [point.time, point.value]))
  let finalUpper = 0
  let finalLower = 0
  let supertrend = 0
  return candles.flatMap((candle, index): MultiValueIndicatorPoint[] => {
    const atr = atrByTime.get(candle.time)
    if (atr === undefined) return []
    const previousFinalUpper = finalUpper
    const previousFinalLower = finalLower
    const previousSupertrend = supertrend
    const middle = (candle.high + candle.low) / 2
    const basicUpper = middle + multiplier * atr
    const basicLower = middle - multiplier * atr
    const previous = candles[index - 1]
    finalUpper = index === period || basicUpper < previousFinalUpper || previous.close > previousFinalUpper ? basicUpper : previousFinalUpper
    finalLower = index === period || basicLower > previousFinalLower || previous.close < previousFinalLower ? basicLower : previousFinalLower
    if (index === period) supertrend = candle.close <= finalUpper ? finalUpper : finalLower
    else if (previousSupertrend === previousFinalUpper) supertrend = candle.close <= finalUpper ? finalUpper : finalLower
    else supertrend = candle.close >= finalLower ? finalLower : finalUpper
    return [{ time: candle.time, values: { direction: supertrend <= candle.close ? 1 : -1, supertrend } }]
  })
}

export function calculateBollingerBands(
  candles: MarketCandle[],
  period = 20,
  standardDeviationMultiplier = 2,
) {
  if (!isValidPeriod(period) || !Number.isFinite(standardDeviationMultiplier) || standardDeviationMultiplier <= 0) return []
  const result: BollingerBandPoint[] = []
  let sum = 0
  let squareSum = 0

  candles.forEach((candle, index) => {
    sum += candle.close
    squareSum += candle.close ** 2

    if (index >= period) {
      const removedClose = candles[index - period].close
      sum -= removedClose
      squareSum -= removedClose ** 2
    }

    if (index < period - 1) {
      return
    }

    const middle = sum / period
    const variance = Math.max(0, squareSum / period - middle ** 2)
    const deviation = Math.sqrt(variance) * standardDeviationMultiplier

    result.push({
      lower: middle - deviation,
      middle,
      time: candle.time,
      upper: middle + deviation,
    })
  })

  return result
}

export function calculateRsi(candles: MarketCandle[], period = 14) {
  if (!isValidPeriod(period)) return []
  if (candles.length <= period) {
    return []
  }

  const result: IndicatorPoint[] = []
  let averageGain = 0
  let averageLoss = 0

  for (let index = 1; index <= period; index += 1) {
    const change = candles[index].close - candles[index - 1].close
    averageGain += Math.max(change, 0)
    averageLoss += Math.max(-change, 0)
  }

  averageGain /= period
  averageLoss /= period
  result.push({ time: candles[period].time, value: toRsi(averageGain, averageLoss) })

  for (let index = period + 1; index < candles.length; index += 1) {
    const change = candles[index].close - candles[index - 1].close
    const gain = Math.max(change, 0)
    const loss = Math.max(-change, 0)
    averageGain = (averageGain * (period - 1) + gain) / period
    averageLoss = (averageLoss * (period - 1) + loss) / period
    result.push({ time: candles[index].time, value: toRsi(averageGain, averageLoss) })
  }

  return result
}

export function calculateMacd(
  candles: MarketCandle[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9,
) {
  if (!hasValidPeriods(fastPeriod, slowPeriod, signalPeriod) || fastPeriod >= slowPeriod) return []
  const fastEma = calculateEmaValues(candles.map((candle) => candle.close), fastPeriod)
  const slowEma = calculateEmaValues(candles.map((candle) => candle.close), slowPeriod)
  const macdValues = candles.map((_, index) => (
    fastEma[index] === null || slowEma[index] === null
      ? null
      : fastEma[index] - slowEma[index]
  ))
  const availableMacdValues = macdValues.flatMap((value) => value === null ? [] : [value])
  const signalValues = calculateEmaValues(availableMacdValues, signalPeriod)
  let signalIndex = 0

  return candles.flatMap((candle, index): MacdPoint[] => {
    const macd = macdValues[index]

    if (macd === null) {
      return []
    }

    const signal = signalValues[signalIndex]
    signalIndex += 1

    return [{
      histogram: signal === null ? null : macd - signal,
      macd,
      signal,
      time: candle.time,
    }]
  })
}

export function calculateKdj(candles: MarketCandle[], period = 9, smoothK = 3, smoothD = 3) {
  if (!hasValidPeriods(period, smoothK, smoothD)) return []
  let k = 50
  let d = 50
  return candles.flatMap((candle, index): MultiValueIndicatorPoint[] => {
    if (index < period - 1) return []
    const window = candles.slice(index - period + 1, index + 1)
    const low = Math.min(...window.map((item) => item.low))
    const high = Math.max(...window.map((item) => item.high))
    const rsv = high === low ? 50 : 100 * (candle.close - low) / (high - low)
    k = ((smoothK - 1) * k + rsv) / smoothK
    d = ((smoothD - 1) * d + k) / smoothD
    return [{ time: candle.time, values: { d, j: 3 * k - 2 * d, k } }]
  })
}

export function calculateStochRsi(candles: MarketCandle[], rsiPeriod = 14, stochasticPeriod = 14, smoothK = 3, smoothD = 3) {
  if (!hasValidPeriods(rsiPeriod, stochasticPeriod, smoothK, smoothD)) return []
  const rsi = calculateRsi(candles, rsiPeriod)
  const raw = rsi.map<number | null>((point, index) => {
    if (index < stochasticPeriod - 1) return null
    const window = rsi.slice(index - stochasticPeriod + 1, index + 1).map((item) => item.value)
    const low = Math.min(...window)
    const high = Math.max(...window)
    return high === low ? 50 : 100 * (point.value - low) / (high - low)
  })
  const k = simpleAverageValues(raw, smoothK)
  const d = simpleAverageValues(k, smoothD)
  return rsi.flatMap((point, index): MultiValueIndicatorPoint[] => k[index] === null || d[index] === null
    ? []
    : [{ time: point.time, values: { d: d[index], k: k[index] } as Record<string, number> }])
}

export function calculateWilliamsR(candles: MarketCandle[], period = 14) {
  if (!isValidPeriod(period)) return []
  return candles.flatMap((candle, index): IndicatorPoint[] => {
    if (index < period - 1) return []
    const window = candles.slice(index - period + 1, index + 1)
    const high = Math.max(...window.map((item) => item.high))
    const low = Math.min(...window.map((item) => item.low))
    return [{ time: candle.time, value: high === low ? -50 : -100 * (high - candle.close) / (high - low) }]
  })
}

export function calculateCci(candles: MarketCandle[], period = 20) {
  if (!isValidPeriod(period)) return []
  const typical = candles.map((candle) => (candle.high + candle.low + candle.close) / 3)
  return candles.flatMap((candle, index): IndicatorPoint[] => {
    if (index < period - 1) return []
    const window = typical.slice(index - period + 1, index + 1)
    const average = window.reduce((sum, value) => sum + value, 0) / period
    const meanDeviation = window.reduce((sum, value) => sum + Math.abs(value - average), 0) / period
    return [{ time: candle.time, value: meanDeviation === 0 ? 0 : (typical[index] - average) / (0.015 * meanDeviation) }]
  })
}

export function calculateMomentum(candles: MarketCandle[], period = 10, signalPeriod = 10) {
  if (!hasValidPeriods(period, signalPeriod)) return []
  const momentum = candles.map<number | null>((candle, index) => index < period ? null : candle.close - candles[index - period].close)
  const signal = simpleAverageValues(momentum, signalPeriod)
  return candles.flatMap((candle, index): MultiValueIndicatorPoint[] => momentum[index] === null
    ? []
    : [{ time: candle.time, values: { momentum: momentum[index], signal: signal[index] ?? momentum[index] } as Record<string, number> }])
}

export function calculateVwap(candles: MarketCandle[]) {
  let currentUtcDay = ''
  let cumulativeVolume = 0
  let cumulativeValue = 0
  let hasCompleteUtcDay = candles.length > 0 && isUtcDayStart(candles[0].time)

  return candles.flatMap((candle): IndicatorPoint[] => {
    const utcDay = new Date(candle.time * 1000).toISOString().slice(0, 10)
    if (utcDay !== currentUtcDay) {
      if (currentUtcDay) hasCompleteUtcDay = isUtcDayStart(candle.time)
      currentUtcDay = utcDay
      cumulativeVolume = 0
      cumulativeValue = 0
    }

    const typicalValue = (candle.high + candle.low + candle.close) / 3
    cumulativeVolume += candle.volume
    cumulativeValue += typicalValue * candle.volume
    return hasCompleteUtcDay ? [{
      time: candle.time,
      value: cumulativeVolume === 0 ? typicalValue : cumulativeValue / cumulativeVolume,
    }] : []
  })
}

export function calculateObv(candles: MarketCandle[]) {
  let obv = 0
  return candles.map((candle, index): IndicatorPoint => {
    if (index > 0) obv += candle.close > candles[index - 1].close ? candle.volume : candle.close < candles[index - 1].close ? -candle.volume : 0
    return { time: candle.time, value: obv }
  })
}

export function calculateMfi(candles: MarketCandle[], period = 14) {
  if (!isValidPeriod(period)) return []
  const typical = candles.map((candle) => (candle.high + candle.low + candle.close) / 3)
  return candles.flatMap((candle, index): IndicatorPoint[] => {
    if (index < period) return []
    let positive = 0
    let negative = 0
    for (let cursor = index - period + 1; cursor <= index; cursor += 1) {
      const flow = typical[cursor] * candles[cursor].volume
      if (typical[cursor] > typical[cursor - 1]) positive += flow
      else if (typical[cursor] < typical[cursor - 1]) negative += flow
    }
    const value = negative === 0 ? (positive === 0 ? 50 : 100) : 100 - 100 / (1 + positive / negative)
    return [{ time: candle.time, value }]
  })
}

export function calculateEmv(candles: MarketCandle[], period = 14, signalPeriod = 9) {
  if (!hasValidPeriods(period, signalPeriod)) return []
  const raw = candles.map<number | null>((candle, index) => {
    if (index === 0 || candle.volume === 0) return null
    const distance = (candle.high + candle.low) / 2 - (candles[index - 1].high + candles[index - 1].low) / 2
    const range = candle.high - candle.low
    return range === 0 ? 0 : distance * range * 10_000 / candle.volume
  })
  const emv = simpleAverageValues(raw, period)
  const signal = simpleAverageValues(emv, signalPeriod)
  return candles.flatMap((candle, index): MultiValueIndicatorPoint[] => emv[index] === null
    ? []
    : [{
        time: candle.time,
        values: {
          emv: emv[index],
          signal: signal[index] ?? emv[index],
        } as Record<string, number>,
      }])
}

function valuesToPoints(candles: MarketCandle[], values: Array<number | null>) {
  return candles.flatMap((candle, index): IndicatorPoint[] => values[index] === null ? [] : [{ time: candle.time, value: values[index] }])
}

function simpleAverageValues(values: Array<number | null>, period: number) {
  if (!isValidPeriod(period)) return values.map<number | null>(() => null)
  return values.map<number | null>((_, index) => {
    const window = values.slice(index - period + 1, index + 1)
    if (window.length < period || window.some((value) => value === null)) return null
    return window.reduce<number>((sum, value) => sum + (value ?? 0), 0) / period
  })
}

function wilderAverage(values: number[], period: number) {
  const result = values.map<number | null>(() => null)
  if (!isValidPeriod(period)) return result
  if (values.length < period) return result
  let average = values.slice(0, period).reduce((sum, value) => sum + value, 0) / period
  result[period - 1] = average
  for (let index = period; index < values.length; index += 1) {
    average = (average * (period - 1) + values[index]) / period
    result[index] = average
  }
  return result
}

function calculateEmaValues(values: number[], period: number) {
  const result = values.map<number | null>(() => null)

  if (!isValidPeriod(period)) {
    return result
  }

  if (values.length < period) {
    return result
  }

  const multiplier = 2 / (period + 1)
  let ema = values.slice(0, period).reduce((sum, value) => sum + value, 0) / period
  result[period - 1] = ema

  for (let index = period; index < values.length; index += 1) {
    ema = (values[index] - ema) * multiplier + ema
    result[index] = ema
  }

  return result
}

function hasValidPeriods(...periods: number[]) {
  return periods.every(isValidPeriod)
}

function isValidPeriod(period: number) {
  return Number.isInteger(period) && period >= 1 && period <= 200
}

function isUtcDayStart(timestamp: number) {
  const date = new Date(timestamp * 1000)
  return date.getUTCHours() === 0
    && date.getUTCMinutes() === 0
    && date.getUTCSeconds() === 0
}

function toRsi(averageGain: number, averageLoss: number) {
  if (averageLoss === 0) {
    return averageGain === 0 ? 50 : 100
  }

  return 100 - 100 / (1 + averageGain / averageLoss)
}
