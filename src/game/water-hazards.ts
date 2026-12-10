import { DESERT_HAZARDS } from '../content/desert/catalog.ts'
import { desertIdentity } from '../content/desert/rules.ts'
import { desertImage } from '../graphics/campaign-art.ts'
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
import { qa02ThreatLayer, qa02Threat } from '../graphics/qa02-art.ts'
import { floatDamage } from './skills.ts'

const LABELS = { current: 'Corriente', algae: 'Lecho de algas', geyser: 'Géiser de presión',
  whirlpool: 'Remolino', jelly: 'Campo de medusas' } as const
const effects: Partial<Record<WaterHazard['kind'], { warning: Sfx; active: Sfx }>> = {
  geyser: { warning: audioMapping['geyser-warning'], active: audioMapping.geyser },
  whirlpool: { warning: audioMapping['whirlpool-warning'], active: audioMapping.whirlpool },
  jelly: { warning: audioMapping['jelly-warning'], active: audioMapping.jelly },
}

const desertEffects = {
  sandstorm: { label: 'Tormenta de arena', art: 'sandstorm', warning: 'desert-sandstorm-warning', active: 'desert-sandstorm' },
  quicksand: { label: 'Arenas movedizas', art: 'quicksand', active: 'desert-quicksand' },
  mirage: { label: 'Espejismo', art: 'mirage' },
  dart: { label: 'Dardos', art: 'dart', warning: 'desert-spikes-warning', active: 'desert-dart' },
  spikes: { label: 'Pinchos', art: 'trap-spikes', warning: 'desert-spikes-warning', active: 'desert-spikes' },
  swarm: { label: 'Enjambre', art: 'ant-swarm', warning: 'desert-queen-warning', active: 'desert-queen-swarm' },
  'sun-strike': { label: 'Rayo solar', art: 'sun-strike', warning: 'desert-pharaoh-warning', active: 'desert-sun-strike' },
} satisfies Record<string, { label: string; art: string; warning?: Sfx; active?: Sfx }>
type DesertKind = keyof typeof desertEffects
type Hazard = WaterHazard & { desert?: DesertKind }

export class WaterHazards {
  private readonly hazards: readonly Hazard[]
  private readonly outlines: Phaser.GameObjects.Graphics
  private readonly geometry: Phaser.GameObjects.Graphics
  private readonly mask: Phaser.Display.Masks.GeometryMask
  private readonly qa02Outline: Phaser.GameObjects.Graphics
  private readonly views = new Map<string, { image?: Phaser.GameObjects.Image; state?: HazardState; frame?: string }>()
  private outlineSignature: string | undefined
  private readonly previous = new Map<number, Point>()
  private readonly entries = new Map<number, Set<string>>()
  private readonly warned = new Map<number, Set<string>>()
  private readonly damage = new Map<string, number>()
  private readonly audible = new Map<string, HazardState>()
  hint?: string

