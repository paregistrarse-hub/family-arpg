import { CELL, ENEMY_RADIUS, HEIGHT, WIDTH, canOccupy, clearPath, type Point } from './arena.ts'

const columns = WIDTH / CELL
const rows = HEIGHT / CELL
const size = columns * rows
const neighborOffsets = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const

function cellOf(point: Point): number {
  const x = Math.max(0, Math.min(columns - 1, Math.floor(point.x / CELL)))
  const y = Math.max(0, Math.min(rows - 1, Math.floor(point.y / CELL)))
  return y * columns + x
}

function centerOf(cell: number): Point {
  return { x: (cell % columns + 0.5) * CELL, y: (Math.floor(cell / columns) + 0.5) * CELL }
}

const open = Array.from({ length: size }, (_, cell) => canOccupy(centerOf(cell), ENEMY_RADIUS + 1))

function reachableCell(point: Point): number {
  const cell = cellOf(point)
  if (open[cell]) return cell
  const x = cell % columns
  const y = Math.floor(cell / columns)
  let nearest = -1
  let best = Infinity
  for (let row = Math.max(0, y - 1); row <= Math.min(rows - 1, y + 1); row++) {
    for (let col = Math.max(0, x - 1); col <= Math.min(columns - 1, x + 1); col++) {
      const next = row * columns + col
      const center = centerOf(next)
      const distance = Math.hypot(center.x - point.x, center.y - point.y)
      if (open[next] && distance < best && clearPath(point, center)) {
        nearest = next
        best = distance
      }
    }
  }
  return nearest
}

export class Navigation {
  private next = new Int16Array(size).fill(-1)
  private lastTargets = ''

  update(targets: readonly Point[]): void {
    const cells = [...new Set(targets.map(reachableCell).filter(cell => cell >= 0))]
    const signature = cells.join(',')
    if (signature === this.lastTargets) return
    this.lastTargets = signature
    this.next.fill(-1)

    const queue = [...cells]
    for (const cell of cells) this.next[cell] = cell
    for (let head = 0; head < queue.length; head++) {
      const current = queue[head]!
      const x = current % columns
      const y = Math.floor(current / columns)
      for (const [dx, dy] of neighborOffsets) {
        const col = x + dx
        const row = y + dy
        if (col < 0 || col >= columns || row < 0 || row >= rows) continue
        const adjacent = row * columns + col
        if (!open[adjacent] || this.next[adjacent] !== -1) continue
        this.next[adjacent] = current
        queue.push(adjacent)
      }
    }
  }

  waypoint(position: Point): Point | undefined {
    const cell = reachableCell(position)
    if (cell < 0) return
    if (cell !== cellOf(position)) return centerOf(cell)
    const next = this.next[cell]!
    if (next < 0 || next === cell) return
    const currentCenter = centerOf(cell)
    const nextCenter = centerOf(next)
    // Align along the center of the corridor before turning around an obstacle.
    if (nextCenter.x === currentCenter.x && Math.abs(position.x - currentCenter.x) > 2 ||
        nextCenter.y === currentCenter.y && Math.abs(position.y - currentCenter.y) > 2) {
      return currentCenter
    }
    return nextCenter
  }
}
