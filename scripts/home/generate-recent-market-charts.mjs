import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../../', import.meta.url)
const source = JSON.parse(readFileSync(new URL('scripts/data/home-story/clo-magma-daily.json', root), 'utf8'))
const windows = [
  { symbol: 'CLOUSDT', start: '2026-05-20', end: '2026-09-02', high: .30376, low: .05636, highDate: '2026-06-23', lowDate: '2026-05-28' },
  { symbol: 'MAGMAUSDT', start: '2026-05-20', end: '2026-09-02', high: .83581, low: .15322, highDate: '2026-07-03', lowDate: '2026-08-17' },
]
const fmt = (n) => n.toFixed(2)
for (const window of windows) {
  const series = source.series.find((item) => item.symbol === window.symbol)
  assert(series, `Missing ${window.symbol}`)
  const all = series.candles
  all.forEach((c, i) => {
    for (const key of ['open', 'high', 'low', 'close', 'volume']) assert(Number.isFinite(c[key]))
    assert(c.complete && c.volume >= 0 && c.low > 0)
    assert(c.low <= Math.min(c.open, c.close) && c.high >= Math.max(c.open, c.close))
    if (i) assert.equal(Date.parse(c.time) - Date.parse(all[i - 1].time), 86400000, 'Missing or duplicate daily candle')
  })
  assert.equal(all.find((c) => c.time.startsWith(window.highDate)).high, window.high)
  assert.equal(all.find((c) => c.time.startsWith(window.lowDate)).low, window.low)
  const visible = all.filter((c) => c.time.slice(0, 10) >= window.start && c.time.slice(0, 10) <= window.end)
  assert.equal(visible.length, (Date.parse(window.end) - Date.parse(window.start)) / 86400000 + 1)
  assert.equal(Math.min(...visible.map((c) => c.low)), window.low)
  assert.equal(Math.max(...visible.map((c) => c.high)), window.high)
  for (const compact of [false, true]) {
  const left = 16, right = 786, top = compact ? 48 : 32, bottom = compact ? 650 : 400
  const height = compact ? 840 : 550
  const volumeBottom = compact ? 778 : 498
  const axisFont = compact ? 26 : 16
  const step = (right - left) / visible.length
  const x = (i) => left + (i + .5) * step
  const lower = Math.min(...visible.map((c) => c.low))
  const upper = Math.max(...visible.map((c) => c.high))
  const span = upper - lower
  const min = Math.max(0, lower - span * .09), max = upper + span * .09
  const y = (price) => bottom - (price - min) / (max - min) * (bottom - top)
  const ticks = Array.from({ length: 5 }, (_, i) => {
    const value = min + (max - min) * i / 4
    return `<path d="M${left},${fmt(y(value))}H${right}" stroke="#263746"/><text x="800" y="${fmt(y(value) + axisFont / 3)}" fill="#859bad" font-size="${axisFont}">${value.toFixed(4)}</text>`
  }).join('')
  const candles = visible.map((c, i) => {
    const color = c.close >= c.open ? '#43cba5' : '#f56880'
    return `<path d="M${fmt(x(i))},${fmt(y(c.high))}V${fmt(y(c.low))}" stroke="${color}" stroke-width="1.4"/><rect x="${fmt(x(i) - step * .31)}" y="${fmt(Math.min(y(c.open), y(c.close)))}" width="${fmt(step * .62)}" height="${fmt(Math.max(1.5, Math.abs(y(c.open) - y(c.close))))}" fill="${color}"/>`
  }).join('')
  const maxVolume = Math.max(...visible.map((c) => c.volume))
  const volumes = visible.map((c, i) => `<rect x="${fmt(x(i) - step * .31)}" y="${fmt(volumeBottom - c.volume / maxVolume * (compact ? 82 : 64))}" width="${fmt(step * .62)}" height="${fmt(c.volume / maxVolume * (compact ? 82 : 64))}" fill="${c.close >= c.open ? '#43cba5' : '#f56880'}" opacity=".55"/>`).join('')
  const tickCount = compact ? 3 : 4
  const dateIndices = Array.from({ length: tickCount }, (_, tick) => Math.round(tick * (visible.length - 1) / (tickCount - 1)))
  const dates = dateIndices.map((i) => `<text x="${fmt(x(i))}" y="${height - 17}" text-anchor="${i === 0 ? 'start' : i === visible.length - 1 ? 'end' : 'middle'}" fill="#859bad" font-size="${axisFont}">${visible[i].time.slice(0, 10)}</text>`).join('')
  const annotations = [
    { date: window.highDate, value: window.high, above: true },
    { date: window.lowDate, value: window.low, above: false },
  ].map(({ date, value, above }) => {
    const i = visible.findIndex((c) => c.time.startsWith(date))
    return `<path d="M${fmt(x(i))},${fmt(y(value) + (above ? -3 : 3))}v${above ? -12 : 12}" stroke="#abc0cf"/><text x="${fmt(x(i))}" y="${fmt(y(value) + (above ? -21 : compact ? 40 : 32))}" fill="#d5e3ed" text-anchor="${i < 15 ? 'start' : 'middle'}" font-size="${compact ? 28 : 17}">${value.toFixed(5)}</text>`
  }).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${height}" viewBox="0 0 900 ${height}" font-family="Arial, sans-serif">
<title>${window.symbol} · 1D · ${window.start} – ${window.end}</title>
${ticks}
${candles}${annotations}
<path d="M${left},${bottom + 20}H${right}" stroke="#263746"/>${volumes}${dates}
</svg>\n`
  writeFileSync(new URL(`public/images/home/${window.symbol.toLowerCase()}-daily${compact ? '-mobile' : ''}.svg`, root), svg)
  }
  console.log(`${window.symbol}: ${visible.length} confirmed daily candles, ${window.start} – ${window.end}; screenshot landmarks matched`)
}
