import Phaser from 'phaser'
import { preloadPlanetPilot } from '../../src/graphics/planet-pilot.ts'
import { dungeonMap } from '../../src/content/maps/index.ts'
import { SKILLS } from '../../src/content/skills.ts'
import { aim, distance } from '../../src/domain/combat.ts'
import { dungeonWalls, parseDungeon, startDungeon } from '../../src/domain/dungeon.ts'
import { dungeonCollision } from '../../src/domain/map-geometry.ts'
import { dungeonWildlife } from '../../src/domain/wildlife.ts'
import { ENEMY_LIFE, canOccupy, clearPath } from '../../src/game/arena.ts'
import { Dungeon } from '../../src/game/dungeon.ts'
import { Enemy } from '../../src/game/enemy.ts'
import { Player } from '../../src/game/player.ts'
import { Skills } from '../../src/game/skills.ts'
import { Wildlife } from '../../src/game/wildlife.ts'
import { createForestHud } from '../../src/ui/forest-hud.ts'
import '../../src/style.css'

const hero = role => ({ id: role, name: role, role, species: 'panda', color: '#67edbc',
  skills: {}, equipment: {}, attributes: {}, progression: { level: 8, xp: 0, points: 14 } })

async function probe(action, key, preload) {
  const scene = new Phaser.Scene(key)
  if (preload) scene.preload = () => preload(scene)
  const ready = new Promise(resolve => { scene.create = resolve })
  const game = new Phaser.Game({ type: Phaser.CANVAS, banner: false, scene: [scene], width: 960, height: 480,
    physics: { default: 'arcade' }, input: { keyboard: false, mouse: false, touch: false } })
  let now = 0
  const tick = (delta = 1000 / 60) => { game.headlessStep(now += delta, delta); return now }
  try {
    await ready
    game.loop.sleep()
    return action(scene, tick)
  } finally { game.destroy(true); tick() }
}

export function exerciseRangedPrecision() {
  return probe((scene, tick) => {
    const results = {}
    const open = { width: 960, height: 480, obstacles: [], cellSize: 64 }
    for (const kind of ['archer', 'mage', 'summoner', 'double-arrow']) {
      const role = kind === 'double-arrow' ? 'archer' : kind
      const trials = []
      for (const mode of ['moving', 'dodging', 'wall']) {
        const character = hero(role)
        if (kind === 'double-arrow') character.skills.basic = kind
        const player = new Player(scene, { x: 120, y: 170, life: 100, mana: 100, heading: 0 }, 0xaaffff, 1, character)
        const target = new Enemy(scene, { x: 265, y: 170, life: ENEMY_LIFE }, 9)
        const map = mode === 'wall' ? { ...open, obstacles: [{ x: 208, y: 170, width: 22, height: 130 }] } : open
        target.body.setVelocity(0, 170)
        let hits = 0
        const skills = new Skills(scene, () => undefined, () => {}, () => false, () => true, undefined, () => hits++, map)
        const start = tick()
        if (!skills.attack(player, [target], 'basic', start)) throw new Error('Ataque de precisión rechazado')
        for (let frame = 0; frame < 42; frame++) {
          if (mode === 'dodging' && frame === 1) target.body.setVelocity(0, -235)
          skills.update([target], tick(), 1000 / 60)
        }
        trials.push(hits)
        target.destroy()
        player.sprite.destroy()
      }
      results[kind] = trials
    }
    return results
  }, 'ranged-091')
}

export async function exerciseWildlife() {
  const results = []
  for (const id of ['bosque-fase-3', 'agua-fase-1']) results.push(await probe((scene, tick) => {
    const map = dungeonMap(id)
    const state = startDungeon(map, 1, 'fauna-prueba')
    const spec = dungeonWildlife(map, state.run).find(actor => actor.zone === 0)
    const world = dungeonCollision(map.geometry, dungeonWalls(map))
    scene.physics.world.setBounds(0, 0, world.width, world.height)
    const walls = scene.physics.add.staticGroup()
    const wildlife = new Wildlife(scene, map, state, world, walls)
    const entry = wildlife.residents.find(member => member.id === spec.id)
    const camera = scene.cameras.main
    camera.centerOn(spec.home.x, spec.home.y)
    wildlife.update([], 0, 0)
    const appearedOnScreen = !!entry.actor
    camera.centerOn(spec.home.x - 600, spec.home.y)
    wildlife.update([], 0, 200)
    if (!entry.actor) throw new Error(id + ' no se precargó la fauna')
    const initial = { ...entry.actor.position }
    for (let frame = 0; frame < 10; frame++) tick()
    const patrolled = distance(initial, entry.actor.position) > 0
    const player = new Player(scene, { ...entry.actor.position, life: 100, mana: 100, heading: 0 }, 0x54f3a5, 1, hero('warrior'))
    wildlife.update([player], 0, 400)
    const engaged = wildlife.enemies.includes(entry.actor)
    entry.actor.hit(entry.actor.life, 450)
    const fallen = wildlife.collectDefeats()
    const recovered = new Wildlife(scene, map, state, world, walls)
    return { appearedOnScreen, patrolled, engaged, fallen: fallen.length, deaths: state.wildDefeats,
      restored: recovered.residents.some(member => member.id === spec.id) }
  }, id))
  return results
}

