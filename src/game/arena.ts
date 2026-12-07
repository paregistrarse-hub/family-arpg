import type { Point, Rectangle } from '../content/maps/types.ts'

export type { Point } from '../content/maps/types.ts'

export interface CollisionMap {
  width: number
  height: number
  cellSize: number
  obstacles: readonly Rectangle[]
  revision?: number
}

export const WIDTH = 960
export const HEIGHT = 480
export const CELL = 30
export const PLAYER_RADIUS = 15
export const ENEMY_RADIUS = 12
export const MAX_LIFE = 100
export const MAX_MANA = 100
export const ENEMY_LIFE = 44

export const PARTY = [
  { spawn: { x: 420, y: 240 }, color: 0x67edbc },
  { spawn: { x: 480, y: 240 }, color: 0x7db8ff },
  { spawn: { x: 540, y: 240 }, color: 0xf4ca77 },
] as const

export const OBSTACLES: readonly Rectangle[] = [
  { x: 195, y: 135, width: 150, height: 30 },
  { x: 765, y: 135, width: 150, height: 30 },
  { x: 165, y: 315, width: 30, height: 90 },
  { x: 795, y: 315, width: 30, height: 90 },
  { x: 345, y: 375, width: 90, height: 30 },
  { x: 615, y: 375, width: 90, height: 30 },
  { x: 480, y: 105, width: 60, height: 60 },
]

export const ENEMY_SPAWNS: readonly Point[] = [
  { x: 105, y: 75 }, { x: 855, y: 75 },
  { x: 75, y: 255 }, { x: 885, y: 255 },
  { x: 105, y: 405 }, { x: 855, y: 405 },
  { x: 435, y: 435 }, { x: 525, y: 435 },
]

export const ARENA_COLLISION: CollisionMap = { width: WIDTH, height: HEIGHT, cellSize: CELL, obstacles: OBSTACLES }

export function canOccupy(point: Point, radius: number, map = ARENA_COLLISION): boolean {
  return point.x >= radius && point.x <= map.width - radius &&
    point.y >= radius && point.y <= map.height - radius &&
    map.obstacles.every(obstacle => {
      const x = Math.max(0, Math.abs(point.x - obstacle.x) - obstacle.width / 2)
      const y = Math.max(0, Math.abs(point.y - obstacle.y) - obstacle.height / 2)
      return x * x + y * y >= radius * radius
    })
}

export function clearPath(from: Point, to: Point, radius = 0, map = ARENA_COLLISION): boolean {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const minX = Math.min(from.x, to.x), maxX = Math.max(from.x, to.x)
  const minY = Math.min(from.y, to.y), maxY = Math.max(from.y, to.y)

  return map.obstacles.every(obstacle => {
    const left = obstacle.x - obstacle.width / 2 - radius
    const right = obstacle.x + obstacle.width / 2 + radius
    const top = obstacle.y - obstacle.height / 2 - radius
    const bottom = obstacle.y + obstacle.height / 2 + radius
    if (maxX < left || minX > right || maxY < top || minY > bottom) return true

    const enterX = dx ? ((dx > 0 ? left : right) - from.x) / dx : -Infinity
    const leaveX = dx ? ((dx > 0 ? right : left) - from.x) / dx : Infinity
    const enterY = dy ? ((dy > 0 ? top : bottom) - from.y) / dy : -Infinity
    const leaveY = dy ? ((dy > 0 ? bottom : top) - from.y) / dy : Infinity
    const entry = Math.max(0, enterX, enterY)
    const exit = Math.min(1, leaveX, leaveY)
    // At a wall boundary the actor may move outward, but may not move into or along the wall.
    return exit <= 0 || entry > exit
  })
}

export function clipPath(from: Point, to: Point, padding = 0, map = ARENA_COLLISION): Point {
  const valid = (end: Point) => end.x >= padding && end.x <= map.width - padding &&
    end.y >= padding && end.y <= map.height - padding && clearPath(from, end, padding, map)
  if (valid(to)) return to
  const interpolate = (fraction: number): Point => ({
    x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction,
  })
  let low = 0
  let high = 1
  for (let step = 0; step < 12; step++) {
    const middle = (low + high) / 2
    if (valid(interpolate(middle))) low = middle
    else high = middle
  }
  return interpolate(low)
}
