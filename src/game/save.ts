import {
  CELL, HEIGHT, WIDTH, ENEMY_LIFE, ENEMY_RADIUS, ENEMY_SPAWNS, MAX_LIFE, MAX_MANA, PARTY, PLAYER_RADIUS,
  canOccupy, type Point,
} from './arena.ts'
import { ENEMIES, ENEMY_ORDER, type EnemyId } from '../content/combat.ts'
import { cooperativeScale } from '../domain/combat.ts'
import { isRecord, readLocal } from '../storage.ts'

export const LEGACY_ROUND_KEY = 'family-arpg.round.v1'

interface EnemyState extends Point {
  archetype?: EnemyId
  life: number
}

interface PlayerState extends EnemyState {
  mana: number
  heading: number
}

export interface RoundRewards {
  run: string
  foes: number[]
  objective: boolean
}

export interface RoundState {
  version: 1 | 2
  players: PlayerState[]
  enemies: EnemyState[]
  rewards?: RoundRewards
}

export function freshRound(count: number = PARTY.length): RoundState {
  return {
    version: 1,
    players: PARTY.slice(0, count).map(({ spawn }) => ({ ...spawn, life: MAX_LIFE, mana: MAX_MANA, heading: -Math.PI / 2 })),
    enemies: ENEMY_SPAWNS.map(position => ({ ...position, life: ENEMY_LIFE })),
  }
}

const EXTRA_SPAWNS: readonly Point[] = [
  { x: 345, y: 75 }, { x: 615, y: 75 }, { x: 255, y: 435 }, { x: 705, y: 435 },
]

export function combatRound(count: number, archetype?: EnemyId, previous?: RoundState): RoundState {
  const base = freshRound(count)
  const quantity = Math.round(base.enemies.length * cooperativeScale(count).quantity)
  const cleared = previous?.enemies.every(enemy => enemy.life === 0)
  const spawns = archetype ? [{ x: 420, y: 165 }] : [...ENEMY_SPAWNS, ...EXTRA_SPAWNS].slice(0, quantity)
  return {
    version: 2,
    players: previous?.players ?? base.players,
    enemies: spawns.map((position, index) => {
      const prior = previous?.enemies[index]
      return { ...(prior ?? position), life: prior?.life ?? (cleared ? 0 : ENEMY_LIFE),
        archetype: archetype ?? ENEMY_ORDER[index % ENEMY_ORDER.length]! }
    }),
  }
}

export const STRESS_ENEMY_COUNTS = [12, 30, 60, 100] as const
export type StressEnemyCount = typeof STRESS_ENEMY_COUNTS[number]

export function stressRound(players: number, count: StressEnemyCount): RoundState {
  const round = combatRound(players)
  const positions: Point[] = []
  for (let y = CELL / 2; y < HEIGHT; y += CELL) {
    for (let x = CELL / 2; x < WIDTH; x += CELL) {
      if (canOccupy({ x, y }, ENEMY_RADIUS) &&
          PARTY.every(({ spawn }) => Math.hypot(x - spawn.x, y - spawn.y) >= 90)) positions.push({ x, y })
    }
  }
  round.enemies = Array.from({ length: count }, (_, index) => ({
    ...positions[Math.floor((index + 0.5) * positions.length / count)]!,
    life: ENEMY_LIFE, archetype: ENEMY_ORDER[index % ENEMY_ORDER.length]!,
  }))
  return round
}

function bounded(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function isActor(value: unknown, radius: number, maxLife: number): value is Record<string, unknown> & EnemyState {
  return isRecord(value) && typeof value.x === 'number' && typeof value.y === 'number' &&
    canOccupy({ x: value.x, y: value.y }, radius - 1) && bounded(value.life, 0, maxLife)
}

export function parseRound(value: unknown, count: number = PARTY.length): RoundState | undefined {
  if (!isRecord(value) || (value.version !== 1 && value.version !== 2)) return
  const modern = value.version === 2
  const { players, enemies } = value
  if (!Array.isArray(players) || players.length !== count ||
      !Array.isArray(enemies) || (modern
        ? enemies.length < 1 || enemies.length > ENEMY_SPAWNS.length + EXTRA_SPAWNS.length
        : enemies.length !== ENEMY_SPAWNS.length)) return
  if (!Array.from(players).every(player => isActor(player, PLAYER_RADIUS, MAX_LIFE) &&
      bounded(player.mana, 0, MAX_MANA) && bounded(player.heading, -Math.PI, Math.PI)) ||
      !Array.from(enemies).every(enemy => isActor(enemy, ENEMY_RADIUS, ENEMY_LIFE) &&
      (!modern || typeof enemy.archetype === 'string' && Object.hasOwn(ENEMIES, enemy.archetype)))) return
  let rewards: RoundRewards | undefined
  if (value.rewards !== undefined) {
    if (!modern || !isRecord(value.rewards)) return
    const { run, foes, objective } = value.rewards
    if (typeof run !== 'string' || !/^[a-z0-9-]{1,60}$/i.test(run) || !Array.isArray(foes) ||
        foes.length > enemies.length || typeof objective !== 'boolean' || new Set(foes).size !== foes.length ||
        !Array.from(foes).every(index => Number.isInteger(index) && index >= 0 && index < enemies.length) ||
        !enemies.every((enemy, index) => enemy.life > 0 || foes.includes(index)) ||
        (objective && foes.length !== enemies.length)) return
    rewards = { run, foes: [...foes], objective }
  }
  return {
    version: value.version,
    ...(rewards ? { rewards } : {}),
    players: players.map(({ x, y, life, mana, heading }) => ({ x, y, life, mana, heading })),
    enemies: enemies.map(({ x, y, life, archetype }) => modern ? { x, y, life, archetype } : { x, y, life }),
  }
}

export function loadLegacyRound(): RoundState | undefined {
  const round = parseRound(readLocal(LEGACY_ROUND_KEY))
  return round?.version === 1 ? round : undefined
}
