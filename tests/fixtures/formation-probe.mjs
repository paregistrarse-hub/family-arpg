import Phaser from 'phaser'
import { FOREST_BESTIARY } from '../../src/content/forest-enemies.ts'
import { distance } from '../../src/domain/combat.ts'
import { ENEMY_LIFE } from '../../src/game/arena.ts'
import { Enemy } from '../../src/game/enemy.ts'
import { EnemyAI } from '../../src/game/enemy-ai.ts'
import { Player } from '../../src/game/player.ts'

export async function exerciseFormation(count) {
  const scene = new Phaser.Scene('formation')
  const ready = new Promise(resolve => { scene.create = resolve })
  const game = new Phaser.Game({ type: Phaser.CANVAS, banner: false, scene: [scene], width: 960, height: 480,
    physics: { default: 'arcade' }, input: { keyboard: false, mouse: false, touch: false } })
  let time = 0
  try {
    await ready
    game.loop.sleep()
    const obstacles = [{ x: 410, y: 82, width: 22, height: 164 }, { x: 410, y: 399, width: 22, height: 162 }]
    const map = { width: 960, height: 480, cellSize: 24, obstacles, revision: 0 }
    const walls = scene.physics.add.staticGroup()
    for (const wall of obstacles) walls.add(scene.add.rectangle(wall.x, wall.y, wall.width, wall.height).setVisible(false))
    const types = ['basic', 'shooter', 'healer', 'basic', 'tank', 'basic', 'shooter', 'basic', 'healer', 'basic', 'shooter', 'basic']
    const enemies = types.map((type, index) => {
      const row = index % 6
      const x = 170 + Math.floor(index / 6) * 125
      const y = 93 + row * 57
      const enemy = new Enemy(scene, { x, y, life: ENEMY_LIFE, archetype: type }, 1, false, undefined, undefined, map, FOREST_BESTIARY[type])
      scene.physics.add.collider(enemy.sprite, walls)
      enemy.body.reset(x, y)
      return enemy
    })
    let damage = 0
    const players = Array.from({ length: count }, (_, index) => {
      const x = 555 + index * 55, y = 240 + (index === 1 ? -100 : index === 2 ? 100 : 0)
      const player = new Player(scene, { x, y, life: 100, mana: 100, heading: Math.PI }, 0xaaffff, index + 1,
        undefined, () => {}, amount => { damage += amount })
      player.body.reset(x, y)
      return player
    })
    const ai = new EnemyAI(scene, () => undefined, 1, () => {}, map, undefined, true)
    const delta = 1000 / 60
    let closePairs = 0, cpu = 0, samples = 0
    for (let frame = 0; frame < 510; frame++) {
      for (const player of players) player.life = player.maxLife
      const start = performance.now()
      ai.update(enemies, players, [], time, delta)
      cpu += performance.now() - start
      game.headlessStep(time += delta, delta)
      if (frame < 330 || frame % 6) continue
      samples++
      for (const [index, enemy] of enemies.entries()) {
        closePairs += enemies.slice(index + 1).filter(other => distance(enemy.position, other.position) < 30).length
      }
    }
    const engaged = Array(count).fill(0)
    const radii = {}
    const sectors = new Set()
    for (const [index, enemy] of enemies.entries()) {
      const distances = players.map(player => distance(player.position, enemy.position))
      const owner = players.indexOf(ai.states.get(enemy)?.target)
      const target = owner < 0 ? distances.indexOf(Math.min(...distances)) : owner
      engaged[target]++
      const role = types[index]
      ;(radii[role] ??= []).push(Math.round(distances[target]))
      if (role === 'basic') {
        const at = players[target].position
        sectors.add(Math.round(Math.atan2(enemy.position.y - at.y, enemy.position.x - at.x) * 4 / Math.PI))
      }
    }
    return { count, closePairs: closePairs / samples, engaged, radii, sectors: sectors.size,
      crossed: enemies.filter(enemy => enemy.position.x > 435).length,
      frontlineCrossed: enemies.filter((enemy, index) => ['basic', 'tank'].includes(types[index]) && enemy.position.x > 435).length,
      damage, cpu: cpu / 510 }
  } finally {
    game.destroy(true)
    game.headlessStep(time + 16, 16)
  }
}
