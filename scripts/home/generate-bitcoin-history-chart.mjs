import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const rows = JSON.parse(readFileSync(new URL('../data/home-story/btc-daily.json', import.meta.url), 'utf8'))
const prices = new Map(rows.map(({ date, price }) => [date, price]))
assert.equal(prices.size, rows.length)
assert.ok(rows.every(({ price }) => Number.isFinite(price) && price > 0))
const day = 86_400_000
const left = 76, right = 794, top = 96, bottom = 444
const x = (days) => left + (days + 30) / 760 * (right - left)
const y = (price) => bottom - price / 110 * (bottom - top)
const cut = (Date.parse('2019-04-05') - Date.parse('2017-12-16')) / day
function points(anchor) {
  const peak = prices.get(anchor)
  assert.ok(peak > 0)
  return Array.from({ length: 761 }, (_, index) => {
    const days = index - 30
    const date = new Date(Date.parse(anchor) + days * day).toISOString().slice(0, 10)
    const price = prices.get(date)
    assert.ok(price > 0, `Missing price: ${date}`)
    return { days, value: price / peak * 100 }
  })
}
const path = (points) => points.map(({ days, value }, index) => `${index ? 'L' : 'M'}${x(days).toFixed(2)},${y(value).toFixed(2)}`).join(' ')
const old = points('2013-12-04'), current = points('2017-12-16')
const grid = [0, 20, 40, 60, 80, 100].map((value) => `<path d="M${left} ${y(value)}H${right}" stroke="#283d4b"/><text x="${left - 15}" y="${y(value) + 7}" text-anchor="end">${value}</text>`).join('')
const ticks = [0, 200, 400, 600].map((value) => `<text x="${x(value)}" y="480" text-anchor="middle">${value === 0 ? '0' : `+${value}`}</text>`).join('')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="860" height="520" viewBox="0 0 860 520">
<desc>Bitcoin daily PriceUSD, Coin Metrics, CC BY-NC 4.0. Independent redraw, not the original forecast chart. Each peak equals 100, aligned by unscaled calendar days; dashed segment is observed data after April 5, 2019. Peaks: December 4, 2013 and December 16, 2017.</desc>
<g font-family="Arial,sans-serif" font-size="21" fill="#90a8b9">${grid}${ticks}</g>
<g font-family="Arial,sans-serif" font-size="24"><path d="M76 43h38" stroke="#e7b75b" stroke-width="3"/><text x="126" y="51" fill="#e7b75b">2013–2015</text><path d="M420 43h38" stroke="#70dccf" stroke-width="3"/><text x="470" y="51" fill="#70dccf">2017–2019</text></g>
<path d="M${x(cut)} ${top}V${bottom}" stroke="#728798" stroke-dasharray="3 5"/>
<text x="${x(cut) + 10}" y="85" fill="#92a6b8" font-family="Arial,sans-serif" font-size="18">2019-04-05</text>
<g fill="none" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="${path(old)}" stroke="#e7b75b"/><path d="${path(current.filter(({ days }) => days <= cut))}" stroke="#70dccf"/><path d="${path(current.filter(({ days }) => days >= cut))}" stroke="#70dccf" stroke-dasharray="7 7"/></g>
</svg>\n`
writeFileSync(new URL('../../public/images/home/btc-history-comparison.svg', import.meta.url), svg)
console.log('Bitcoin comparison rendered from 761 daily observations per cycle.')
