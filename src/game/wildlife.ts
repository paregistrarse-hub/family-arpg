import { candyProfile } from '../content/candy/bestiary.ts'
import { desertEnemyProfile } from '../content/desert/bestiary.ts'
import type Phaser from 'phaser'
import { forestProfile } from '../content/forest-enemies.ts'
import type { DungeonMap } from '../content/maps/types.ts'
import { waterEnemyProfile } from '../content/water/bestiary.ts'
import { distance } from '../domain/combat.ts'
import type { DungeonSave } from '../domain/dungeon.ts'
import { dungeonWildlife, wildlifeDamageScale, WILDLIFE, type WildlifeResident } from '../domain/wildlife.ts'
import type { EnemyResources } from '../graphics/enemy-art.ts'
import { ENEMY_LIFE, ENEMY_RADIUS, clearPath, type CollisionMap } from './arena.ts'
import { Enemy } from './enemy.ts'
import type { Player } from './player.ts'

interface Resident extends WildlifeResident {
  actor?: Enemy
  alert: boolean
}

export class Wildlife {
  private readonly residents: Resident[]
  private readonly defeated: Set<string>
  private nextUpdate = 0
  private readonly damageScales = new WeakMap<Enemy, number>()

  constructor(private scene: Phaser.Scene, private map: DungeonMap, private save: DungeonSave,
    private world: CollisionMap, private walls: Phaser.Physics.Arcade.StaticGroup, private resources?: EnemyResources) {
    this.defeated = new Set(save.wildDefeats)
    this.residents = dungeonWildlife(map, save.run).filter(spec => !this.defeated.has(spec.id))
      .map(spec => ({ ...spec, alert: false }))
  }

  damageScale(actor: Enemy): number | undefined { return this.damageScales.get(actor) }

  get enemies(): Enemy[] { return this.residents.flatMap(({ actor, alert }) => alert && actor?.alive ? [actor] : []) }

  update(players: readonly Player[], zone: number, time: number, snap = false): boolean {
    if (!this.residents.length || (!snap && time < this.nextUpdate)) return false
    this.nextUpdate = time + 180
    const camera = this.scene.cameras.main
    const center = { x: camera.scrollX + camera.width / 2, y: camera.scrollY + camera.height / 2 }
    const halfWidth = camera.width / (2 * camera.zoom), halfHeight = camera.height / (2 * camera.zoom)
    const within = (position: { x: number; y: number }, margin: number) =>
      Math.abs(position.x - center.x) <= halfWidth + margin && Math.abs(position.y - center.y) <= halfHeight + margin
    let visible = this.residents.filter(resident => resident.actor).length
    let awake = this.enemies.length
    let changed = false
    for (const resident of this.residents) {
      if (resident.zone > zone || this.defeated.has(resident.id)) continue
      const { home, archetype } = resident
      if (resident.actor && !resident.alert && !within(resident.actor.position, 400) && !within(home, 400)) {
        resident.actor.destroy()
        resident.actor = undefined
        visible--
      }
      if (!resident.actor && visible < WILDLIFE.alive && within(home, 300) && (snap || !within(home, 34))) {
        const profile = this.map.bestiary === 'candy' ? candyProfile(archetype) : this.map.bestiary === 'water' ? waterEnemyProfile(archetype) : this.map.bestiary === 'desert' ? desertEnemyProfile(archetype) : forestProfile(archetype)
        const scale = this.map.zones[resident.zone]!.life * .74
        const actor = new Enemy(this.scene, { ...home, archetype, life: ENEMY_LIFE }, scale, false,
          undefined, undefined, this.world, profile, this.resources)
        actor.collider = this.scene.physics.add.collider(actor.sprite, this.walls)
        this.damageScales.set(actor, wildlifeDamageScale(this.map, resident.zone, this.save.players.length))
        resident.actor = actor
        visible++
      }
      const actor = resident.actor
      if (!actor?.alive) continue
      const closest = Math.min(...players.map(player => distance(player.position, actor.position)))
      if (resident.alert && (closest > WILDLIFE.leash || distance(actor.position, home) > WILDLIFE.leash)) {
        awake--
        changed = true
        resident.alert = false
      }
      if (!resident.alert && awake < WILDLIFE.aggro && distance(actor.position, home) < WILDLIFE.leash * .8 &&
          players.some(player => distance(player.position, actor.position) <= WILDLIFE.encounterRange &&
          clearPath(player.position, actor.position, 0, this.world))) {
        awake++
        resident.alert = true
        changed = true
      }
      if (resident.alert) continue
      const angle = resident.heading + time / 1900
      const destination = { x: home.x + Math.cos(angle) * 40, y: home.y + Math.sin(angle) * 40 }
      if (clearPath(actor.position, destination, ENEMY_RADIUS, this.world)) actor.moveToward(destination, 27, 180)
      else if (clearPath(actor.position, home, ENEMY_RADIUS, this.world)) actor.moveToward(home, 27, 180)
      else actor.body.stop()
    }
    return changed
  }

  collectDefeats(): Enemy[] {
    const fallen: Enemy[] = []
    for (const resident of this.residents) {
      if (!resident.actor || resident.actor.alive) continue
      this.defeated.add(resident.id)
      resident.alert = false
      fallen.push(resident.actor)
      resident.actor = undefined
    }
    if (fallen.length) this.save.wildDefeats = [...this.defeated]
    return fallen
  }

  draw(time: number, delta: number, visible: (enemy: Enemy) => boolean): void {
    for (const { actor, alert } of this.residents) if (actor && !alert) actor.render(time, delta, visible(actor))
  }
}