export async function exerciseBosses() {
  document.body.insertAdjacentHTML('afterbegin', `
    <div id="forest-boss" class="forest-boss" hidden>
      <span id="forest-boss-name"></span>
      <div id="forest-boss-life" role="progressbar"><span></span></div>
      <span id="forest-boss-tell"></span>
    </div>
    <div id="forest-objective"></div><div id="forest-results"></div><div id="forest-results-summary"></div>
    <ol id="result-route"></ol><table><tbody id="forest-results-players"></tbody><tbody id="forest-results-party"></tbody></table>
  `)
  const track = document.querySelector('#forest-boss-life')
  const entries = [
    ['bosque-fase-4', 1], ['bosque-fase-5-veteran', 2], ['agua-fase-3-heroic', 3],
    ['agua-fase-4-legendary', 2], ['agua-fase-5', 3],
  ]
  const results = []
  for (const [mapId, count] of entries) results.push(await probe((scene, tick) => {
    const map = dungeonMap(mapId)
    const boss = map.encounters.find(pack => pack.boss)
    const zone = map.zones.findIndex(region => region.id === boss.zone)
    const state = startDungeon(map, count, 'rescate-prueba')
    state.checkpoint = zone
    state.cleared = map.zones.slice(0, zone).flatMap(entry => [...entry.required])
    const dungeon = new Dungeon(scene, map, state)
    scene.physics.world.setBounds(0, 0, dungeon.collision.width, dungeon.collision.height)
    const near = [-1, 1].flatMap(sign => [0, Math.PI / 2].map(angle => ({
      x: boss.position.x + Math.cos(angle) * 142 * sign,
      y: boss.position.y + Math.sin(angle) * 142 * sign,
    }))).find(point => canOccupy(point, 21, dungeon.collision) && clearPath(point, boss.position, 0, dungeon.collision))
    if (!near) throw new Error(mapId + ' sin posición de prueba')
    const players = Array.from({ length: count }, (_, index) =>
      new Player(scene, { ...(index ? map.zones[zone].checkpoint : near), life: 100, mana: 100, heading: 0 }, 0x54f3a5, index + 1, hero('warrior')))
    const hud = createForestHud(players.map(() => 'Prueba'))
    dungeon.camera(players, 0, true)
    dungeon.beforeCombat(players, [], 200)
    const pending = dungeon.active.some(entry => entry.pack === boss) || dungeon.residents.has(boss.id)
    dungeon.state.cleared.push(...boss.requires.filter(id => !dungeon.state.cleared.includes(id)))
    dungeon.beforeCombat(players, [], 400)
    dungeon.beforeCombat(players, [], 600)
    const actor = dungeon.active.find(entry => entry.pack === boss)?.enemies[0]
    if (!actor) throw new Error(mapId + ' no se activó')
    const show = () => {
      hud({ phase: 'playing', dungeon: dungeon.view(players, tick(), false) })
      return Number(track.style.getPropertyValue('--boss-health'))
    }
    const full = show()
    actor.hit(actor.maxLife * .37, tick())
    const part = show()
    actor.life = actor.maxLife * .81
    const healed = show()
    let separation
    if (boss.boss.appearance === 'kraken') {
      const player = players[0]
      const start = distance(player.position, actor.position)
      let closest = Infinity
      for (let i = 0; i < 80; i++) {
        const angle = Math.atan2(actor.position.y - player.position.y, actor.position.x - player.position.x)
        player.body.setVelocity(Math.cos(angle) * 160, Math.sin(angle) * 160)
        tick()
        closest = Math.min(closest, distance(player.position, actor.position))
      }
      separation = { start, closest, radius: actor.hitRadius }
    }
    actor.hit(actor.life, tick())
    const empty = show()
    return { mapId, count, pending, full, part, healed, empty, separation }
  }, mapId))
  return results
}

