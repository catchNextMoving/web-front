import type { IChartApi } from 'lightweight-charts'
import { mobileMarketChartQuery } from './useMobileMarketChart'

// Update input behavior without rebuilding series or losing the visible range.
export function bindMarketChartGestures(chart: Pick<IChartApi, 'applyOptions'>) {
  const media = window.matchMedia?.(`${mobileMarketChartQuery}, (pointer: coarse)`)
  if (!media) return () => {}

  const update = () => {
    const isTouchLayout = media.matches
    chart.applyOptions({
      handleScroll: { horzTouchDrag: true, vertTouchDrag: !isTouchLayout },
      handleScale: {
        axisPressedMouseMove: { price: true, time: !isTouchLayout },
        pinch: true,
      },
      layout: { panes: { enableResize: !isTouchLayout } },
    })
  }
  update()
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}
