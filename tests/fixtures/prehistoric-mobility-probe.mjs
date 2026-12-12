import Phaser from 'phaser'
import { dungeonMap } from '../../src/content/maps/index.ts'
import { dungeonParty, dungeonWalls, parseDungeon, startDungeon } from '../../src/domain/dungeon.ts'
import { dungeonCollision } from '../../src/domain/map-geometry.ts'
import { distance } from '../../src/domain/combat.ts'
import { canOccupy, clearPath, ENEMY_LIFE } from '../../src/game/arena.ts'
import { Dungeon } from '../../src/game/dungeon.ts'
import { Enemy } from '../../src/game/enemy.ts'
import { Player } from '../../src/game/player.ts'
import { PrehistoricBoss } from '../../src/game/prehistoric-boss.ts'

export async function exercisePrehistoricMobility() {
  const cases = []
  for (const [id, phase] of [['dimetrodon-alfa', 2], ['anquilosaurio-igneo', 4], ['rey-de-la-prehistoria', 5]]) {
    for (const wall of [false, true]) {
      const scene = new Phaser.Scene(id + wall)
      const delta = 1000 / 60
      const ready = new Promise(resolve => { scene.create = resolve })
      const game = new Phaser.Game({ type: Phaser.CANVAS, banner: false, scene: [scene], width: 960, height: 480,
        physics: { default: 'arcade' }, input: { keyboard: false, mouse: false, touch: false } })
      let time = 0
      const tick = () => game.headlessStep(time += delta, delta)
      try {
        await ready
        game.loop.sleep()
        const open = { width: 960, height: 480, cellSize: 30, revision: 0,
          obstacles: wall ? [{ x: 480, y: 240, width: 32, height: 480 }] : [] }
        const boss = new Enemy(scene, { x: 180, y: 240, life: ENEMY_LIFE }, 10, false, undefined, id, open)
        const player = new Player(scene, { x: 740, y: 240, life: 100, mana: 100, heading: 0 }, 0xaaffff, 1)
        const brain = new PrehistoricBoss(scene, boss, id, 1, open, () => {}, () => {})
        boss.body.enable = false
        let dormant = true, moved = 0, invalid = 0, drift = 0, anchor, seen = false
        const home = { ...boss.position }
        for (let i = 0; i < 30; i++) {
          tick(); brain.update([player], [], time, delta)
          dormant &&= !brain.warningActive && distance(home, boss.position) < 1
        }
        boss.body.enable = true
        for (let i = 0; i < 640; i++) {
          tick(); brain.update([player], [], time, delta)
          moved = Math.max(moved, distance(home, boss.position))
          if (!canOccupy(boss.position, boss.hitRadius, open)) invalid++
          if (brain.warningActive) {
            seen = true
            anchor ??= { ...boss.position }
            drift = Math.max(drift, distance(anchor, boss.position))
          } else anchor = undefined
          player.life = player.maxLife
        }
        brain.destroy()
        boss.body.reset(200, 240); boss.blockPlayers([player])
        for (let i = 0; i < 60; i++) { player.body.reset(240, 240); tick() }
        const contactDrift = distance(boss.position, { x: 200, y: 240 })
        const map = dungeonMap('prehistoria-fase-' + phase)
        const pack = map.encounters.find(p => p.boss?.appearance === id)
        if (!pack) throw new Error('Fase incorrecta para ' + id)
        const state = startDungeon(map, 1, 'preh-jefe-movil')
        const zone = map.zones.findIndex(region => region.id === pack.zone)
        state.checkpoint = zone
        state.players = dungeonParty(map.zones[zone].checkpoint, 1)
        state.cleared = [...new Set([...map.zones.slice(0, zone).flatMap(z => z.required), ...(pack.requires ?? [])])]
        const collision = dungeonCollision(map.geometry, dungeonWalls(map))
        const place = [[72,0],[-72,0],[0,72],[0,-72]].map(([x,y])=>({x:pack.position.x+x,y:pack.position.y+y}))
          .find(at => canOccupy(at, boss.hitRadius, collision) && clearPath(pack.position, at, boss.hitRadius, collision))
        if (!place) throw new Error('Sin espacio para prueba de guardado de ' + id)
        state.active = [{ id:pack.id, enemies: [
          { ...place, life: ENEMY_LIFE/2, archetype: pack.boss.archetype },
          ...pack.enemies.map(archetype => ({ ...pack.position, life: 0, archetype })) ] }]
        const save = parseDungeon(JSON.parse(JSON.stringify(state)), 1)
        if (!save) throw new Error('Guardado rechazado para ' + id)
        const recovery = new Dungeon(scene, map, save).active.find(p => p.pack.id === pack.id).enemies[0]
        cases.push({ id, wall, dormant, moved, invalid, drift, seen, contactDrift,
          reloaded: distance(place, recovery.position), life: recovery.life / recovery.maxLife })
      } finally { game.destroy(true); tick() }
    }
  }
  return cases
}
