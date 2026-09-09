import type { IChartApi } from 'lightweight-charts'
import { mobileMarketChartQuery } from './useMobileMarketChart'

// Update input behavior without rebuilding series or losing the visible range.
export function bindMarketChartGestures(chart: Pick<IChartApi, 'applyOptions'>) {
  const media = window.matchMedia?.(`${mobileMarketChartQuery}, (pointer: coarse)`)
  if (!media) return () => {}

  const update = () => {
    chart.applyOptions({
      handleScroll: { horzTouchDrag: true, vertTouchDrag: !media.matches },
      handleScale: { axisPressedMouseMove: !media.matches, pinch: true },
      layout: { panes: { enableResize: !media.matches } },
    })
  }
  update()
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}