  constructor(private scene: Phaser.Scene, private layout: DungeonMap, private collision: CollisionMap, private onTrapHit?: () => void) {
    const desert = desertIdentity(layout.id)
    this.hazards = desert ? (DESERT_HAZARDS[desert.phase] as readonly (typeof DESERT_HAZARDS)[keyof typeof DESERT_HAZARDS][number][])
      .map(h => ({ ...h, desert: h.kind, vector: { x: 1, y: 0 },
        kind: h.kind === 'sandstorm' ? 'current' : h.kind === 'quicksand' ? 'algae' : 'geyser',
        strength: h.kind === 'sandstorm' ? h.strength : 0 })) : waterHazards(layout.id)
    this.geometry = scene.make.graphics({ x: 0, y: 0 }, false)
    const map = layout.geometry
    this.geometry.fillStyle(0xffffff)
    for (let y = 0; y < map.rows; y++) for (let x = 0; x < map.columns; x++) {
      if (walkableTile(map, x, y)) this.geometry.fillRect(x * map.tileSize, y * map.tileSize, map.tileSize, map.tileSize)
    }
    this.mask = this.geometry.createGeometryMask()
    this.outlines = scene.add.graphics().setDepth(-.2).setMask(this.mask)
    this.qa02Outline = qa02ThreatLayer(scene).setMask(this.mask)
    scene.events.once('shutdown', () => { this.qa02Outline.destroy(); this.mask.destroy(); this.geometry.destroy() })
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
      this.hint = `${hazard.desert ? desertEffects[hazard.desert].label : LABELS[hazard.kind]}${state === 'warning' ? ' · ¡Aléjate!' : ''}`
      if (!entries?.has(hazard.id) && (hazard.kind === 'current' || hazard.kind === 'algae')) {
        if (!hazard.desert) sound(audioMapping[hazard.kind], { cooldownMs: 1200, gain: .34 })
        else if (hazard.desert === 'quicksand') sound('desert-quicksand', { cooldownMs: 1200, gain: .34 })
      }
    }
    this.entries.set(player.number, new Set(result.inside))
    for (const hazard of result.damaging) {
      if (!warning.has(hazard.id) || !clearPath(at, hazard.bounds, 0, this.collision)) continue
      const amount = takeHazardDamage(this.damage, String(player.number), hazard, elapsed)
      if (amount) {
        const dealt = player.hurt(amount, elapsed, 'environment')
        if (dealt > 0) this.onTrapHit?.()
        floatDamage(this.scene, at, dealt, false, true)
      }
    }
    if (!player.alive) { this.reset(player.number); return }
    // Preserve the filtered input for algae, without feeding currents back into the next step.
    const algae = this.hazards.some(hazard => hazard.kind === 'algae' && result.inside.includes(hazard.id))
    const blend = algae ? 1 - Math.exp(-Math.min(delta, 50) * .005) : 1
    const last = this.previous.get(player.number) ?? desired
    this.previous.set(player.number, { x: last.x + (desired.x - last.x) * blend, y: last.y + (desired.y - last.y) * blend })
    const sinking = result.inside.some(id => this.hazards.some(hazard => hazard.id === id && hazard.desert === 'quicksand'))
    const pace = sinking ? .55 : 1
    player.body.setVelocity(result.velocity.x * pace, result.velocity.y * pace)
  }

  draw(elapsed: number, audible: boolean): void {
    this.hint = undefined
    const visibleOutlines: { hazard: Hazard; state: HazardState }[] = []
    const camera = this.scene.cameras.main
    for (const hazard of this.hazards) {
      const { x, y, width, height } = hazard.bounds
      const visible = Math.abs(x - camera.scrollX - camera.width / 2) <= (width + camera.width / camera.zoom) / 2 &&
        Math.abs(y - camera.scrollY - camera.height / 2) <= (height + camera.height / camera.zoom) / 2
      const state = hazardState(hazard, elapsed)
      let view = this.views.get(hazard.id)
      if (!visible) { view?.image?.setVisible(false); continue }
      const theme: { label: string; art: string; warning?: Sfx; active?: Sfx } | undefined = hazard.desert ? desertEffects[hazard.desert] : undefined
      const art = hazardArt[hazard.kind] as Partial<Record<HazardState, string>>
      if (state !== view?.state) {
        const frame = theme ? state === 'idle' ? undefined : theme.art : art[state]
        let image = view?.image
        if (!view || frame !== view.frame) {
          image?.destroy()
          // Desert sprites are illustrative motifs, not full-area stretched masks.
          image = frame ? theme ? desertImage(this.scene, { x, y }, frame, Math.min(width * .7, 180)) :
            waterImage(this.scene, { x, y }, frame, width, height) : undefined
          if (theme && image) {
            const fit = Math.min(1, height * .7 / image.displayHeight, 180 / image.displayHeight)
            image.setDisplaySize(image.displayWidth * fit, image.displayHeight * fit)
          }
          image?.setDepth(-1).setMask(this.mask)
          if (hazard.kind === 'current') image?.setRotation(Math.atan2(hazard.vector.y, hazard.vector.x))
        }
        image?.setAlpha(state === 'warning' ? .55 : .32)
        view = { image, state, frame }
        this.views.set(hazard.id, view)
      }
      view?.image?.setVisible(true)
      const event = theme ?? effects[hazard.kind]
      if (audible && event && state !== 'idle' && state !== this.audible.get(hazard.id)) {
        const clip = event[state]
        if (clip) sound(clip, { cooldownMs: 1100, gain: .40, priority: state === 'warning' ? 3 : 2 })
      }
      if (audible) this.audible.set(hazard.id, state)
      if (state !== 'idle') visibleOutlines.push({ hazard, state })
    }
    // Static geometry is identical until a phase or the visible hazard set changes.
    const signature = visibleOutlines.map(({ hazard, state }) => `${hazard.id}:${state}`).join('|')
    if (signature !== this.outlineSignature) {
      this.outlineSignature = signature
      this.outlines.clear()
      this.qa02Outline.clear()
      for (const { hazard, state } of visibleOutlines) this.drawOutline(hazard, state)
    }
  }

  private drawOutline(hazard: Hazard, state: HazardState): void {
    if (state === 'idle') return
    const { x, y, width, height } = hazard.bounds
    const cue = state === 'warning' ? 0xffd98c : hazard.damage ? 0xffa788 : 0x9fe5f4
    const g = this.outlines.lineStyle(state === 'warning' ? 3 : 2, cue, .82)
    if (hazard.desert) g.fillStyle(cue, state === 'warning' ? .13 : .09).fillRect(x - width / 2, y - height / 2, width, height)
    if (hazard.damage > 0) qa02Threat(this.qa02Outline, cue, state === 'active', out => {
      if (hazard.kind === 'whirlpool' || hazard.kind === 'jelly') out.strokeEllipse(x,y,width,height)
      else out.strokeRect(x-width/2,y-height/2,width,height)
    })
    if (hazard.kind === 'whirlpool' || hazard.kind === 'jelly') g.strokeEllipse(x, y, width, height)
    else g.strokeRoundedRect(x - width / 2, y - height / 2, width, height, 12)
    if (hazard.kind === 'current' || !hazard.desert && hazard.kind === 'geyser' && state === 'active') {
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
