import type { IChartApi } from 'lightweight-charts'
import { mobileMarketChartQuery } from './useMobileMarketChart'

// Update input behavior without rebuilding series or losing the visible range.
export function bindMarketChartGestures(chart: Pick<IChartApi, 'applyOptions'>, container: HTMLElement) {
  const media = window.matchMedia?.(`${mobileMarketChartQuery}, (pointer: coarse)`)
  if (!media) return () => {}

  let isPriceAxisTouchActive = false
  const update = () => {
    const isTouchLayout = media.matches
    chart.applyOptions({
      handleScroll: { horzTouchDrag: true, vertTouchDrag: !isTouchLayout || isPriceAxisTouchActive },
      handleScale: {
        axisPressedMouseMove: { price: true, time: !isTouchLayout },
        pinch: true,
      },
      layout: { panes: { enableResize: !isTouchLayout } },
      rightPriceScale: { borderVisible: false },
    })
  }

  // Lightweight Charts uses vertTouchDrag for the price axis as well as the plot.
  // Enable it only for a gesture that starts on a price axis so the plot can still scroll the page.
  const onTouchStart = (event: TouchEvent) => {
    if (!media.matches || event.touches.length !== 1 || !isPriceAxisTarget(event.target, container)) return
    isPriceAxisTouchActive = true
    chart.applyOptions({ handleScroll: { vertTouchDrag: true } })
  }
  const onTouchEnd = (event: TouchEvent) => {
    if (!isPriceAxisTouchActive || event.touches.length > 0) return
    isPriceAxisTouchActive = false
    chart.applyOptions({ handleScroll: { vertTouchDrag: !media.matches } })
  }

  update()
  media.addEventListener('change', update)
  container.addEventListener('touchstart', onTouchStart, true)
  window.addEventListener('touchend', onTouchEnd, true)
  window.addEventListener('touchcancel', onTouchEnd, true)
  return () => {
    media.removeEventListener('change', update)
    container.removeEventListener('touchstart', onTouchStart, true)
    window.removeEventListener('touchend', onTouchEnd, true)
    window.removeEventListener('touchcancel', onTouchEnd, true)
  }
}

function isPriceAxisTarget(target: EventTarget | null, container: HTMLElement) {
  if (!(target instanceof Element) || !container.contains(target)) return false
  const cell = target.closest('td')
  const row = cell?.parentElement
  return Boolean(cell && row?.matches('tr') && row.children.length >= 3 && row.lastElementChild === cell
    && row.parentElement?.lastElementChild !== row)
}
