import { prehistoricImage } from '../graphics/prehistoric-actors.ts'
import { prehistoricItemFrame } from '../graphics/prehistoric-rewards.ts'
import { candyBurst } from '../graphics/candy-vfx.ts'
import { CANDY_ITEM_TEXTURE, candyItemFrame } from '../graphics/candy-icons.ts'
import { waterImage } from '../graphics/water-art.ts'
import { prehistoricSound, sound } from '../audio/game-audio.ts'
import type Phaser from 'phaser'
import { DROP_RARITIES, ITEMS, RARITIES } from '../content/items.ts'
import { COMBAT } from '../content/combat.ts'
import { distance } from '../domain/combat.ts'
import { LOOT, type LootDrop } from '../domain/loot.ts'
import { ITEM_ATLAS, LootEffects } from '../graphics/loot-effects.ts'
import type { Command } from '../input/controls.ts'
import { clearPath, type CollisionMap } from './arena.ts'
import { desertImage } from '../graphics/campaign-art.ts'
import { candyLegendary, prehistoricLegendary, itemName, waterItemIcon } from '../domain/inventory.ts'
import type { Player } from './player.ts'
import { floatText } from './skills.ts'

export const LOOT_PREFERENCE = 'wildverse.loot.automatic.v1'
export const AUTO_PICKUP_RANGE = 132
export interface LootAccess {
  visible: (run: string) => readonly LootDrop[]
  capacity: (owner: string) => number
  automatic: () => boolean
  collect: (run: string, owner: string, items: string[]) => Promise<boolean>
}

const rank = (drop: LootDrop) => DROP_RARITIES.indexOf(drop.item.rarity)

export class DungeonLoot {
  private markers = new Map<string, { signature: string; views: Phaser.GameObjects.GameObject[] }>()
  private previous: readonly LootDrop[] = []
  private byOwner = new Map<string, LootDrop[]>()
  private held = new Set<number>()
  private collecting = new Set<string>()
  private blockedUntil = new Map<string, number>()
  private full = new Set<string>()
  private notices = new Map<string, { message: string; until: number }>()
  private nextScan = 0
  private live = true
  readonly effects: LootEffects
  hint?: string

  constructor(private scene: Phaser.Scene, private collision: CollisionMap, private run: string, private access: LootAccess) {
    this.effects = new LootEffects(scene)
    scene.events.once('shutdown', () => { this.live = false })
  }

  get pending(): boolean { return this.access.visible(this.run).length > 0 }

  update(players: readonly Player[], commands: readonly (Command | undefined)[], time: number,
    chestNearby?: ReadonlySet<number>, won = false, claim = false): void {
    const drops = this.access.visible(this.run)
    if (drops !== this.previous && (drops.length > 0 || this.previous.length > 0)) this.sync(drops, players)
    const automatic = this.access.automatic()
    const pulse = time >= this.nextScan
    if (pulse) this.nextScan = time + 180
    const hints: string[] = []
    for (const [index, player] of players.entries()) {
      const command = commands[index]
      const pressed = command?.interact && !this.held.has(index)
      if (command?.interact) this.held.add(index)
      else this.held.delete(index)
      const id = player.loadout?.id
      if (!id) continue
      const notice = this.notices.get(id)
      if (notice && time < notice.until) hints.push(notice.message)
      const personal = this.byOwner.get(id)
      if (!personal || (!won && !player.alive) || (!claim && !pulse && !pressed)) continue
      const manualAllowed = !chestNearby?.has(index) && !players.some(other => !won && !other.alive &&
        distance(player.position, other.position) < COMBAT.reviveRange && clearPath(player.position, other.position, 0, this.collision))
      const range = automatic && !won ? AUTO_PICKUP_RANGE : LOOT.range
      const eligible = personal.filter(drop => claim || won && pressed ||
        distance(player.position, drop.position) <= range && clearPath(player.position, drop.position, 0, this.collision))
        .sort((a, b) => distance(player.position, a.position) - distance(player.position, b.position))
      if (!eligible.length) { this.full.delete(id); continue }
      if (!claim && !(automatic && !won) && !(pressed && manualAllowed)) {
        if (!automatic && manualAllowed && (!notice || time >= notice.until)) hints.push(`J${index + 1} · E o △ para recoger`)
        continue
      }
      if (this.collecting.has(id) || time < (this.blockedUntil.get(id) ?? 0)) continue
      const capacity = this.access.capacity(id)
      if (capacity <= 0) {
        if (!this.full.has(id)) this.notices.set(id, { message: `J${player.number} · Mochila llena`, until: time + 2500 })
        this.full.add(id)
        continue
      }
      this.full.delete(id)
      if (capacity < eligible.length) eligible.sort((a, b) => rank(b) - rank(a))
      void this.collect(eligible.slice(0, Math.min(capacity, claim ? capacity : 4)), player, time)
    }
    // Keep timed status between scans and limit any prompt to one line per participant.
    if (pulse || claim || hints.length > 0 || !drops.length) this.hint = hints.join(' · ') || undefined
  }