export function exerciseLongRange() {
  return probe((scene, tick) => {
    const open = { width: 960, height: 480, obstacles: [], cellSize: 64 }
    const results = {}
    for (const [role, skillsForRole] of Object.entries(SKILLS)) {
      for (const skill of skillsForRole.filter(skill => skill.shape === 'bolt')) {
        const trials = []
        for (const mode of ['distant', 'outside', 'wall', 'free']) {
          const character = hero(role)
          character.progression = { level: 50, xp: 0, points: 98 }
          character.skills[skill.kind] = skill.id
          const origin = { x: 120, y: 170 }
          const player = new Player(scene, { ...origin, life: 100, mana: 100, heading: 0 }, 0xaaffff, 1, character)
          player.body.reset(origin.x, origin.y)
          const target = new Enemy(scene, { x: origin.x + skill.range + (mode === 'outside' ? 100 : -45),
            y: origin.y + (mode === 'distant' ? 38 : 0), life: ENEMY_LIFE }, 30)
          const map = mode === 'wall' ? { ...open, obstacles: [{ x: 270, y: 170, width: 22, height: 220 }] } : open
          const enemies = mode === 'free' ? [] : [target]
          let hits = 0
          const engine = new Skills(scene, () => undefined, () => {}, () => false, () => true, undefined, () => hits++, map)
          if (!engine.attack(player, enemies, skill.kind, tick())) throw new Error('Ataque rechazado: ' + skill.id)
          const totalFrames = Math.ceil(skill.range / skill.speed * 60) + 10
          const mid = Math.floor(totalFrames / 3)
          let aliveMid = false
          for (let frame = 0; frame < totalFrames; frame++) {
            engine.update(enemies, tick(), 1000 / 60)
            if (frame === mid) aliveMid = engine.activeEntities > 0
          }
          trials.push({ hit: hits > 0, aliveMid, expired: engine.activeEntities === 0 })
          target.destroy()
          player.sprite.destroy()
        }
        results[skill.id] = trials
      }
    }
    return results
  }, 'long-range-091')
}

// Camera preloading can create a resident before the combat update activates it.
export function exerciseDormantBossTarget(mapId = 'desierto-fase-5') {
  const map = dungeonMap(mapId)
  return probe((scene, tick) => {
    const boss = map.encounters.find(pack => pack.boss)
    const zone = map.zones.findIndex(region => region.id === boss.zone)
    const state = startDungeon(map, 1, 'boss-target-probe')
    state.checkpoint = zone
    state.cleared = [...new Set([...map.zones.slice(0, zone).flatMap(entry => entry.required), ...(boss.requires ?? [])])]
    const dungeon = new Dungeon(scene, map, state)
    scene.physics.world.setBounds(0, 0, dungeon.collision.width, dungeon.collision.height)
    const points = Array.from({ length: 16 }, (_, index) => {
      const angle = index * Math.PI / 8
      return Object.fromEntries([245, 395].map(range => [range, {
        x: boss.position.x + Math.cos(angle) * range, y: boss.position.y + Math.sin(angle) * range,
      }]))
    }).find(points => Object.values(points).every(point => canOccupy(point, 21, dungeon.collision) &&
      clearPath(point, boss.position, 0, dungeon.collision)))
    if (!points) throw new Error('No hay línea de tiro para el jefe')
    const near = points[245], far = points[395]
    const player = new Player(scene, { ...near, life: 100, mana: 100, heading: 0 }, 0xaaffff, 1, {
      ...hero('archer'), skills: { basic: 'spectral-arrow' }, progression: { level: 40, xp: 0, points: 78 },
    })
    const skills = new Skills(scene, () => undefined, () => {}, () => false, () => true, undefined, undefined, dungeon.collision)
    dungeon.camera([player], 0, true)
    const actor = dungeon.residents.get(boss.id)?.enemies[0]
    if (!actor) throw new Error('La cámara no precargó al jefe')
    const candidates = () => dungeon.enemies.filter(enemy => enemy === actor)
    const lock = () => aim(player.position, player.heading, player.stats.basic.range, candidates(),
      player.stats.basic.halfAngle, dungeon.collision) === actor
    const shoot = (from, headingOffset) => {
      player.body.reset(from.x, from.y)
      player.heading = Math.atan2(actor.position.y - from.y, actor.position.x - from.x) + headingOffset
      const locked = lock()
      let now = tick(1000)
      if (!skills.attack(player, candidates(), 'basic', now)) throw new Error('Disparo rechazado')
      for (let frame = 0; frame < 60; frame++) {
        now = tick()
        skills.update(candidates(), now, 1000 / 60)
      }
      return locked
    }
    const before = actor.life
    const targetedBefore = shoot(far, 0)
    const hitBefore = before - actor.life
    const directHitBefore = actor.hit(10, tick())
    player.body.reset(near.x, near.y)
    dungeon.beforeCombat([player], [], tick())
    if (!dungeon.active.some(pack => pack.pack.id === boss.id)) throw new Error('El jefe no se activó')
    const activeLife = actor.life
    // An angled shot misses the silhouette without the semiautomatic lock.
    const targetedAfter = shoot(far, .38)
    return { targetedBefore, hitBefore, directHitBefore, targetedAfter, hitAfter: activeLife - actor.life }
  }, 'boss-target-probe', scene => preloadPlanetPilot(scene, map))
}

