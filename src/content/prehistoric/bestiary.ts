import { ENEMIES, type EnemyId } from '../combat.ts'
import manifest from '../../../art-reference/prehistoria-093/L04/manifest.json' with { type: 'json' }
import rules from '../../../art-reference/prehistoria-093/L04/design-overrides/boss-rules.json' with { type: 'json' }

export type PrehistoricBody = keyof typeof manifest.enemies
export type PrehistoricBossId = 'dimetrodon-alfa' | 'anquilosaurio-igneo' | 'rey-de-la-prehistoria'
export const isPrehistoricBody = (id?: string): id is PrehistoricBody => typeof id === 'string' && Object.hasOwn(manifest.enemies, id)
export const PREHISTORIC_BOSS_RADIUS = 43
export const PREHISTORIC_ELITE = 'triceratops-elite'
export const isPrehistoricBoss = (id?: string): id is PrehistoricBossId =>
  id === 'dimetrodon-alfa' || id === 'anquilosaurio-igneo' || id === 'rey-de-la-prehistoria'

const names: Record<PrehistoricBody, string> = {
  velociraptor: 'Velocirraptor cazador', dilofosaurio: 'Dilofosaurio escupidor',
  'pteranodon-hostigador': 'Pteranodón hostigador', 'triceratops-blindado': 'Tricerátops blindado',
  'dimetrodon-alfa': 'Dimetrodón alfa', 'anquilosaurio-igneo': 'Anquilosaurio ígneo',
  'rey-de-la-prehistoria': 'Rey de la Prehistoria', 'mini-gallimimus': 'Mini gallimimus',
}

const patrol: Partial<Record<EnemyId, PrehistoricBody>> = {
  shooter: 'dilofosaurio', healer: 'pteranodon-hostigador', caller: 'pteranodon-hostigador',
  tank: 'triceratops-blindado', charger: 'triceratops-blindado',
}

export function prehistoricProfile(archetype: EnemyId, boss?: string) {
  const elite = boss === PREHISTORIC_ELITE
  const visual = elite ? 'triceratops-blindado' : isPrehistoricBoss(boss) ? boss : patrol[archetype] ?? 'velociraptor'
  const source = ENEMIES[archetype]
  return { visual, definition: { ...source, name: elite ? 'Tricerátops élite' : names[visual],
      life: source.life * (elite ? 1.6 : 1), damage: source.damage * (elite ? 1.1 : 1) },
    ...(visual === 'dilofosaurio' ? { projectileSpeed: 395 } : {}),
    ...(visual === 'triceratops-blindado' ? { charge: { range: 205, interval: 3900 } } : {}),
    ...(visual === 'pteranodon-hostigador' ? { summon: { range: 175, limit: 2, interval: 4300 } } : {}),
  }
}

export const PREHISTORIC_BOSSES = Object.fromEntries(rules.bosses.map(boss => [boss.id, {
  name: names[boss.id as PrehistoricBossId], life: boss.baseLifeCandidate, soloRecovery: boss.soloRecovery,
}])) as Record<PrehistoricBossId, { name: string; life: number; soloRecovery: number }>
