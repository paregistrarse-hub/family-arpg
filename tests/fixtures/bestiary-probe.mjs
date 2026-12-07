import Phaser from 'phaser'
import { FOREST_ENEMY_NAMES, FOREST_EFFECTS, FOREST_POSES, forestProfile } from '../../src/content/forest-enemies.ts'
import { ENEMY_LIFE, ENEMY_RADIUS } from '../../src/game/arena.ts'
import { Enemy } from '../../src/game/enemy.ts'
import { EnemyAI } from '../../src/game/enemy-ai.ts'
import { Guardian } from '../../src/game/guardian.ts'
import { Player } from '../../src/game/player.ts'
import { EnemyEffects, EnemyResources, EnemyView } from '../../src/graphics/enemy-art.ts'

async function saveBestiarySheet(scene, resources, render, save) {
  const views = []
  const marks = scene.add.graphics().setDepth(6).lineStyle(1, 0x7dffed, 0.6)
  const names = Object.entries(FOREST_ENEMY_NAMES)
  const labels = names.map(([, title], column) => scene.add.text(160 * column + 80, 3, title, { fontSize: '13px' }).setOrigin(0.5, 0))
  for (const [column, [id]] of names.entries()) {
    for (const [row, pose] of FOREST_POSES.entries()) {
      const position = { x: 160 * column + 80, y: 120 * row + 97 }
      const view = new EnemyView(scene, resources, id)
      if (!view.draw(position, pose, 500, column % 2 ? -1 : 1, false)) throw new Error(`Clip ausente: ${id}/${pose}`)
      marks.strokeCircle(position.x, position.y, ENEMY_RADIUS)
      views.push(view)
    }
  }
  render()
  await save('bestiario-bosque.png', scene.game.canvas.toDataURL())
  for (const view of views) view.destroy()
  for (const label of labels) label.destroy()
  marks.destroy()
}

