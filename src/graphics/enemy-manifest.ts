import { DESERT_BODIES, DESERT_BOSSES } from '../content/desert/bestiary.ts'
import type { WorldId } from '../content/maps/types.ts'
import { WATER_BODIES, WATER_BOSS_BODIES, type EnemyArtwork } from '../content/water/bestiary.ts'
import { FOREST_EFFECTS, FOREST_POSES, type ForestEffect, type ForestEnemy, type ForestPose } from '../content/forest-enemies.ts'
import { isRecord } from '../storage.ts'

export interface EnemyClip {
  frames: number[]
  duration: number
  pivot: [number, number]
}

interface Sheet {
  width: number
  height: number
}

export interface EnemySheet extends Sheet {
  scale: number
  clips: Partial<Record<ForestPose, EnemyClip>>
}

export type EffectSheet = Sheet & EnemyClip

const validNumber = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && value >= min && value <= max

function size(width: unknown, height: unknown): Sheet | undefined {
  if (validNumber(width, 1, 512) && validNumber(height, 1, 512) && Number.isInteger(width) && Number.isInteger(height)) {
    return { width, height }
  }
}

function clip(value: unknown, dims: Sheet, from: number, count: number): EnemyClip | undefined {
  if (!isRecord(value) || !validNumber(value.fps, 1, 60) || !Array.isArray(value.frames) || value.frames.length !== count ||
      !Array.from(value.frames).every(frame => Number.isInteger(frame) && validNumber(frame, from, from + count - 1)) ||
      new Set(value.frames).size !== count || !Array.isArray(value.pivot) || value.pivot.length !== 2) return
  const [x, y] = value.pivot
  if (!validNumber(x, 0, dims.width) || !validNumber(y, 0, dims.height)) return
  return { frames: [...value.frames], duration: count * 1000 / value.fps, pivot: [x, y] }
}

export function readEnemyManifest(value: unknown, world: WorldId = 'forest') {
  const enemies = new Map<EnemyArtwork, EnemySheet>()
  const effects = new Map<ForestEffect, EffectSheet>()
  if (!isRecord(value) || value.version !== 1 || value.world !== world || !isRecord(value.enemies) || !isRecord(value.effects)) {
    return { enemies, effects }
  }
  const ids = world === 'water' ? [...WATER_BODIES, ...WATER_BOSS_BODIES] : world === 'desert' ? [...DESERT_BODIES, ...DESERT_BOSSES] : Object.keys(FOREST_EFFECTS) as ForestEnemy[]
  for (const id of ids) {
    const entry = value.enemies[id]
    if (isRecord(entry) && isRecord(entry.clips) && entry.facing === 'east' && validNumber(entry.scale, 0.1, 2)) {
      const dims = size(entry.frameWidth, entry.frameHeight)
      if (dims) {
        const clips: EnemySheet['clips'] = {}
        for (const [index, pose] of FOREST_POSES.entries()) clips[pose] = clip(entry.clips[pose], dims, index * 6, 6)
        enemies.set(id, { ...dims, scale: entry.scale, clips })
      }
    }
    for (const effect of FOREST_EFFECTS[id as ForestEnemy] ?? []) {
      const raw = value.effects[effect]
      if (!isRecord(raw) || raw.enemy !== id) continue
      const dims = size(raw.width, raw.height)
      const parsed = dims && clip(raw, dims, 0, 12)
      if (dims && parsed) effects.set(effect, { ...dims, ...parsed })
    }
  }
  return { enemies, effects }
}
