import type Phaser from 'phaser'
import { ITEMS, RARITIES } from '../content/items.ts'
import { COMBAT } from '../content/combat.ts'
import { distance } from '../domain/combat.ts'
import { LOOT, type LootDrop } from '../domain/loot.ts'
import { ITEM_ATLAS, LootEffects } from '../graphics/loot-effects.ts'
import type { Command } from '../input/controls.ts'
import { clearPath, type CollisionMap } from './arena.ts'
import { itemName } from '../domain/inventory.ts'
import type { Player } from './player.ts'
import { floatText } from './skills.ts'

export interface LootAccess {
  visible: (run: string) => readonly LootDrop[]
  collect: (owner: string, item: string) => Promise<boolean>
}

export class DungeonLoot {
  private markers = new Map<string, { graphic: Phaser.GameObjects.Graphics; icon?: Phaser.GameObjects.Image }>()
  private previous: readonly LootDrop[] = []
  private byOwner = new Map<string, LootDrop[]>()
  private held = new Set<number>()
  private collecting = new Set<string>()
  private lastNotice?: { message: string; until: number }
  private live = true
  readonly effects: LootEffects
  hint?: string

  constructor(private scene: Phaser.Scene, private collision: CollisionMap, private run: string, private access: LootAccess) {
    this.effects = new LootEffects(scene)
    scene.events.once('shutdown', () => { this.live = false })
  }

  update(players: readonly Player[], commands: readonly (Command | undefined)[], time: number, chestHint?: string, won = false): void {
    const drops = this.access.visible(this.run)
    if (drops !== this.previous && (drops.length > 0 || this.previous.length > 0)) this.sync(drops)
    this.hint = undefined
    for (const [index, player] of players.entries()) {
      const command = commands[index]
      const pressed = command?.interact && !this.held.has(index)
      if (command?.interact) this.held.add(index)
      else this.held.delete(index)
      const id = player.loadout?.id
      const personal = id && this.byOwner.get(id)
      if (!personal || !player.alive && !won || chestHint || players.some(other => !won && !other.alive &&
          distance(player.position, other.position) < COMBAT.reviveRange && clearPath(player.position, other.position, 0, this.collision))) continue
      const drop = personal.find(entry => won || distance(player.position, entry.position) <= LOOT.range &&
        clearPath(player.position, entry.position, 0, this.collision))
      if (!drop) continue
      this.hint ??= `J${index + 1} · ${itemName(drop.item)} (${RARITIES[drop.item.rarity].name}) · E o △ para recoger`
      if (pressed && !command?.x && !command?.y && !this.collecting.has(drop.item.id)) void this.collect(drop, player, time)
    }
    if (this.lastNotice && time < this.lastNotice.until) this.hint = this.lastNotice.message
  }

  private async collect(drop: LootDrop, player: Player, time: number): Promise<void> {
    this.collecting.add(drop.item.id)
    try {
      if (!await this.access.collect(drop.owner, drop.item.id)) throw new Error('No se pudo guardar la recogida. El objeto sigue en el suelo.')
      if (!this.live) return
      this.effects.play('pickup', drop.position, player.position)
      floatText(this.scene, player.position, itemName(drop.item), '#f4e3ba')
      this.lastNotice = { message: `J${player.number} · Recogido: ${itemName(drop.item)} (${RARITIES[drop.item.rarity].name})`, until: time + 2300 }
    } catch (error) {
      this.lastNotice = { message: error instanceof Error ? error.message : 'No se pudo recoger el objeto.', until: time + 2600 }
    } finally { this.collecting.delete(drop.item.id) }
  }

  private sync(drops: readonly LootDrop[]): void {
    this.previous = drops
    this.byOwner.clear()
    const current = new Set(drops.map(drop => drop.item.id))
    for (const [id, marker] of this.markers) {
      if (current.has(id)) continue
      marker.icon?.destroy()
      marker.graphic.destroy()
      this.markers.delete(id)
    }
    const piles = new Set<string>()
    for (const drop of drops) {
      const personal = this.byOwner.get(drop.owner)
      if (personal) personal.push(drop)
      else this.byOwner.set(drop.owner, [drop])
      const { x, y } = drop.position
      const id = drop.item.id
      const position = `${x}/${y}`
      if (piles.has(position)) continue
      piles.add(position)
      if (this.markers.has(id)) continue
      const color = RARITIES[drop.item.rarity].color
      const graphic = this.scene.add.graphics({ x, y }).setDepth(1.2)
      graphic.fillStyle(0x172327, 0.94).fillCircle(0, 0, 12).lineStyle(2, color, 0.96).strokeCircle(0, 0, 12)
      const icon = this.scene.textures.exists(ITEM_ATLAS) ? this.scene.add.image(x, y, ITEM_ATLAS, ITEMS[drop.item.kind].frame)
        .setDisplaySize(19, 19).setDepth(1.21) : undefined
      if (!icon) graphic.fillStyle(color).fillCircle(0, 0, 4)
      this.markers.set(id, { graphic, icon })
    }
  }
}