  private async collect(drops: LootDrop[], player: Player, time: number): Promise<void> {
    const first = drops[0]!
    const owner = first.owner
    this.collecting.add(owner)
    try {
      if (!await this.access.collect(this.run, owner, drops.map(drop => drop.item.id))) throw new Error('No se pudo guardar la recogida.')
      if (!this.live) return
      this.effects.play('pickup', first.position, player.position)
      const legendary = drops.find(drop => drop.item.rarity === 'legendary')
      const candy = candyLegendary(legendary?.item)
      const fossil = prehistoricLegendary(legendary?.item)
      if (fossil) prehistoricSound('legendary-pickup', { cooldownMs: 140, gain: .54, priority: 3 })
      else sound(candy ? 'candy-recogida-legendaria' : 'pickup', { cooldownMs: 140, gain: .54, priority: 3 })
      if (candy) candyBurst(this.scene, 'legendary-pickup', player.position, 54, 400)
      const name = legendary ? `¡Legendario! ${itemName(legendary.item)}${drops.length > 1 ? ` (+${drops.length - 1})` : ''}` :
        drops.length === 1 ? itemName(first.item) : `${drops.length} piezas`
      floatText(this.scene, player.position, name, legendary ? '#ffc475' : '#f4e3ba')
      this.notices.set(owner, { message: `J${player.number} · Recogido: ${name}`, until: time + 2100 })
    } catch (error) {
      this.blockedUntil.set(owner, time + 3200)
      this.notices.set(owner, { message: `J${player.number} · ${error instanceof Error ? error.message : 'Recogida pendiente'}`, until: time + 2800 })
    } finally { this.collecting.delete(owner) }
  }

  private sync(drops: readonly LootDrop[], players: readonly Player[]): void {
    this.previous = drops
    this.byOwner.clear()
    const piles = new Map<string, LootDrop[]>()
    const numbers = new Map(players.map(player => [player.loadout?.id, player.number]))
    for (const drop of drops) {
      const personal = this.byOwner.get(drop.owner)
      if (personal) personal.push(drop)
      else this.byOwner.set(drop.owner, [drop])
      const key = `${drop.position.x}/${drop.position.y}`
      const pile = piles.get(key)
      if (pile) pile.push(drop)
      else piles.set(key, [drop])
    }
    for (const [key, marker] of this.markers) {
      if (piles.get(key)?.map(drop => drop.item.id).join('/') === marker.signature) continue
      for (const view of marker.views) view.destroy()
      this.markers.delete(key)
    }
    for (const [key, pile] of piles) {
      if (this.markers.has(key)) continue
      const signature = pile.map(drop => drop.item.id).join('/')
      const drop = pile.reduce((best, entry) => rank(entry) > rank(best) ? entry : best)
      const { x, y } = drop.position
      const color = RARITIES[drop.item.rarity].color
      const graphic = this.scene.add.graphics({ x, y }).setDepth(1.2)
      graphic.fillStyle(0x172327, 0.94).fillCircle(0, 0, 12).lineStyle(2, color, 0.96).strokeCircle(0, 0, 12)
      const views: Phaser.GameObjects.GameObject[] = [graphic]
      const candy = candyItemFrame(drop.item)
      const exclusive = waterItemIcon(drop.item)
      const waterArt = exclusive && (desertImage(this.scene, { x, y }, exclusive, 19) ?? waterImage(this.scene, { x, y }, exclusive, 19))
      const fossil = prehistoricItemFrame(drop.item)
      const prehistoricArt = fossil && prehistoricImage(this.scene, 'icons/equipment-32', fossil, { x, y }, 19)
      if (prehistoricArt) views.push(prehistoricArt.setDepth(1.21))
      else if (candy && this.scene.textures.exists(CANDY_ITEM_TEXTURE) && this.scene.textures.get(CANDY_ITEM_TEXTURE).has(candy))
        views.push(this.scene.add.image(x, y, CANDY_ITEM_TEXTURE, candy).setDisplaySize(19, 19).setDepth(1.21))
      else if (waterArt) views.push(waterArt.setDepth(1.21))
      else if (this.scene.textures.exists(ITEM_ATLAS) && this.scene.textures.get(ITEM_ATLAS).has(String(ITEMS[drop.item.kind].frame)))
        views.push(this.scene.add.image(x, y, ITEM_ATLAS, ITEMS[drop.item.kind].frame).setDisplaySize(19, 19).setDepth(1.21))
      else views.push(this.scene.add.text(x, y, ITEMS[drop.item.kind].name.slice(0, 3), {
        fontFamily: 'monospace', fontSize: '9px', color: '#' + color.toString(16).padStart(6, '0'),
      }).setOrigin(.5).setDepth(1.21))
      const owners = [...new Set(pile.map(entry => numbers.get(entry.owner)).filter(Boolean))].map(number => `J${number}`).join('/')
      views.push(this.scene.add.text(x, y + 13, `${owners}${pile.length > 1 ? ` · ${pile.length}` : ''}`,
        { fontFamily: 'monospace', fontSize: '12px', color: '#f2efdc', stroke: '#172327', strokeThickness: 3 })
        .setOrigin(0.5, 0).setDepth(1.22))
      this.markers.set(key, { signature, views })
    }
  }
}
