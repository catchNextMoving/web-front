import type {
  IPrimitivePaneRenderer,
  IPrimitivePaneView,
  ISeriesPrimitive,
  SeriesAttachedParameter,
  Time,
  UTCTimestamp,
} from 'lightweight-charts'

type PrimitiveTarget = Parameters<IPrimitivePaneRenderer['draw']>[0]

export class JournalSessionBoundaryPrimitive implements ISeriesPrimitive<Time> {
  private chart: SeriesAttachedParameter<Time>['chart'] | null = null
  private requestUpdate: (() => void) | null = null
  private times: UTCTimestamp[] = []
  private readonly view: IPrimitivePaneView = {
    renderer: () => ({ draw: (target) => this.draw(target) }),
    zOrder: () => 'bottom',
  }

  attached({ chart, requestUpdate }: SeriesAttachedParameter<Time>) {
    this.chart = chart
    this.requestUpdate = requestUpdate
  }

  detached() {
    this.chart = null
    this.requestUpdate = null
  }

  paneViews() {
    return [this.view]
  }

  setTimes(times: number[]) {
    this.times = times.map((time) => time as UTCTimestamp)
    this.requestUpdate?.()
  }

  private draw(target: PrimitiveTarget) {
    if (!this.chart || !this.times.length) return
    target.useMediaCoordinateSpace(({ context, mediaSize }) => {
      context.save()
      context.lineWidth = 1
      context.strokeStyle = 'rgba(125, 211, 252, 0.38)'
      context.setLineDash([5, 5])
      for (const time of this.times) {
        const coordinate = this.chart?.timeScale().timeToCoordinate(time)
        if (coordinate === null || coordinate === undefined || coordinate < 0 || coordinate > mediaSize.width) continue
        const x = Math.round(coordinate) + 0.5
        context.beginPath()
        context.moveTo(x, 0)
        context.lineTo(x, mediaSize.height)
        context.stroke()
      }
      context.restore()
    })
  }
}
