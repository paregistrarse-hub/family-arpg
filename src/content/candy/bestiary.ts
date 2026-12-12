import { ENEMIES, type EnemyId } from '../combat.ts'
import type { BossAppearance } from '../maps/types.ts'

export const CANDY_BODIES = ['gominola','mago-donut','chaman-piruleta','unicornio-malvado','golem-chocolate','rey-pesadillas-dulces'] as const
export type CandyBody = typeof CANDY_BODIES[number]
export const isCandyBoss = (id?: BossAppearance): id is 'chocolate-golem-molten'|'chocolate-golem-caramel'|'nightmare-king' =>
  id === 'chocolate-golem-molten' || id === 'chocolate-golem-caramel' || id === 'nightmare-king'
export const candyBossRadius = (id: BossAppearance): number => id === 'nightmare-king' ? 60 : 43
const patrol = {
  basic:'gominola', shooter:'mago-donut', healer:'chaman-piruleta', caller:'chaman-piruleta',
  tank:'unicornio-malvado', charger:'unicornio-malvado',
} as Partial<Record<EnemyId,CandyBody>>
const labels: Record<CandyBody,string> = {
  gominola:'Gominola','mago-donut':'Mago donut','chaman-piruleta':'Chamán piruleta',
  'unicornio-malvado':'Unicornio malvado','golem-chocolate':'Gólem de chocolate','rey-pesadillas-dulces':'Rey de las pesadillas dulces',
}
export function candyBody(archetype: EnemyId, boss?: BossAppearance): CandyBody {
  return boss === 'nightmare-king' ? 'rey-pesadillas-dulces' : isCandyBoss(boss) ? 'golem-chocolate' : patrol[archetype] ?? 'gominola'
}
export function candyProfile(archetype: EnemyId, boss?: BossAppearance) {
  const visual = candyBody(archetype,boss)
  return { visual, definition:{ ...ENEMIES[archetype], name: boss==='chocolate-golem-molten'?'Gólem de chocolate negro':boss==='chocolate-golem-caramel'?'Gólem de chocolate blanco':labels[visual] },
    ...(visual === 'mago-donut' ? {projectileSpeed:395} : {}),
    ...(visual === 'unicornio-malvado' && !boss ? {charge:{range:205,interval:3900}} : {}),
    ...(visual === 'chaman-piruleta' && !boss ? {summon:{range:175,limit:2,interval:4300}} : {}),
  }
}
