import rewards from './rewards.json' with { type: 'json' }
import type { ClassId } from '../characters.ts'
import type { ItemKind } from '../items.ts'

const contracts = [
  { id: 'obsidian-jaw', kind: 'sword', role: 'warrior', trigger: 'basic', effect: 'predator-execute', bonusFactor: .45, cooldownMs: 1800, lifeRatioMax: .35 },
  { id: 'titan-sinew-bow', kind: 'bow', role: 'archer', trigger: 'basic', effect: 'long-shot', bonusFactor: .30, cooldownMs: 2000, minRangeFraction: .65 },
  { id: 'cataclysm-chronicle', kind: 'spellbook', role: 'mage', trigger: 'special', effect: 'elemental-resonance', bonusFactor: .30, cooldownMs: 2200, windowMs: 2800 },
  { id: 'ancestral-brood-scepter', kind: 'scepter', role: 'summoner', trigger: 'companion', effect: 'brood-awakening', bonusFactor: .50, cooldownMs: 3000, windowMs: 5000 },
] as const satisfies readonly { id: string; kind: ItemKind; role: ClassId; trigger: 'basic' | 'special' | 'companion'; effect: string; bonusFactor: number; cooldownMs: number; lifeRatioMax?: number; minRangeFraction?: number; windowMs?: number }[]

export const PREHISTORIC_LEGENDARIES = contracts.map(contract => {
  const item = rewards.legendaries.find(entry => entry.id === contract.id)
  if (!item || Object.entries(contract).some(([field, value]) => item[field as keyof typeof item] !== value)) {
    throw new Error('Contrato de arma prehistórica incoherente: ' + contract.id)
  }
  return { ...item, ...contract }
})
export type PrehistoricLegendary = typeof PREHISTORIC_LEGENDARIES[number]

export const PREHISTORIC_SET = {
  ...rewards.set, id: 'primeval-ward', pieces: ['helmet','armor','gloves','boots','belt'],
  description: '2 piezas: +12 vida máxima. 3: +3 puntos de mitigación. 5: −15 % de daño ambiental (no reduce golpes de enemigos o jefes). Bonificaciones acumulativas.',
} as const satisfies { id: string; pieces: readonly ItemKind[]; description: string }

export function primevalBonuses(kinds: readonly ItemKind[]) {
  const count = new Set(kinds.filter(kind => PREHISTORIC_SET.pieces.some(piece => piece === kind))).size
  return {
    count,
    life: count >= 2 ? rewards.set.bonuses[0]!.life! : 0,
    defense: count >= 3 ? rewards.set.bonuses[1]!.defense! : 0,
    environmentDamage: count >= 5 ? rewards.set.bonuses[2]!.environmentDamageMultiplier! : 1,
  }
}

export const prehistoricSetPiece = (kind: ItemKind) => rewards.set.pieces.find(piece => piece.kind === kind)