export async function exerciseBossRetaliation() {
  const cases = [
    ['agua-fase-5', 'Golpe de tentáculo'],
    ['desierto-fase-3', 'Impacto de arena'],
    ['desierto-fase-4', 'Derrumbe del hormiguero'],
    ['desierto-fase-5-heroic', 'Maldición'],
  ]
  const results = []
  for (const [mapId, tell] of cases) for (const mode of ['stand', 'dodge', 'cover', 'team']) {
    results.push(await probe((scene, tick) => {
      const map = dungeonMap(mapId)
      const pack = map.encounters.find(entry => entry.boss)
      const zone = map.zones.findIndex(region => region.id === pack.zone)
      const state = startDungeon(map, 1, 'boss-retaliation-probe')
      state.checkpoint = zone
      state.cleared = map.encounters.filter(entry => entry !== pack &&
        map.zones.findIndex(region => region.id === entry.zone) <= zone).map(entry => entry.id)
      const dungeon = new Dungeon(scene, map, state)
      scene.physics.world.setBounds(0, 0, dungeon.collision.width, dungeon.collision.height)
      const start = pack.position
      const at = (axis, range) => ({ x: start.x + axis.x * range, y: start.y + axis.y * range })
      const route = Array.from({ length: 72 }, (_, i) => {
        const angle = i * Math.PI / 36
        const axis = { x: Math.cos(angle), y: Math.sin(angle) }
        const far = at(axis, 462)
        const escape = [-1, 1].map(sign => ({ x: axis.y * sign, y: -axis.x * sign })).find(vector => {
          const end = { x: far.x + 185 * vector.x, y: far.y + 185 * vector.y }
          return canOccupy(end, 18, dungeon.collision) && clearPath(far, end, 16, dungeon.collision)
        })
        return { axis, far, escape }
      }).find(({ far, escape }) => escape && canOccupy(far, 18, dungeon.collision) && clearPath(start, far, 16, dungeon.collision))
      if (!route) throw new Error(mapId + ': no se encontró una ruta de retirada y esquiva')
      const { axis, far, escape } = route
      const player = new Player(scene, { ...far, life: 100, mana: 100, heading: 0 }, 0xaaffff, 1, {
        ...hero('archer'), skills: { basic: 'spectral-arrow' }, progression: { level: 40, xp: 0, points: 78 },
      })
      dungeon.camera([player], 0, true)
      dungeon.beforeCombat([player], [], tick())
      const dormant = !dungeon.active.some(entry => entry.pack === pack) && !dungeon.enemies.some(enemy => enemy.isBoss)
      const near = at(axis, 260)
      player.body.reset(near.x, near.y)
      dungeon.beforeCombat([player], [], tick(200))
      const entry = dungeon.active.find(entry => entry.pack === pack)
      if (!entry?.behavior) throw new Error(mapId + ': no se activó el jefe')
      const actor = entry.enemies[0], behavior = entry.behavior
      const delta = 1000 / 60
      for (let frame = 0; frame < 100 && distance(player.position, start) < 460; frame++) {
        player.move({ ...axis, basic: false, special: false, interact: false }, delta, tick())
      }
      player.body.stop()
      let now = tick()
      const distanceFromBoss = distance(player.position, actor.position)
      behavior.update([player], [], now, delta)
      const quietBefore = !behavior.tell
      // Isolate the ranged retaliation from voluntary pursuit during projectile flight.
      // Actual movement is covered by exerciseMobileDesertBosses below.
      actor.body.stop()
      const before = actor.life
      player.heading = Math.atan2(actor.position.y - player.position.y, actor.position.x - player.position.x)
      const skills = new Skills(scene, () => undefined, () => {}, () => false, () => true, undefined, undefined, dungeon.collision)
      skills.attack(player, [actor], 'basic', now)
      for (let frame = 0; frame < 60 && actor.life === before; frame++) {
        now = tick()
        skills.update([actor], now, delta)
      }
      // In cover, a hit already landed but a wall now blocks sight. Keep the
      // actual arena ray test; a temporary obstacle isolates this edge case.
      if (mode === 'cover') {
        const middle = at(axis, 340)
        dungeon.collision.obstacles = [...dungeon.collision.obstacles, { x: middle.x - 18, y: middle.y - 18, width: 36, height: 36 }]
      }
      const party = [player]
      if (mode === 'team') party.push(new Player(scene, {
        ...near, life: 100, mana: 100, heading: 0,
      }, 0xaaffff, 2, hero('warrior')))
      behavior.update(party, [], now, delta)
      const warning = behavior.tell
      const life = player.life
      let duringWarning = 0, firstExchange = 0
      for (let frame = 0; frame < 300; frame++) {
        now = tick()
        if (mode === 'dodge' && distance(player.position, far) < 167) {
          player.move({ ...escape, basic: false, special: false, interact: false }, delta, now)
        } else player.body.stop()
        behavior.update(party, [], now, delta)
        if (frame < 55) duringWarning = life - player.life
        if (frame < 120) firstExchange = life - player.life
      }
      return { mapId, mode, tell, warning, dormant, quietBefore, distanceFromBoss,
        landed: before - actor.life, duringWarning, firstExchange, damage: life - player.life, later: behavior.tell }
    }, mapId + mode))
  }
  return results
}

