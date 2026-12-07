import { FOREST, FOREST_BOSSES, FOREST_ENCOUNTERS, FOREST_PARTY_SPAWNS, FOREST_SPAWNS } from '../content/forest.ts'
import { ENEMY_LIFE, MAX_LIFE, MAX_MANA } from '../game/arena.ts'
import type { RoundState } from '../game/save.ts'
import { isRecord } from '../storage.ts'

export interface ForestPlayerStats {
  damage: number
  received: number
  downs: number
  revives: number
}

export interface ForestState {
  run: string
  encounter: number
  wave: number
  cleared: boolean
  elapsed: number
  players: ForestPlayerStats[]
}

export function startForest(count: number, run: string): ForestState {
  return {
    run, encounter: 0, wave: 0, cleared: false, elapsed: 0,
    players: Array.from({ length: count }, () => ({ damage: 0, received: 0, downs: 0, revives: 0 })),
  }
}

export function forestScale(encounter: number, count: number) {
  const { life, damage } = FOREST_ENCOUNTERS[encounter]!
  // Most waves add enemies in co-op, so avoid multiplying per-enemy health twice.
  return { life: life * [1, 1.48, 1.88][count - 1]!, damage: damage * [1, 1.10, 1.18][count - 1]!,
    bossLife: [1, 1.85, 2.64][count - 1]! }
}

export function forestRound(state: ForestState, players?: RoundState['players']): RoundState {
  const wave = FOREST_ENCOUNTERS[state.encounter]!.waves[state.wave]!
  const count = state.players.length
  const types = [...wave.enemies, ...wave.enemies.slice(0, count - 1)]
  const offset = (state.encounter + state.wave * 3) % FOREST_SPAWNS.length
  const enemies = types.map((archetype, index) => ({
    ...FOREST_SPAWNS[(offset + index) % FOREST_SPAWNS.length]!, life: ENEMY_LIFE, archetype,
  }))
  if (wave.boss) {
    const boss = FOREST_BOSSES[wave.boss]
    enemies.unshift({ ...boss.position, life: ENEMY_LIFE, archetype: boss.archetype })
  }
  return {
    version: 2,
    players: players ?? FOREST_PARTY_SPAWNS.slice(0, count).map(point => ({
      ...point, life: MAX_LIFE, mana: MAX_MANA, heading: -Math.PI / 2,
    })),
    enemies,
  }
}

export function forestXp(state: ForestState): number {
  const cleared = state.encounter + Number(state.cleared)
  return FOREST_ENCOUNTERS.slice(0, cleared).reduce((sum, stage) => sum + stage.xp, 0) +
    (cleared === FOREST_ENCOUNTERS.length ? FOREST.victoryXp : 0)
}

export function parseForest(value: unknown, round: RoundState): ForestState | undefined {
  if (!isRecord(value) || round.version !== 2 || round.rewards) return
  const { run, encounter, wave, cleared, elapsed, players } = value
  const validNumber = (n: unknown, max: number): n is number => typeof n === 'number' && n >= 0 && n <= max
  if (typeof run !== 'string' || !/^[a-z0-9-]{1,60}$/i.test(run) ||
      !validNumber(encounter, FOREST_ENCOUNTERS.length - 1) || !Number.isInteger(encounter) ||
      !validNumber(wave, FOREST_ENCOUNTERS[encounter]!.waves.length - 1) || !Number.isInteger(wave) ||
      typeof cleared !== 'boolean' || !validNumber(elapsed, Number.MAX_SAFE_INTEGER) ||
      !Array.isArray(players) || players.length !== round.players.length) return
  const stats: ForestPlayerStats[] = []
  for (const player of players) {
    if (!isRecord(player) || !validNumber(player.damage, Number.MAX_SAFE_INTEGER) ||
        !validNumber(player.received, Number.MAX_SAFE_INTEGER) ||
        !validNumber(player.downs, Number.MAX_SAFE_INTEGER) || !Number.isInteger(player.downs) ||
        !validNumber(player.revives, Number.MAX_SAFE_INTEGER) || !Number.isInteger(player.revives)) return
    const { damage, received, downs, revives } = player
    stats.push({ damage, received, downs, revives })
  }
  const state = { run, encounter, wave, cleared, elapsed, players: stats }
  const expected = forestRound(state).enemies
  const lastWave = wave === FOREST_ENCOUNTERS[encounter]!.waves.length - 1
  if (round.enemies.length !== expected.length ||
      round.enemies.some((enemy, index) => enemy.archetype !== expected[index]!.archetype) ||
      cleared !== (lastWave && round.enemies.every(enemy => enemy.life === 0))) return
  return state
}
