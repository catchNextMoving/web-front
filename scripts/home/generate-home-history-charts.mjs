import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

// Offline rendering from archived closes. The landing artwork uses the final
// observed close of each Monday–Sunday week, including partial boundary weeks.
// No invented candles or interpolated prices. See data/home-story/README.md.
const cases = [
  { year: 1929, count: 291, min: 150, max: 400, step: 50, color: '#93bde7', crash: '1929-10-28', peak: ['1929-09-03', 381.17], checkpoints: [['1929-10-29', 230.07], ['1929-12-31', 248.48]] },
  { year: 1987, count: 253, min: 1500, max: 3000, step: 500, color: '#79ded0', crash: '1987-10-19', peak: ['1987-08-25', 2722.42], checkpoints: [['1987-10-16', 2246.74], ['1987-10-19', 1738.74], ['1987-12-31', 1938.83]] },
]
const weeklySeries = []

for (const spec of cases) {
  const csv = readFileSync(new URL(`../data/home-story/djia-${spec.year}.csv`, import.meta.url), 'utf8').trim().split(/\r?\n/).slice(1)
  const rows = csv.map((line) => {
    const [date, close] = line.replaceAll('"', '').split(',')
    return { date, close: Number(close) }
  })
  assert.equal(rows.length, spec.count)
  assert.equal(new Set(rows.map((row) => row.date)).size, rows.length)
  rows.forEach((row, index) => {
    assert.ok(row.date.startsWith(`${spec.year}-`) && Number.isFinite(row.close))
    assert.ok(row.close > spec.min && row.close < spec.max)
    if (index) assert.ok(row.date > rows[index - 1].date)
  })
  for (const [date, close] of [spec.peak, ...spec.checkpoints]) assert.equal(rows.find((row) => row.date === date)?.close, close)
  if (spec.year === 1987) assert.equal(((1738.74 / 2246.74 - 1) * 100).toFixed(2), '-22.61')

  const weeks = new Map()
  for (const row of rows) {
    const monday = new Date(`${row.date}T00:00:00Z`)
    monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7)
    weeks.set(monday.toISOString().slice(0, 10), row)
  }
  const weekly = [...weeks.values()]
  assert.equal(weekly.length, 53)
  assert.deepEqual(weekly.at(-1), rows.at(-1))
  assert.ok(weekly.every((row) => rows.includes(row)))
  weeklySeries.push({ ...spec, rows: weekly })

  const left = 60, right = 530, top = 32, bottom = 206
  const start = Date.parse(`${spec.year}-01-01`), end = Date.parse(`${spec.year}-12-31`)
  const x = (date) => left + (Date.parse(date) - start) / (end - start) * (right - left)
  const y = (close) => bottom - (close - spec.min) / (spec.max - spec.min) * (bottom - top)
  const path = rows.map((row, i) => `${i ? 'L' : 'M'}${x(row.date).toFixed(2)},${y(row.close).toFixed(2)}`).join(' ')
  const grid = []
  for (let value = spec.min; value <= spec.max; value += spec.step) {
    grid.push(`<path d="M${left} ${y(value)}H${right}" stroke="#263b4b"/><text x="${left - 10}" y="${y(value) + 6}" text-anchor="end">${value.toLocaleString('en-US')}</text>`)
  }
  for (const [monthDay, label] of [['01-02', '01/02'], ['04-01', '04/01'], ['07-01', '07/01'], ['10-01', '10/01'], ['12-31', '12/31']]) {
    grid.push(`<text x="${x(`${spec.year}-${monthDay}`)}" y="235" text-anchor="middle">${label}</text>`)
  }
  const crashX = x(spec.crash), crashY = y(rows.find((row) => row.date === spec.crash).close)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="248" viewBox="0 0 560 248">
  <desc>DJIA daily closes, ${spec.year}. Calendar-date x axis, linear index-point y axis. Source: Samuel H. Williamson, MeasuringWorth. Redrawn from data; not the original Tudor analog model.</desc>
  <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${spec.color}" stop-opacity=".14"/><stop offset="1" stop-color="${spec.color}" stop-opacity="0"/></linearGradient></defs>
  <g fill="#93aabd" font-family="Arial, sans-serif" font-size="20">${grid.join('')}</g>
  <rect x="${crashX}" y="${top}" width="${right - crashX}" height="${bottom - top}" fill="#e5aa79" opacity=".045"/>
  <path d="${path} L${x(rows.at(-1).date)} ${bottom} L${x(rows[0].date)} ${bottom} Z" fill="url(#fill)"/>
  <path d="${path}" stroke="${spec.color}" stroke-width="2.4" fill="none" stroke-linejoin="round"/>
  <path d="M${crashX} ${top}V${bottom}" stroke="#d6a27c" stroke-dasharray="4 5" opacity=".8"/>
  <circle cx="${crashX}" cy="${crashY}" r="4" fill="#efbb93"/>
  <text x="${crashX}" y="19" text-anchor="middle" fill="#efbb93" font-family="Arial, sans-serif" font-size="17">${spec.crash.slice(5).replace('-', '/')}</text>
  </svg>\n`
  writeFileSync(new URL(`../../public/images/home/djia-${spec.year}.svg`, import.meta.url), svg)
  console.log(`${spec.year}: ${rows.length} verified closes rendered`)
}

function chartPlate(spec, x, y, angle, rear) {
  const left = 18, right = 610, top = 58, bottom = 205
  const start = Date.parse(`${spec.year}-01-01`), end = Date.parse(`${spec.year}-12-31`)
  const px = (date) => left + (Date.parse(date) - start) / (end - start) * (right - left)
  const py = (close) => bottom - (close - spec.min) / (spec.max - spec.min) * (bottom - top)
  const path = spec.rows.map((row, i) => `${i ? 'L' : 'M'}${px(row.date).toFixed(2)},${py(row.close).toFixed(2)}`).join(' ')
  const grid = [0, 1, 2, 3].map(i => `<path d="M18 ${top + i * (bottom - top) / 3}H610"/>`).join('')
  return `<g transform="translate(${x} ${y}) rotate(${angle} 310 115)" opacity="${rear ? '.5' : '.98'}" filter="url(#${rear ? 'rear' : 'front'})">
    <text x="18" y="40" fill="${spec.color}" font-family="Arial, sans-serif" font-size="42" font-weight="300" letter-spacing="-2">${spec.year}</text>
    <g stroke="#6a99b4" stroke-opacity=".09">${grid}</g>
    <g fill="${spec.color}" fill-opacity=".72" font-family="Arial, sans-serif" font-size="18" text-anchor="start" dominant-baseline="middle">
      <text x="${right + 12}" y="${top}">${spec.max.toLocaleString('en-US')}</text>
      ${rear ? '' : `<text x="${right + 12}" y="${bottom}">${spec.min.toLocaleString('en-US')}</text>`}
    </g>
    <path d="${path} L${px(spec.rows.at(-1).date)} ${bottom} L${px(spec.rows[0].date)} ${bottom} Z" fill="url(#area-${spec.year})"/>
    <path d="${path}" fill="none" stroke="${spec.color}" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`
}

const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="860" height="400" viewBox="0 0 860 400">
  <desc>1929 and 1987 DJIA weekly closing-price charts, composed diagonally with depth and soft focus. Each uses 53 observed week-ending closes, including partial boundary weeks.</desc>
  <defs>
    ${weeklySeries.map(spec => `<linearGradient id="area-${spec.year}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${spec.color}" stop-opacity=".13"/><stop offset="1" stop-color="${spec.color}" stop-opacity="0"/></linearGradient>`).join('')}
    <radialGradient id="halo"><stop stop-color="#2a727d" stop-opacity=".18"/><stop offset="1" stop-color="#0e1c28" stop-opacity="0"/></radialGradient>
    <filter id="rear" x="-15%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="1.15"/></filter>
    <filter id="front" x="-15%" y="-20%" width="140%" height="160%"><feDropShadow dx="-12" dy="22" stdDeviation="20" flood-color="#030910" flood-opacity=".8"/><feGaussianBlur stdDeviation=".28"/></filter>
  </defs>
  <ellipse cx="430" cy="220" rx="340" ry="170" fill="url(#halo)"/>
  ${chartPlate(weeklySeries[0], 10, 24, -5, true)}
  ${chartPlate(weeklySeries[1], 162, 165, 3, false)}
</svg>\n`
writeFileSync(new URL('../../public/images/home/djia-history-artwork.svg', import.meta.url), artwork.replace(/[ \t]+$/gm, ''))
console.log('Landing artwork: two weekly series, 53 observed closes per year')
