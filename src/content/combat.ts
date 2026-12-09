import type { ClassId } from './characters.ts'

export const SKILL_LEVELS = [1, 5, 20, 40] as const
export type AttackKind = 'basic' | 'special'

export interface Skill {
  id: string
  name: string
  level: typeof SKILL_LEVELS[number]
  kind: AttackKind
  shape: 'arc' | 'ring' | 'bolt' | 'rain' | 'burst' | 'summon' | 'leap' | 'chain' | 'buff'
  description?: string
  repeats?: { count: number; interval: number }
  projectiles?: { count: number; spread: number }
  pierce?: number
  slow?: { factor: number; duration: number }
  jumps?: { count: number; radius: number; falloff: number }
  summon?: { count: number; life: number; speed: number; duration: number; interval: number; range: number }
  buff?: { duration: number; damage: number; defense: number }
  halfAngle?: number
  projectileRadius?: number
  damage: number
  range: number
  cooldown: number
  cost: number
  radius?: number
  speed?: number
  delay?: number
  color: number
}

export interface CombatClass {
  life: number
  mana: number
  speed: number
  defense: number
  critical: number
  basic: Skill
  special: Skill
}

export const COMBAT_CLASSES: Record<ClassId, CombatClass> = {
  warrior: {
    life: 145, mana: 90, speed: 184, defense: 0.18, critical: 0.1,
    basic: { id: 'sword-arc', name: 'Espadazo en arco', description: 'Corte cercano que alcanza a varios enemigos frente al personaje.', level: 1, kind: 'basic', shape: 'arc',
      damage: 29, range: 74, cooldown: 360, cost: 0, color: 0xffe6a2 },
    special: { id: 'steel-whirlwind', name: 'Torbellino de acero', description: 'Giro que golpea a los enemigos cercanos en todas direcciones.', level: 1, kind: 'special', shape: 'ring',
      damage: 55, range: 108, cooldown: 660, cost: 32, color: 0xffc971 },
  },
  archer: {
    life: 103, mana: 100, speed: 230, defense: 0.05, critical: 0.16,
    basic: { id: 'quick-arrow', name: 'Flecha rápida', description: 'Flecha de largo alcance y cadencia alta. Se detiene en el primer enemigo.', level: 1, kind: 'basic', shape: 'bolt',
      damage: 22, range: 450, cooldown: 300, cost: 0, speed: 680, color: 0xb9f488 },
    special: { id: 'arrow-rain', name: 'Lluvia de flechas', description: 'Una descarga rápida cubre el área marcada a distancia.', level: 1, kind: 'special', shape: 'rain',
      damage: 52, range: 360, radius: 83, delay: 430, cooldown: 680, cost: 34, color: 0x6afeaf },
  },
  mage: {
    life: 85, mana: 125, speed: 197, defense: 0.02, critical: 0.12,
    basic: { id: 'magic-bolt', name: 'Proyectil mágico', description: 'Proyectil que causa una explosión pequeña al impactar.', level: 1, kind: 'basic', shape: 'bolt',
      damage: 28, range: 350, radius: 30, cooldown: 440, cost: 0, speed: 430, color: 0x8bc4ff },
    special: { id: 'elemental-blast', name: 'Explosión elemental', description: 'Explosión de área de alto daño con un retardo breve.', level: 1, kind: 'special', shape: 'burst',
      damage: 72, range: 300, radius: 114, delay: 260, cooldown: 810, cost: 42, color: 0xbda2ff },
  },
  summoner: {
    life: 108, mana: 112, speed: 195, defense: 0.08, critical: 0.09,
    basic: { id: 'spirit-spell', name: 'Conjuro espiritual', description: 'Proyectil espiritual de cadencia media y alcance intermedio.', level: 1, kind: 'basic', shape: 'bolt',
      damage: 21, range: 320, cooldown: 380, cost: 0, speed: 470, color: 0xf1a9ee },
    special: { id: 'summon-allies', name: 'Invocación de criaturas aliadas', description: 'Dos criaturas equilibradas persiguen y distraen a los enemigos durante un tiempo limitado.', level: 1, kind: 'special', shape: 'summon',
      damage: 15, range: 420, cooldown: 850, cost: 44, color: 0x64f3dc },
  },
}

export const COMBAT = {
  targetHalfAngle: Math.PI / 2.4,
  manaPerSecond: 14,
  manaPerEffectiveCast: 4,
  healthPerSecond: 3,
  recoveryDelay: 4500,
  hurtCooldown: 660,
  criticalMultiplier: 1.65,
  tigerThreshold: 0.3,
  tigerBonus: 0.15,
  monkeyHits: 5,
  monkeyMana: 0.10,
  pandaReduction: 0.10,
  dragonBonus: 0.15,
  reviveMs: 3000,
  reviveRange: 46,
  reviveLife: 0.35,
  separation: 590,
  allySpacing: 24,
  ally: { duration: 7200, speed: 137, count: 2, life: 45, range: 34, interval: 850, notice: 125 },
  enemySummon: { duration: 9500, limit: 3 },
} as const

export const COOP = [
  { life: 1, damage: 1, quantity: 1 },
  { life: 1.6, damage: 1.1, quantity: 1.25 },
  { life: 2.2, damage: 1.2, quantity: 1.5 },
] as const

export interface EnemyDefinition {
  name: string
  life: number
  damage: number
  speed: number
  range: number
  windup: number
  cooldown: number
  color: number
}

export const ENEMIES = {
  basic: { name: 'Básico', life: 45, damage: 11, speed: 70, range: 28, windup: 310, cooldown: 830, color: 0xff8a82 },
  shooter: { name: 'Tirador', life: 37, damage: 13, speed: 61, range: 220, windup: 730, cooldown: 1450, color: 0xf9cd7d },
  tank: { name: 'Tanque', life: 110, damage: 23, speed: 44, range: 65, windup: 920, cooldown: 1600, color: 0xeec4aa },
  swift: { name: 'Veloz', life: 31, damage: 8, speed: 128, range: 25, windup: 205, cooldown: 570, color: 0xffabce },
  charger: { name: 'Embestidor', life: 58, damage: 19, speed: 65, range: 155, windup: 780, cooldown: 1500, color: 0xff9a62 },
  healer: { name: 'Sanador', life: 42, damage: 7, speed: 77, range: 140, windup: 650, cooldown: 1550, color: 0x9fe5a9 },
  caller: { name: 'Invocador', life: 46, damage: 10, speed: 58, range: 175, windup: 880, cooldown: 2600, color: 0xd3a0ff },
  explosive: { name: 'Explosivo', life: 31, damage: 26, speed: 97, range: 64, windup: 900, cooldown: 1000, color: 0xff626f },
} satisfies Record<string, EnemyDefinition>

export type EnemyId = keyof typeof ENEMIES
export const ENEMY_ORDER = Object.keys(ENEMIES) as EnemyId[]
export const ENEMY_TUNING = { shooterWidth: 17, chargeSpeed: 395, chargeWidth: 25, heal: 20, supportReach: 32 } as const
