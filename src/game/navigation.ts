import { ARENA_COLLISION, ENEMY_RADIUS, canOccupy, clearPath, type CollisionMap, type Point } from './arena.ts'

const neighborOffsets = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const
type Grid = { revision: number | undefined; cells: Uint8Array; checked: Uint8Array; connected: Uint8Array }
const grids = new WeakMap<CollisionMap, Map<number, Grid>>()

export class Navigation {
  private readonly map: CollisionMap
  private readonly radius: number
  private columns: number
  private rows: number
  private next: Int32Array
  private queue: Int32Array
  private open: Uint8Array
  private links: Grid
  private revision?: number
  private lastTargets = ''
  private targets: number[] = []
  private pending = false
  private head = 0
  private length = 0

  constructor(map = ARENA_COLLISION, radius = ENEMY_RADIUS) {
    this.map = map
    this.radius = radius
    this.columns = Math.ceil(map.width / map.cellSize)
    this.rows = Math.ceil(map.height / map.cellSize)
    this.next = new Int32Array(this.columns * this.rows).fill(-1)
    this.queue = new Int32Array(this.next.length)
    this.links = this.openCells()
    this.open = this.links.cells
    this.revision = map.revision
  }

  private openCells(): Grid {
    const entries = grids.get(this.map) ?? new Map<number, Grid>()
    const cached = entries.get(this.radius)
    if (cached && cached.revision === this.map.revision) return cached
    const cells = Uint8Array.from({ length: this.next.length }, (_, cell) =>
      Number(canOccupy(this.centerOf(cell), this.radius + 1, this.map)))
    const grid={cells,revision:this.map.revision,checked:new Uint8Array(cells.length),connected:new Uint8Array(cells.length)}
    entries.set(this.radius, grid)
    grids.set(this.map, entries)
    return grid
  }

  private cellOf(point: Point): number {
    const x = Math.max(0, Math.min(this.columns - 1, Math.floor(point.x / this.map.cellSize)))
    const y = Math.max(0, Math.min(this.rows - 1, Math.floor(point.y / this.map.cellSize)))
    return y * this.columns + x
  }

  private centerOf(cell: number): Point {
    const size = this.map.cellSize
    return { x: (cell % this.columns + 0.5) * size, y: (Math.floor(cell / this.columns) + 0.5) * size }
  }

  private reachableCell(point: Point): number {
    const cell = this.cellOf(point)
    if (this.open[cell]) return cell
    const x = cell % this.columns
    const y = Math.floor(cell / this.columns)
    let nearest = -1
    let best = Infinity
    for (let row = Math.max(0, y - 1); row <= Math.min(this.rows - 1, y + 1); row++) {
      for (let col = Math.max(0, x - 1); col <= Math.min(this.columns - 1, x + 1); col++) {
        const next = row * this.columns + col
        if (!this.open[next]) continue
        const center = this.centerOf(next)
        const distance = Math.hypot(center.x - point.x, center.y - point.y)
        if (distance < best && clearPath(point, center, 0, this.map)) {
          nearest = next
          best = distance
        }
      }
    }
    return nearest
  }

  update(targets: readonly Point[]): void {
    if (this.revision !== this.map.revision) {
      this.revision = this.map.revision
      this.links = this.openCells()
      this.open = this.links.cells
      this.lastTargets = 'rebuild'
    }
    const cells = [...new Set(targets.map(point => this.reachableCell(point)).filter(cell => cell >= 0))]
    const signature = cells.join(',')
    if (signature === this.lastTargets) return
    this.lastTargets = signature
    this.targets = cells
    this.pending = true
  }

  // Open endpoints are not sufficient: a narrow obstacle can cross the edge.
  // Cache each symmetric edge lazily for this map, radius and collision revision.
  private linked(from:number,to:number,direction:number):boolean {
    const {checked,connected}=this.links
    const bit=1<<direction, reverse=1<<((direction+2)%4)
    if(!(checked[from]!&bit)){
      checked[from]=checked[from]!|bit;checked[to]=checked[to]!|reverse
      if(clearPath(this.centerOf(from),this.centerOf(to),this.radius+1,this.map)){
        connected[from]=connected[from]!|bit;connected[to]=connected[to]!|reverse
      }
    }
    return !!(connected[from]!&bit)
  }

  private extendTo(cell: number): void {
    if (this.pending) {
      this.pending = false
      this.next.fill(-1)
      this.head = 0
      this.length = 0
      for (const target of this.targets) {
        this.next[target] = target
        this.queue[this.length++] = target
      }
    }
    // Preserve the BFS frontier across requests for different actors in the same frame.
    while (this.head < this.length && this.next[cell] === -1) {
      const current = this.queue[this.head++]!
      const x = current % this.columns
      const y = Math.floor(current / this.columns)
      for (const [direction,[dx, dy]] of neighborOffsets.entries()) {
        const col = x + dx
        const row = y + dy
        if (col < 0 || col >= this.columns || row < 0 || row >= this.rows) continue
        const adjacent = row * this.columns + col
        if (!this.open[adjacent] || this.next[adjacent] !== -1 || !this.linked(current,adjacent,direction)) continue
        this.next[adjacent] = current
        this.queue[this.length++] = adjacent
      }
    }
  }

  waypoint(position: Point): Point | undefined {
    const cell = this.reachableCell(position)
    if (cell < 0) return
    if (cell !== this.cellOf(position)) return this.centerOf(cell)
    this.extendTo(cell)
    const next = this.next[cell]!
    if (next < 0 || next === cell) return
    const currentCenter = this.centerOf(cell)
    const nextCenter = this.centerOf(next)
    // Align along the center of the corridor before turning around an obstacle.
    if (nextCenter.x === currentCenter.x && Math.abs(position.x - currentCenter.x) > 2 ||
        nextCenter.y === currentCenter.y && Math.abs(position.y - currentCenter.y) > 2) {
      return currentCenter
    }
    return nextCenter
  }
}
