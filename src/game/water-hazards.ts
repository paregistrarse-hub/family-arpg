import type Phaser from 'phaser'
import { sound } from '../audio/game-audio.ts'
import type { Sfx } from '../audio/wildverse-audio.ts'
import type { DungeonMap, Point } from '../content/maps/types.ts'
import { audioMapping, hazardArt } from '../content/water/assets.ts'
import { hazardState, takeHazardDamage, waterHazards, waterMotion, type HazardState, type WaterHazard } from '../content/water/rules.ts'
import { distance } from '../domain/combat.ts'
import { walkableTile } from '../domain/map-geometry.ts'
import { waterImage } from '../graphics/water-art.ts'
import { clearPath, type CollisionMap } from './arena.ts'
import type { Player } from './player.ts'
import { floatDamage } from './skills.ts'

const LABELS = { current: 'Corriente', algae: 'Lecho de algas', geyser: 'Géiser de presión',
  whirlpool: 'Remolino', jelly: 'Campo de medusas' } as const
const effects: Partial<Record<WaterHazard['kind'], { warning: Sfx; active: Sfx }>> = {
  geyser: { warning: audioMapping['geyser-warning'], active: audioMapping.geyser },
  whirlpool: { warning: audioMapping['whirlpool-warning'], active: audioMapping.whirlpool },
  jelly: { warning: audioMapping['jelly-warning'], active: audioMapping.jelly },
}

export class WaterHazards {
  private readonly hazards: readonly WaterHazard[]
  private readonly outlines: Phaser.GameObjects.Graphics
  private readonly geometry: Phaser.GameObjects.Graphics
  private readonly mask: Phaser.Display.Masks.GeometryMask
  private readonly views = new Map<string, { image?: Phaser.GameObjects.Image; state?: HazardState }>()
  private readonly previous = new Map<number, Point>()
  private readonly entries = new Map<number, Set<string>>()
  private readonly warned = new Map<number, Set<string>>()
  private readonly damage = new Map<string, number>()
  private readonly audible = new Map<string, HazardState>()
  hint?: string

  constructor(private scene: Phaser.Scene, private layout: DungeonMap, private collision: CollisionMap) {
    this.hazards = waterHazards(layout.id)
    this.geometry = scene.make.graphics({ x: 0, y: 0 }, false)
    const map = layout.geometry
    this.geometry.fillStyle(0xffffff)
    for (let y = 0; y < map.rows; y++) for (let x = 0; x < map.columns; x++) {
      if (walkableTile(map, x, y)) this.geometry.fillRect(x * map.tileSize, y * map.tileSize, map.tileSize, map.tileSize)
    }
    this.mask = this.geometry.createGeometryMask()
    this.outlines = scene.add.graphics().setDepth(-.2).setMask(this.mask)
    scene.events.once('shutdown', () => { this.mask.destroy(); this.geometry.destroy() })
  }

  reset(player?: number): void {
    if (player === undefined) {
      this.previous.clear()
      this.entries.clear()
      this.warned.clear()
      this.damage.clear()
    } else {
      this.previous.delete(player)
      this.entries.delete(player)
      this.warned.delete(player)
      for (const key of this.damage.keys()) if (key.startsWith(`${player}/`)) this.damage.delete(key)
    }
  }