export async function exerciseMobileDesertBosses() {
  const { DesertBoss } = await import('../../src/game/desert-boss.ts')
  const results = []
  for (const [body, strategy] of [['temple-guardian', 'desert-guardian'], ['ant-queen', 'desert-queen'], ['eternal-pharaoh', 'desert-pharaoh']]) {
    for (const blocked of [false, true]) results.push(await probe((scene, tick) => {
      const delta = 1000 / 60
      const map = { width: 960, height: 480, cellSize: 30, revision: 0,
        obstacles: blocked ? [{ x: 480, y: 240, width: 32, height: 480 }] : [] }
      const walls = scene.physics.add.staticGroup()
      const actor = new Enemy(scene, { x: 180, y: 240, life: ENEMY_LIFE }, 10, false, undefined, body, map)
      const player = new Player(scene, { x: 740, y: 240, life: 100, mana: 100, heading: 0 }, 0xaaffff, 1)
      const behavior = new DesertBoss(scene, actor, strategy, 1, map, 1, walls)
      const origin = { ...actor.position }
      actor.body.enable = false
      for (let i = 0; i < 30; i++) behavior.update([player], [], tick(), delta)
      const dormant = distance(origin, actor.position) < 1 && !behavior.tell
      actor.body.enable = true
      let moved = 0, invalid = 0, warningDrift = 0, warningOrigin, seen = false
      for (let i = 0; i < 600; i++) {
        const time = tick()
        behavior.update([player], [], time, delta)
        moved = Math.max(moved, distance(origin, actor.position))
        if (!canOccupy(actor.position, actor.hitRadius, map)) invalid++
        if (behavior.tell) {
          seen = true
          warningOrigin ??= { ...actor.position }
          warningDrift = Math.max(warningDrift, distance(warningOrigin, actor.position))
        } else warningOrigin = undefined
        player.life = player.maxLife
      }
      behavior.destroy()
      // Phaser circle collisions used to push the boss even with immovable=true.
      // Keep pressure on the boss near a wall, as three heroes can do in combat.
      actor.body.reset(200, 240)
      actor.blockPlayers([player])
      for (let frame = 0; frame < 60; frame++) {
        player.body.reset(240, 240)
        tick()
      }
      const contactDrift = distance(actor.position, { x: 200, y: 240 })
      const heroSeparation = distance(actor.position, player.position)
      const mapId = body === 'temple-guardian' ? 'desierto-fase-3' : body === 'ant-queen' ? 'desierto-fase-4' : 'desierto-fase-5'
      const expedition = dungeonMap(mapId)
      const bossPack = expedition.encounters.find(pack => pack.boss?.appearance === body)
      const state = startDungeon(expedition, 1, 'reanudacion-jefe-movil')
      state.checkpoint = 2
      state.cleared = [...new Set([...expedition.zones.slice(0, 2).flatMap(zone => zone.required), ...bossPack.requires])]
      const geometry = dungeonCollision(expedition.geometry, dungeonWalls(expedition))
      const movedTo = [{ x: 72, y: 0 }, { x: -72, y: 0 }, { x: 0, y: 72 }, { x: 0, y: -72 }]
        .map(offset => ({ x: bossPack.position.x + offset.x, y: bossPack.position.y + offset.y }))
        .find(point => canOccupy(point, actor.hitRadius, geometry) && clearPath(bossPack.position, point, actor.hitRadius, geometry))
      if (!movedTo) throw new Error(mapId + ' sin ruta para guardar el desplazamiento')
      state.active = [{ id: bossPack.id, enemies: [
        { ...movedTo, life: ENEMY_LIFE / 2, archetype: bossPack.boss.archetype },
        ...bossPack.enemies.map(archetype => ({ ...bossPack.position, life: 0, archetype })),
      ] }]
      const saved = parseDungeon(JSON.parse(JSON.stringify(state)), 1)
      if (!saved) throw new Error(mapId + ' rechazó la posición guardada del minijefe')
      const restored = new Dungeon(scene, expedition, saved).active.find(entry => entry.pack.id === bossPack.id).enemies[0]
      return { body, blocked, dormant, moved, invalid, warningDrift, seen, contactDrift, heroSeparation,
        restoredDistance: distance(restored.position, movedTo), restoredLife: restored.life / restored.maxLife }
    }, body + '-' + blocked))
  }
  return results
}

