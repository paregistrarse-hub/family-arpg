import Phaser from 'phaser'
import type { Point } from '../game/arena.ts'

export const ITEM_ART = 'art/items/'
export const ITEM_ATLAS = 'wildverse-loot-icons'
const EFFECTS = ['pickup', 'chest-open'] as const
type Effect = typeof EFFECTS[number]
const key = (effect: Effect) => `wildverse-loot-${effect}`

export function preloadLoot(scene: Phaser.Scene): void {
  const base = new URL(ITEM_ART, document.baseURI)
  const load = (id: string, image: string) => {
    if (!scene.textures.exists(id)) scene.load.spritesheet({ key: id, url: new URL(image, base).href,
      frameConfig: { frameWidth: 128, frameHeight: 128 }, xhrSettings: { timeout: 5000, responseType: 'blob' } })
  }
  load(ITEM_ATLAS, 'icons.png')
  for (const effect of EFFECTS) load(key(effect), `effects/${effect}.png`)
}

export class LootEffects {
  private active = 0
  constructor(private scene: Phaser.Scene) {}

  play(effect: Effect, start: Point, destination = start): void {
    if (this.active >= 4 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = key(effect)
    if (!this.scene.textures.exists(id) || !this.scene.textures.get(id).has('11')) return
    this.active++
    const subject = this.scene.add.image(start.x, start.y, id, 0).setOrigin(0.5, 0.75).setScale(0.62).setDepth(6)
    let last = -1
    this.scene.tweens.addCounter({ from: 0, to: 1, duration: 1000, onUpdate: tween => {
      const progress = tween.getValue() ?? 0
      const frame = Math.min(11, Math.floor(progress * 12))
      if (frame !== last) { last = frame; subject.setFrame(frame) }
      if (effect === 'pickup') subject.setPosition(Phaser.Math.Linear(start.x, destination.x, progress),
        Phaser.Math.Linear(start.y, destination.y - 22, progress))
    }, onComplete: () => { subject.destroy(); this.active-- } })
  }
}
