import type { MapGeometry, Point, Rectangle, TileRect } from '../content/maps/types.ts'
import type { CollisionMap } from '../game/arena.ts'

export function tileRectangle([x, y, width, height]: TileRect, size: number): Rectangle {
  return { x: (x + width / 2) * size, y: (y + height / 2) * size, width: width * size, height: height * size }
}

export function inTiles(x: number, y: number, [col, row, width, height]: TileRect): boolean {
  return x >= col && x < col + width && y >= row && y < row + height
}

export function walkableTile(geometry: MapGeometry, x: number, y: number): boolean {
  return geometry.walkable.some(rect => inTiles(x, y, rect)) && !geometry.obstacles.some(rect => inTiles(x, y, rect))
}

export function mapWalls(geometry: MapGeometry): Rectangle[] {
  const { columns, rows, tileSize } = geometry
  const rectangles: [number, number, number, number][] = []
  let previous = new Map<string, [number, number, number, number]>()
  for (let y = 0; y < rows; y++) {
    const current = new Map<string, [number, number, number, number]>()
    let x = 0
    while (x < columns) {
      if (walkableTile(geometry, x, y)) {
        x++
        continue
      }
      const start = x++
      while (x < columns && !walkableTile(geometry, x, y)) x++
      const key = `${start}:${x}`
      const continued = previous.get(key)
      if (continued) {
        continued[3]++
        current.set(key, continued)
      } else {
        const rect: [number, number, number, number] = [start, y, x - start, 1]
        rectangles.push(rect)
        current.set(key, rect)
      }
    }
    previous = current
  }
  return rectangles.map(rect => tileRectangle(rect, tileSize))
}

export function dungeonCollision(geometry: MapGeometry, walls: readonly Rectangle[]): CollisionMap {
  return { width: geometry.columns * geometry.tileSize, height: geometry.rows * geometry.tileSize,
    cellSize: geometry.tileSize / 2, obstacles: walls, revision: 0 }
}

export function sharedView(points: readonly Point[], width: number, height: number): { center: Point; zoom: number } {
  const x = points.map(point => point.x)
  const y = points.map(point => point.y)
  const left = Math.min(...x), right = Math.max(...x)
  const top = Math.min(...y), bottom = Math.max(...y)
  return { center: { x: (left + right) / 2, y: (top + bottom) / 2 },
    zoom: Math.min(1, width / (right - left + 180), height / (bottom - top + 130)) }
}