export async function exerciseBestiary(save) {
  const scene = new Phaser.Scene('bestiary')
  const resources = new EnemyResources(scene)
  scene.preload = () => resources.preload(Object.keys(FOREST_ENEMY_NAMES), true)
  const ready = new Promise(resolve => { scene.create = resolve })
  const game = new Phaser.Game({ type: Phaser.CANVAS, banner: false, scene: [scene], width: 960, height: 480, backgroundColor: '#1b2b31',
    physics: { default: 'arcade' }, input: { keyboard: false, mouse: false, touch: false } })
  const delta = 1000 / 60
  let clock = 0
  const frame = () => game.headlessStep(clock += delta, delta)
  try {
    await ready
    game.loop.sleep()
    if (save) await saveBestiarySheet(scene, resources, () => game.step(clock += delta, delta), save)
    const collision = { width: 960, height: 480, cellSize: 30, obstacles: [], revision: 0 }
    const actor = (archetype, x, y = 250, boss) => {
      const enemy = new Enemy(scene, { x, y, life: ENEMY_LIFE, archetype }, 1, false, undefined, boss, collision,
        forestProfile(archetype, boss), resources)
      enemy.body.reset(x, y)
      return enemy
    }
    const hero = (x, y = 250) => {
      const player = new Player(scene, { x, y, life: 100, mana: 100, heading: 0 }, 0xaaffff, 1)
      player.body.reset(x, y)
      return player
    }
    const frames = game.textures.getTextureKeys().filter(key => key.startsWith('forest-enemy-'))
      .map(key => game.textures.get(key).getFrameNames().length)
    const events = []
    const effects = new EnemyEffects(scene, resources)
    const play = effects.play.bind(effects)
    effects.play = (id, point, time, options) => {
      const visible = play(id, point, time, options)
      events.push({ id, point: { ...point }, time, end: options?.end, visible })
      return visible
    }
    const director = () => new EnemyAI(scene, at => actor('basic', at.x, at.y), 1, () => {}, collision, effects)
    const first = hero(470)
    const behind = hero(530)
    const shooter = actor('shooter', 350)
    let ai = director()
    ai.update([shooter], [first, behind], [], 0, delta)
    const shotTell = ai.states.get(shooter).intent.kind === 'projectile'
    ai.update([shooter], [first, behind], [], 520, delta)
    const beforeFlight = first.life
    const visibleShot = ai.projectiles.length === 1
    for (let time = 540; time <= 1000; time += 20) ai.update([shooter], [first, behind], [], time, 20)
    const shot = { shotTell, visibleShot, beforeFlight, hit: first.life, behind: behind.life }

    const behindWall = hero(470)
    ai = director()
    ai.update([shooter], [behindWall], [], 0, delta)
    ai.update([shooter], [behindWall], [], 520, delta)
    collision.obstacles = [{ x: 405, y: 250, width: 12, height: 90 }]
    collision.revision++
    for (let time = 540; time <= 1000; time += 20) ai.update([shooter], [behindWall], [], time, 20)
    const blockedProjectile = behindWall.life === 100 && ai.projectiles.length === 0
    collision.obstacles = []
    collision.revision++
    shooter.destroy()

    const shaman = actor('healer', 480)
    const shaman2 = actor('healer', 490, 270)
    const ally = actor('basic', 410)
    ally.life = 15
    const foe = hero(605)
    const support = director()
    const pack = [shaman, shaman2, ally]
    support.update(pack, [foe], [], 1000, delta)
    const beforeHeal = events.length
    support.update(pack, [foe], [], 1660, delta)
    const healing = events.slice(beforeHeal).some(event => event.id === 'shaman-heal' && event.point.x === ally.position.x && event.visible)
    const healedLife = ally.life
    let maxSummons = 0
    let maxByOwner = 0
    for (let time = 1680; time < 17400; time += 20) {
      foe.life = 100
      support.update(pack, [foe], [], time, 20)
      maxSummons = Math.max(maxSummons, support.reinforcements.length)
      for (const owner of [shaman, shaman2]) {
        maxByOwner = Math.max(maxByOwner, support.reinforcements.filter(enemy => support.owners.get(enemy) === owner).length)
      }
      effects.update(time)
    }

    const tank = actor('tank', 300, 180)
    const tankTarget = hero(418, 180)
    const charger = director()
    charger.update([tank], [tankTarget], [], 18000, delta)
    const chargeWarned = charger.states.get(tank).intent.kind === 'charge' && !events.some(event => event.id === 'ent-charge')
    charger.update([tank], [tankTarget], [], 18940, delta)
    const chargeEffect = events.some(event => event.id === 'ent-charge' && event.time === 18940 && event.end.x > event.point.x)
    for (let time = 18960; time < 19600; time += 20) { charger.update([tank], [tankTarget], [], time, delta); frame() }
    const tankHit = tankTarget.life < 100
    const tankClose = hero(tank.position.x + 30, 180)
    charger.update([tank], [tankClose], [], 20700, delta)
    const tankMelee = charger.states.get(tank).intent?.kind === 'area'

    const spider = actor('charger', 300, 100, 'spider')
    const spiderTarget = hero(398, 100)
    const spiderAI = director()
    for (let time = 21000; time < 22600; time += 20) { spiderAI.update([spider], [spiderTarget], [], time, delta); frame() }
    const spiderImpact = events.some(event => event.id === 'spider-impact' && event.point.x === spiderTarget.position.x)

    const guardian = actor('tank', 600, 100, 'guardian')
    const boss = new Guardian(scene, guardian, 1, collision, 1, effects)
    const bossTarget = hero(655, 100)
    boss.update([bossTarget], [], 23000, delta)
    const bossWarning = boss.tell
    const beforePulse = events.length
    boss.update([bossTarget], [], 24260, delta)
    const pulseResolved = events.slice(beforePulse).some(event => event.id === 'guardian-pulse' && event.point.x === guardian.position.x)
    guardian.life = guardian.maxLife * 0.4
    for (let time = 24280; time <= 31500; time += 20) {
      bossTarget.life = 100
      boss.update([bossTarget], [], time, delta)
      frame()
      effects.update(time)
    }

    const wolf = actor('basic', 700, 300)
    wolf.anticipate({ x: 610, y: 300 }, 32000, 620)
    wolf.render(32310, delta)
    const strike = { frame: wolf.art.frame, west: wolf.art.facingWest, radius: wolf.body.radius }
    wolf.hit(wolf.life, 32320)
    wolf.render(32320, delta)
    wolf.render(33520, delta)
    const death = { last: wolf.art.frame, bodyEnabled: wolf.body.enable, finished: wolf.deathFinished(34000) }
    effects.update(35000)
    return { frames, shot, blockedProjectile, healing, healedLife, maxSummons, maxByOwner, chargeWarned, chargeEffect, tankHit,
      tankMelee, spiderImpact, bossWarning, pulseResolved, phase: boss.phase,
      effects: [...new Set(events.filter(event => event.visible).map(event => event.id))].sort(),
      rawMetadata: game.cache.json.getKeys(), pool: effects.pool.length, activeEffects: effects.active.length,
      strike, collisionRadius: ENEMY_RADIUS, death, declaredEffects: Object.values(FOREST_EFFECTS).flat().length }
  } finally {
    game.destroy(true)
    frame()
  }
}
