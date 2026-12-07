import Phaser from 'phaser'
import { clearPath } from './arena.ts'
import type { Enemy } from './enemy.ts'
import type { Player } from './player.ts'

export const SPECIAL_COST = 30
const ATTACKS = {
  basic: { range: 68, damage: 22, cooldown: 330, arc: Math.PI / 2.4 },
  special: { range: 112, damage: 44, cooldown: 620, arc: Math.PI },
} as const

export function attack(
  scene: Phaser.Scene, player: Player, enemies: readonly Enemy[], kind: keyof typeof ATTACKS, time: number,
): boolean {
  const special = kind === 'special'
  if (!player.alive || time < player.nextAttack || (special && player.mana < SPECIAL_COST)) return false
  const { range, damage, cooldown, arc } = ATTACKS[kind]
  player.nextAttack = time + cooldown
  player.signal({ kind, heading: player.heading, cooldown })
  if (special) player.mana -= SPECIAL_COST

  const origin = player.position
  for (const enemy of enemies) {
    if (!enemy.alive) continue
    const target = enemy.position
    const angle = Phaser.Math.Angle.BetweenPoints(origin, target)
    const direction = Phaser.Math.Angle.Wrap(angle - player.heading)
    const distance = Phaser.Math.Distance.BetweenPoints(origin, target)
    if (distance <= range && (special || distance < 18 || Math.abs(direction) <= arc) &&
        clearPath(origin, target)) enemy.hit(damage, time)
  }

  const effect = scene.add.graphics().setPosition(origin.x, origin.y).setDepth(5)
  effect.lineStyle(special ? 3 : 4, player.color, 0.85)
  if (special) {
    effect.fillStyle(player.color, 0.13).fillCircle(0, 0, range)
    effect.strokeCircle(0, 0, range).lineStyle(1, player.color, 0.65).strokeCircle(0, 0, range - 9)
    effect.setScale(0.55)
  } else {
    effect.beginPath().arc(0, 0, range - 5, player.heading - arc, player.heading + arc)
      .strokePath()
  }
  scene.tweens.add({
    targets: effect,
    alpha: 0,
    scale: special ? 1 : 1.08,
    duration: special ? 270 : 165,
    onComplete: () => effect.destroy(),
  })
  return true
}
