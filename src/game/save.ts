import {
  ENEMY_LIFE, ENEMY_RADIUS, ENEMY_SPAWNS, MAX_LIFE, MAX_MANA, PARTY, PLAYER_RADIUS,
  canOccupy, type Point,
} from './arena.ts'
import { isRecord, readLocal } from '../storage.ts'

export const LEGACY_ROUND_KEY = 'family-arpg.round.v1'

interface EnemyState extends Point {
  life: number
}

interface PlayerState extends EnemyState {
  mana: number
  heading: number
}

export interface RoundState {
  version: 1
  players: PlayerState[]
  enemies: EnemyState[]
}

export function freshRound(count: number = PARTY.length): RoundState {
  return {
    version: 1,
    players: PARTY.slice(0, count).map(({ spawn }) => ({ ...spawn, life: MAX_LIFE, mana: MAX_MANA, heading: -Math.PI / 2 })),
    enemies: ENEMY_SPAWNS.map(position => ({ ...position, life: ENEMY_LIFE })),
  }
}

function bounded(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function isActor(value: unknown, radius: number, maxLife: number): value is Record<string, unknown> & EnemyState {
  return isRecord(value) && typeof value.x === 'number' && typeof value.y === 'number' &&
    canOccupy({ x: value.x, y: value.y }, radius - 1) && bounded(value.life, 0, maxLife)
}

export function parseRound(value: unknown, count: number = PARTY.length): RoundState | undefined {
  if (!isRecord(value) || value.version !== 1) return
  const { players, enemies } = value
  if (!Array.isArray(players) || players.length !== count ||
      !Array.isArray(enemies) || enemies.length !== ENEMY_SPAWNS.length) return
  if (!players.every(player => isActor(player, PLAYER_RADIUS, MAX_LIFE) &&
      bounded(player.mana, 0, MAX_MANA) && bounded(player.heading, -Math.PI, Math.PI)) ||
      !enemies.every(enemy => isActor(enemy, ENEMY_RADIUS, ENEMY_LIFE))) return
  return {
    version: 1,
    players: players.map(({ x, y, life, mana, heading }) => ({ x, y, life, mana, heading })),
    enemies: enemies.map(({ x, y, life }) => ({ x, y, life })),
  }
}

export function loadLegacyRound(): RoundState | undefined {
  return parseRound(readLocal(LEGACY_ROUND_KEY))
}
