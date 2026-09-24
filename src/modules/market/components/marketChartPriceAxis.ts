// Lightweight Charts paints all ticks into one canvas and hardcodes left alignment
// for the right price axis. Position each painted axis by its actual text edge.
export function alignMarketChartPriceAxes(container: HTMLElement) {
  const shell = container.parentElement
  if (!shell) return

  const chartRight = container.getBoundingClientRect().right
  const desiredTextRight = shell.getBoundingClientRect().right - 8

  for (const row of container.querySelectorAll('table tr')) {
    if (row.children.length < 3 || row === row.parentElement?.lastElementChild) continue
    const cell = row.lastElementChild
    const canvas = cell?.querySelector('canvas')
    if (!(cell instanceof HTMLElement) || !(canvas instanceof HTMLCanvasElement)) continue

    const inkRight = getTickTextRight(canvas)
    if (inkRight === null) continue

    const textRightWithoutTranslation = chartRight - cell.getBoundingClientRect().width + inkRight
    const shift = Math.max(-140, Math.min(0, desiredTextRight - textRightWithoutTranslation))
    cell.style.setProperty('--market-axis-shift', `${Math.round(shift)}px`)
  }
}

function getTickTextRight(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  if (!context || !canvas.width || !canvas.height) return null

  try {
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height)
    // The axis background is dark; its light tick text is on the base canvas.
    for (let x = width - 1; x >= 0; x--) {
      for (let y = 0; y < height; y += 2) {
        const index = (y * width + x) * 4
        if (data[index] > 100 && data[index + 1] > 100 && data[index + 2] > 100) {
          return (x + 1) * canvas.getBoundingClientRect().width / width
        }
      }
    }
  } catch {
    // The native axis remains readable if canvas readback is unavailable.
  }

  return null
}
