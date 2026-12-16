export type SwipeDir = 'left' | 'right' | 'up' | 'down'
type Point = { x: number; y: number; time: number }

// Only recent movement contributes to a flick. Holding a short drag cancels its velocity.
export class SwipeMotion {
  private samples: Point[]
  private origin: Point
  constructor(origin: Point) { this.origin = origin; this.samples = [origin] }
  read(x: number, y: number, time: number, threshold: number, flicks = true) {
    this.samples = this.samples.filter(point => time - point.time <= 100)
    this.samples.push({ x, y, time })
    const first = this.samples[0]
    const dx = x - this.origin.x, dy = y - this.origin.y
    const horizontal = Math.abs(dx) > Math.abs(dy)
    const distance = Math.abs(horizontal ? dx : dy)
    const direction: SwipeDir = horizontal ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down')
    const velocity = (horizontal ? x - first.x : y - first.y) * Math.sign(horizontal ? dx : dy) / Math.max(1, time - first.time)
    return { dx, dy, direction, distance, committed: distance >= threshold || (flicks && distance >= 16 && velocity >= .44) }
  }
}