  move(player: Player, elapsed: number, delta: number, reviving: boolean): void {
    if (!player.alive) {
      this.reset(player.number)
      return
    }
    const at = player.position
    const desired = { ...player.body.velocity }
    const protectedArea = reviving || this.layout.zones.some(zone => distance(at, zone.checkpoint) <= 95)
    const result = waterMotion(this.hazards, at, desired, this.previous.get(player.number) ?? desired,
      elapsed, delta, player.stats!.speed, protectedArea)
    const warning = this.warned.get(player.number) ?? new Set<string>()
    this.warned.set(player.number, warning)
    const entries = this.entries.get(player.number)
    for (const hazard of this.hazards) {
      const state = hazardState(hazard, elapsed)
      if (state === 'idle') warning.delete(hazard.id)
      else if (state === 'warning' && distance(at, hazard.bounds) <= Math.max(hazard.bounds.width, hazard.bounds.height) / 2 + 270 &&
          clearPath(at, hazard.bounds, 0, this.collision)) warning.add(hazard.id)
      if (!result.inside.includes(hazard.id)) continue
      this.hint = `${LABELS[hazard.kind]}${state === 'warning' ? ' · ¡Aléjate!' : ''}`
      if (!entries?.has(hazard.id) && (hazard.kind === 'current' || hazard.kind === 'algae')) {
        sound(audioMapping[hazard.kind], { cooldownMs: 1200, gain: .34 })
      }
    }
    this.entries.set(player.number, new Set(result.inside))
    for (const hazard of result.damaging) {
      if (!warning.has(hazard.id) || !clearPath(at, hazard.bounds, 0, this.collision)) continue
      const amount = takeHazardDamage(this.damage, String(player.number), hazard, elapsed)
      if (amount) floatDamage(this.scene, at, player.hurt(amount, elapsed), false, true)
    }
    if (!player.alive) { this.reset(player.number); return }
    // Preserve the filtered input for algae, without feeding currents back into the next step.
    const algae = this.hazards.some(hazard => hazard.kind === 'algae' && result.inside.includes(hazard.id))
    const blend = algae ? 1 - Math.exp(-Math.min(delta, 50) * .005) : 1
    const last = this.previous.get(player.number) ?? desired
    this.previous.set(player.number, { x: last.x + (desired.x - last.x) * blend, y: last.y + (desired.y - last.y) * blend })
    player.body.setVelocity(result.velocity.x, result.velocity.y)
  }

  draw(elapsed: number, audible: boolean): void {
    this.hint = undefined
    this.outlines.clear()
    const camera = this.scene.cameras.main
    for (const hazard of this.hazards) {
      const { x, y, width, height } = hazard.bounds
      const visible = Math.abs(x - camera.scrollX - camera.width / 2) <= (width + camera.width / camera.zoom) / 2 &&
        Math.abs(y - camera.scrollY - camera.height / 2) <= (height + camera.height / camera.zoom) / 2
      const state = hazardState(hazard, elapsed)
      let view = this.views.get(hazard.id)
      if (!visible) { view?.image?.setVisible(false); continue }
      const art = hazardArt[hazard.kind] as Partial<Record<HazardState, string>>
      if (state !== view?.state) {
        view?.image?.destroy()
        const frame = art[state]
        const image = frame ? waterImage(this.scene, { x, y }, frame, width, height) : undefined
        image?.setDepth(-1).setAlpha(state === 'warning' ? .55 : .32).setMask(this.mask)
        if (hazard.kind === 'current') image?.setRotation(Math.atan2(hazard.vector.y, hazard.vector.x))
        view = { image, state }
        this.views.set(hazard.id, view)
      }
      view?.image?.setVisible(true)
      const event = effects[hazard.kind]
      if (audible && event && state !== 'idle' && state !== this.audible.get(hazard.id)) {
        sound(event[state], { cooldownMs: 1100, gain: .40, priority: state === 'warning' ? 3 : 2 })
      }
      if (audible) this.audible.set(hazard.id, state)
      this.drawOutline(hazard, state)
    }
  }

  private drawOutline(hazard: WaterHazard, state: HazardState): void {
    if (state === 'idle') return
    const { x, y, width, height } = hazard.bounds
    const cue = state === 'warning' ? 0xffd98c : hazard.damage ? 0xffa788 : 0x9fe5f4
    const g = this.outlines.lineStyle(state === 'warning' ? 3 : 2, cue, .82)
    if (hazard.kind === 'whirlpool' || hazard.kind === 'jelly') g.strokeEllipse(x, y, width, height)
    else g.strokeRoundedRect(x - width / 2, y - height / 2, width, height, 12)
    if (hazard.kind === 'current' || hazard.kind === 'geyser' && state === 'active') {
      const { x: dx, y: dy } = hazard.vector
      for (const offset of [-.22, 0, .22]) {
        const a = x + offset * width, b = y + offset * height
        g.lineBetween(a - 13 * dx, b - 13 * dy, a + 13 * dx, b + 13 * dy)
          .lineBetween(a + 13 * dx, b + 13 * dy, a + 4 * dx + 7 * dy, b + 4 * dy - 7 * dx)
          .lineBetween(a + 13 * dx, b + 13 * dy, a + 4 * dx - 7 * dy, b + 4 * dy + 7 * dx)
      }
    } else if (state === 'warning') {
      g.lineBetween(x, y - 10, x, y + 3).fillStyle(cue).fillCircle(x, y + 8, 2)
    }
  }
}