export async function exerciseMobileCandyBosses() {
  const { CandyBoss } = await import('../../src/game/candy-boss.ts')
  const results=[]
  for(const id of ['chocolate-golem-molten','chocolate-golem-caramel','nightmare-king']){
    for(const blocked of [false,true])results.push(await probe((scene,tick)=>{
      const delta=1000/60
      const map={width:960,height:480,cellSize:30,revision:0,
        obstacles:blocked?[{x:480,y:240,width:32,height:480}]:[]}
      const actor=new Enemy(scene,{x:180,y:240,life:ENEMY_LIFE},10,false,undefined,id,map)
      const player=new Player(scene,{x:740,y:240,life:100,mana:100,heading:0},0xaaffff,1)
      const behavior=new CandyBoss(scene,actor,id,1,map,()=>{},()=>{})
      const origin={...actor.position}
      actor.body.enable=false
      for(let i=0;i<30;i++)behavior.update([player],[],tick(),delta)
      const dormant=distance(origin,actor.position)<1&&!behavior.tell
      actor.body.enable=true
      let moved=0,invalid=0,warningDrift=0,warningOrigin,seen=false
      for(let i=0;i<720;i++){
        behavior.update([player],[],tick(),delta)
        moved=Math.max(moved,distance(origin,actor.position))
        if(!canOccupy(actor.position,actor.hitRadius,map))invalid++
        if(behavior.tell){
          seen=true;warningOrigin??={...actor.position}
          warningDrift=Math.max(warningDrift,distance(warningOrigin,actor.position))
        }else warningOrigin=undefined
        player.life=player.maxLife
      }
      behavior.destroy()
      actor.body.reset(200, 240); actor.blockPlayers([player])
      for (let frame=0;frame<60;frame++) { player.body.reset(240,240); tick() }
      const contactDrift = distance(actor.position, { x: 200, y: 240 })
      const phase = id === 'chocolate-golem-molten' ? 2 : id === 'chocolate-golem-caramel' ? 4 : 5
      const expedition = dungeonMap('dulces-fase-' + phase)
      const pack = expedition.encounters.find(p=>p.boss?.appearance===id)
      const zone = expedition.zones.findIndex(z=>z.id===pack.zone)
      const state = startDungeon(expedition, 1, 'dulces-jefe-movil')
      state.checkpoint = zone
      state.cleared = [...new Set([...expedition.zones.slice(0,zone).flatMap(z=>z.required),...(pack.requires??[])])]
      const geometry = dungeonCollision(expedition.geometry,dungeonWalls(expedition))
      const movedTo = [[85,0],[-85,0],[0,85],[0,-85]].map(([x,y])=>({x:pack.position.x+x,y:pack.position.y+y}))
        .find(at=>canOccupy(at,actor.hitRadius,geometry)&&clearPath(pack.position,at,actor.hitRadius,geometry))
      if (!movedTo) throw Error('Sin posición de prueba para ' + id)
      state.active = [{ id:pack.id, enemies: [
        { ...movedTo, life:ENEMY_LIFE/2, archetype:pack.boss.archetype },
        ...pack.enemies.map(archetype=>({ ...pack.position, life:0, archetype })) ] }]
      const save = parseDungeon(JSON.parse(JSON.stringify(state)),1)
      if (!save) throw Error('Guardado rechazado para ' + id)
      const recovered = new Dungeon(scene,expedition,save).active.find(p=>p.pack.id===pack.id).enemies[0]
      return {id,blocked,dormant,moved,invalid,warningDrift,seen,contactDrift,
        reloadDrift:distance(recovered.position,movedTo),health:recovered.life/recovered.maxLife}
    },id+'-'+blocked))
  }
  return results
}

export async function exerciseMobileWaterBosses(){
  const {WaterBoss}=await import('../../src/game/water-boss.ts')
  const results=[]
  for(const id of ['crab-captain','shark','kraken'])for(const blocked of [false,true]){
    results.push(await probe((scene,tick)=>{
      const delta=1000/60
      const map={width:960,height:480,cellSize:30,revision:0,
        obstacles:blocked?[{x:420,y:240,width:32,height:480}]:[]}
      const actor=new Enemy(scene,{x:180,y:240,life:ENEMY_LIFE,archetype:'tank'},10,false,undefined,id,map)
      const player=new Player(scene,{x:id==='kraken'?530:740,y:240,life:100,mana:100,heading:0},0xaaffff,1)
      const behavior=new WaterBoss(scene,actor,id,1,map,1)
      const origin={...actor.position}
      actor.body.enable=false
      for(let i=0;i<30;i++)behavior.update([player],[],tick(),delta)
      const dormant=distance(origin,actor.position)<1&&!behavior.tell
      actor.body.enable=true
      let moved=0,invalid=0,warningDrift=0,warningOrigin,seen=false
      for(let i=0;i<900;i++){
        behavior.update([player],[],tick(),delta)
        moved=Math.max(moved,distance(origin,actor.position))
        if(!canOccupy(actor.position,actor.hitRadius,map))invalid++
        if(behavior.tell&&!behavior.active){
          seen=true;warningOrigin??={...actor.position}
          warningDrift=Math.max(warningDrift,distance(warningOrigin,actor.position))
        }else warningOrigin=undefined
        player.life=player.maxLife
      }
      behavior.destroy()
      return {id,blocked,dormant,moved,invalid,warningDrift,seen}
    },'water-'+id+'-'+blocked))
  }
  return results
}

export async function exerciseWaterChargeContact(){
  const {WaterBoss}=await import('../../src/game/water-boss.ts')
  const rows=[]
  for(const id of ['crab-captain','shark'])rows.push(await probe((scene,tick)=>{
    const delta=1000/60
    const map={width:960,height:480,cellSize:30,revision:0,obstacles:[]}
    const boss=new Enemy(scene,{x:180,y:240,life:ENEMY_LIFE,archetype:'tank'},10,false,undefined,id,map)
    const player=new Player(scene,{x:400,y:240,life:100,mana:100,heading:0},0xaaffff,1)
    const behavior=new WaterBoss(scene,boss,id,1,map,1)
    const initial=player.life
    let premature=false,contact=false,firstHitDistance=null
    for(let i=0;i<100;i++){
      const before=player.life
      behavior.update([player],[],tick(),delta)
      if(player.life<before){
        firstHitDistance??=distance(player.position,boss.position)
        if(firstHitDistance>55)premature=true
        else contact=true
      }
    }
    const damage=initial-player.life
    behavior.destroy()
    return {id,premature,contact,firstHitDistance,damage}
  },'water-charge-'+id))
  return rows
}
