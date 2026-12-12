import { DESERT_HAZARDS } from '../../src/content/desert/catalog.ts'
import { desertIdentity } from '../../src/content/desert/rules.ts'
import Phaser from 'phaser'
import { COMBAT } from '../../src/content/combat.ts'
import { FOREST_DUNGEON } from '../../src/content/maps/forest.ts'
import { challengeCharacter, challengeDungeon } from '../../src/domain/campaign.ts'
import { hazardState, insideHazard, waterHazards, waterMotion } from '../../src/content/water/rules.ts'
import { dungeonMap } from '../../src/content/maps/index.ts'
import { distance } from '../../src/domain/combat.ts'
import { DUNGEON, parseDungeon, startDungeon } from '../../src/domain/dungeon.ts'
import { clearPath, canOccupy } from '../../src/game/arena.ts'
import { ArenaScene } from '../../src/game/arena-scene.ts'
import { Navigation } from '../../src/game/navigation.ts'

export async function exerciseDungeon(party = ['warrior', 'archer'], options = {}) {
  const selected = options.map ?? (options.mapId ? dungeonMap(options.mapId) : FOREST_DUNGEON)
  const map = options.challenge ? challengeDungeon(selected, options.star) : selected
  const roster = options.characters ?? party.map(role => ({
    id: role, name: role, role, species: 'panda', color: '#67edbc', skills: {}, attributes: {}, equipment: {},
    progression: { level: 1, xp: 0, points: 0 },
  }))
  const water = map.bestiary === 'water'
  const desert = map.bestiary === 'desert'
  const hazards = waterHazards(map.id)
  const desertHazards = options.challenge && desert ? DESERT_HAZARDS[desertIdentity(map.id).phase] : []
  const characters = options.challenge ? roster.map(member => challengeCharacter(member, options.star)) : roster
  const idle = { x: 0, y: 0, basic: false, special: false, interact: false }
  const checkpoints = new Set([0])
  const activated = new Set()
  let paths
  let view
  let saved
  let highestBossLife = 0
  let invalid = 0
  let time = 0
  let focus
  let chestGoal
  const tells = new Set()
  let maxScroll = 0
  let maxTerrain = 0
  const scene = new ArenaScene({
    characters,
    dungeon: {
      map, inhabited: !options.challenge || water || desert || map.bestiary === 'prehistoric' || options.candyMasteryProbe === true, state: startDungeon(map, characters.length, 'expedition-probe'), recovered: false,
      save: async snapshot => {
        if (!options.map && !parseDungeon(snapshot, characters.length)) invalid++
        saved = snapshot
        return true
      },
    },
    commands: () => scene.players.map((player, index) => {
      if (!paths || !focus) return idle
      const custom = options.driver?.(scene, player, focus, idle)
      if (custom) return custom
      const origin = player.position
      const collision = scene.dungeon.collision
      // The ranged characters follow the warrior through corners to stay within the shared camera.
      const lead = scene.players.find(member => member.alive) ?? scene.players[0]
      if (water) {
        const partner = scene.players.find(member => !member.alive && distance(origin, member.position) <= 68 &&
          clearPath(origin, member.position, 0, collision))
        if (partner && (index === 0 || !lead.alive || lead === player)) return { ...idle, interact: true }
        const boss = scene.dungeon.active.find(pack => pack.behavior?.tell)?.behavior
        const strike = boss?.strike
        if (strike) {
          const { origin: from, end, target, pattern } = strike
          const length = Math.max(1, distance(from, end))
          const dx = (end.x - from.x) / length, dy = (end.y - from.y) / length
          const forward = (origin.x - from.x) * dx + (origin.y - from.y) * dy
          const lateral = (origin.x - from.x) * dy - (origin.y - from.y) * dx
          const distanceToMark = distance(origin, target)
          const line = 'width' in pattern
          if (line ? forward > -15 && forward < length + 15 && Math.abs(lateral) < pattern.width / 2 + 20
            : distanceToMark < pattern.radius + 22) {
            const angle = line ? Math.atan2(-dx, dy) + (lateral < 0 ? Math.PI : 0) :
              Math.atan2(origin.y - target.y, origin.x - target.x)
            for (const turn of [0, Math.PI / 3, -Math.PI / 3, Math.PI]) {
              const x = Math.cos(angle + turn), y = Math.sin(angle + turn)
              const escape = { x: origin.x + 82 * x, y: origin.y + 82 * y }
              if (canOccupy(escape, 15, collision) && clearPath(origin, escape, 12, collision)) return { ...idle, x, y, basic: true }
            }
          }
        }
      }
      if (desertHazards.length) {
        const trap = desertHazards.find(hazard => hazard.damage > 0 && hazardState(hazard, scene.elapsed) !== 'idle' &&
          Math.abs(origin.x - hazard.bounds.x) < hazard.bounds.width / 2 + 28 &&
          Math.abs(origin.y - hazard.bounds.y) < hazard.bounds.height / 2 + 28)
        if (trap) {
          const { x, y, width, height } = trap.bounds
          const escapes = [{ x: x - width / 2 - 35, y: origin.y }, { x: x + width / 2 + 35, y: origin.y },
            { x: origin.x, y: y - height / 2 - 35 }, { x: origin.x, y: y + height / 2 + 35 }]
            .sort((a, b) => distance(origin, a) - distance(origin, b))
          const at = escapes.find(end => canOccupy(end, 15, collision) && clearPath(origin, end, 12, collision))
          const inside = Math.abs(origin.x - x) <= width / 2 + 4 && Math.abs(origin.y - y) <= height / 2 + 4
          if (at && inside) return { ...idle, x: at.x - origin.x, y: at.y - origin.y, basic: true }
        }
      }
      // A ranged target must not pull a follower away from the party or replace the chest route.
      const regroup = (water || desert && options.challenge) && lead !== player && distance(origin, lead.position) > COMBAT.separation * .75
      const collecting = water && !!chestGoal
      const special = !!options.normal && !collecting && !(options.star === 'desierto-dominio' && scene.dungeon.desertBossActive)
      const visibleEnemy = options.normal && !collecting && !regroup && scene.enemies.find(enemy => enemy.alive &&
        distance(origin, enemy.position) <= player.stats.basic.range + enemy.extraReach && clearPath(origin, enemy.position, 0, collision))
      if (chestGoal && distance(origin, chestGoal) <= DUNGEON.interactionRange && clearPath(origin, chestGoal, 0, collision)) {
        return { ...idle, interact: true }
      }
      const destination = regroup ? lead.position : visibleEnemy?.position ??
        (lead === player || water && distance(lead.position, focus) < 280 ? focus : lead.position)
      // Hold medium range once aimed. Outside this band, keep steering or following
      // the leader instead of parking a follower at the edge of the shared camera.
      if (desert && options.challenge && lead !== player && visibleEnemy && player.stats.basic.shape === 'bolt' &&
          distance(origin, destination) > 125 && distance(origin, destination) < 375) {
        const angle = Math.atan2(destination.y - origin.y, destination.x - origin.x)
        if (Math.cos(player.heading - angle) > .98) return { ...idle, basic: true, special }
      }
      let target = destination
      if (!clearPath(origin, destination, 15, collision)) {
        paths[index].update([destination])
        target = paths[index].waypoint(origin) ?? destination
      }
      const close = distance(origin, destination) < 15
      if (water && target !== destination && distance(origin, target) < 7) {
        const centered = { x: Math.round(origin.x / 5) * 5, y: Math.round(origin.y / 5) * 5 }
        const farther = paths[index].waypoint(target)
        if (farther && clearPath(centered, farther, 13, collision)) target = farther
      }
      let x = close ? 0 : target.x - origin.x
      let y = close ? 0 : target.y - origin.y
      if (water && !close) {
        const length = Math.max(1, Math.hypot(x, y))
        const speed = player.stats.speed
        const still = { x: 0, y: 0 }
        const { velocity } = waterMotion(hazards, origin, still, still, scene.elapsed, 1000 / 60, speed)
        x = x * speed / length - velocity.x
        y = y * speed / length - velocity.y
      }
      return { ...idle, x, y, basic: !collecting, special }
    }),
    save: async () => { throw new Error('La mazmorra debe guardar su propia partida') },
  }, current => { view = current })
  const game = new Phaser.Game({
    type: Phaser.CANVAS, banner: false, scene: [scene], width: 960, height: 480,
    physics: { default: 'arcade' }, input: { keyboard: false, mouse: false, touch: false },
  })
  const wait = () => new Promise(resolve => setTimeout(resolve, 5))
  const delta = 1000 / 60
  const tick = () => game.headlessStep(time += delta, delta)
  const terrain = () => Object.keys(game.textures.list).filter(key => key.startsWith(`map-${map.id}-`))
  const bestiary = () => Object.keys(game.textures.list ?? {}).filter(key => key.startsWith((map.bestiary ?? 'forest') + '-enemy-')).sort()
  let destroyed = false
  const random = Math.random
  try {
    if (options.normal) {
      let seed = options.seed ?? 169
      Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 2 ** 32
      }
    }
    for (let attempt = 0; !view && attempt < 1600; attempt++) await wait()
    if (!view) throw new Error('La mazmorra no terminó de cargar')
    game.loop.sleep()

    if (options.inspectScenery) return options.inspectScenery(scene)

    const captures = options.capture ? {} : undefined
    const capture = (name, boss) => {
      if (!captures || Object.hasOwn(captures, name)) return
      const camera = scene.cameras.main
      const scroll = [camera.scrollX, camera.scrollY]
      // Boss activation can occur off-screen. Inspect at the authored spawn
      // before shortening the fight and restore the shared camera immediately.
      if (boss) {
        camera.centerOn(boss.position.x, boss.position.y)
        boss.render(scene.elapsed, 0, true)
      }
      game.renderer.preRender()
      game.scene.render(game.renderer)
      game.renderer.postRender()
      captures[name] = game.canvas.toDataURL('image/png').split(',')[1]
      if (boss) camera.setScroll(...scroll)
    }
    capture('exploracion')

    const sleeping = [...scene.dungeon.residents.values()].flatMap(pack => pack.enemies).filter(enemy => enemy.alive)
    if (sleeping.some(enemy => enemy.body.enable || enemy.collider)) throw new Error('Un residente en reposo ejecuta física')
    const initialResidents = sleeping.length
    const initialTerrain = terrain()
    const initialBestiary = bestiary()
    const gates = options.gateAudit ? [...scene.dungeon.gateViews].map(([index, { art, body }]) => {
      const area = scene.dungeon.gates.get(index)
      const tiles = art.list?.filter(child => child.type === 'Image')
      const vertical = area.height >= area.width
      const fits = art.name === 'prehistoric-gate' ? art.type === 'Graphics' && art.commandBuffer.length > 0 : art.name === 'candy-gate' ? art.type === 'Graphics' && art.commandBuffer.length > 0 &&
          art.rotation === (vertical ? Math.PI / 2 : 0) :
        (tiles?.length ?? 0) > 1 && tiles.every(tile =>
        Math.abs(tile.displayWidth / tile.displayHeight - (art.name === 'planet-gate' ? 1 : .82)) < .001 &&
        Math.abs(tile.x) + (vertical ? tile.displayHeight : tile.displayWidth) / 2 <= area.width / 2 &&
        Math.abs(tile.y) + (vertical ? tile.displayWidth : tile.displayHeight) / 2 <= area.height / 2)
      return { index, area, art, body, fits,
        centered: art.x === area.x && art.y === area.y,
        closed: !canOccupy(area, 5, scene.dungeon.collision) }
    }) : undefined
    const scenery = map.bestiary === 'candy' ? {
      terrain: game.textures.getTextureKeys().filter(key => key.startsWith('candy-scenery-floor-')),
      layouts: game.cache.json.getKeys().filter(key => key.startsWith('candy-scenery-layout-')),
      decor: scene.children.list.filter(node => /^candy-scenery:/.test(node.name) && node.depth > 3.19).map(node => node.name.slice(14)),
      ambient: scene.children.list.filter(node => /^candy-scenery:/.test(node.name) && node.depth === -1.9).map(node => node.name.slice(14)),
    } : undefined
    paths = characters.map(() => new Navigation(scene.dungeon.collision))
    const telemetry = options.metrics && {
      maxLife: scene.players.map(player => player.maxLife), basic: 0, special: 0, combatMs: 0,
      enemies: 0, bosses: {}, activeHazardMs: {}, warningThenClear: {},
    }
    const diagnostic = options.diagnostic ? [] : undefined
    const nestLife = []
    const nests = scene.dungeon.prehistoricNests
    if (options.diagnostic && nests) {
      const update = nests.update.bind(nests)
      nests.update = (...args) => {
        if (nests.active) nestLife[nests.index] = Math.min(nestLife[nests.index] ?? Infinity, nests.active.life)
        return update(...args)
      }
    }
    const warnings = new Set()
    const mobileActors = options.actorAudit ? new Map() : undefined
    if (telemetry) {
      const attack = scene.skills.attack.bind(scene.skills)
      scene.skills.attack = (player, enemies, kind, elapsed) => {
        const executed = attack(player, enemies, kind, elapsed)
        if (executed) telemetry[kind]++
        return executed
      }
    }
    for (let step = 0; step < (options.maxSteps ?? 30000) && !['victory', 'defeat'].includes(view.phase); step++) {
      const dungeon = scene.dungeon
      checkpoints.add(dungeon.state.checkpoint)
      if (diagnostic && step % 300 === 0) diagnostic.push({
        s: Math.round(scene.elapsed/1000),
        players: scene.players.map(p=>[Math.round(p.life),Math.round(p.position.x),Math.round(p.position.y)]),
        boss: dungeon.active.filter(p=>p.behavior).map(p=>[p.pack.id,Math.round(p.enemies[0].life)]),
        active: dungeon.active.flatMap(p=>p.enemies.filter(e=>e.alive)).map(e=>[Math.round(e.life),Math.round(e.position.x),Math.round(e.position.y)]),
        nest: dungeon.prehistoryNestTargets.map(n=>Math.round(n.life)),
        goal: view.dungeon.goal,
      })
      maxScroll = Math.max(maxScroll, scene.cameras.main.scrollX)
      const warrior = scene.players[0]
      if (telemetry) {
        if (dungeon.active.some(pack => pack.enemies.some(enemy => enemy.alive))) telemetry.combatMs += delta
        for (const { pack, enemies } of dungeon.active) if (pack.boss && enemies[0]?.alive) {
          const entry = telemetry.bosses[pack.id] ??= { life: enemies[0].maxLife, activeMs: 0 }
          entry.activeMs += delta
        }
        for (const hazard of hazards) for (const player of scene.players) {
          if (!player.alive) continue
          const state = hazardState(hazard, scene.elapsed)
          const inside = insideHazard(hazard, player.position)
          const key = `${player.number}/${hazard.id}`
          if (state === 'warning' && inside) warnings.add(key)
          if (state === 'idle') warnings.delete(key)
          if (state === 'active' && warnings.delete(key) && !inside) {
            telemetry.warningThenClear[hazard.kind] = (telemetry.warningThenClear[hazard.kind] ?? 0) + 1
          }
          if (state === 'active' && inside) {
            telemetry.activeHazardMs[hazard.kind] = (telemetry.activeHazardMs[hazard.kind] ?? 0) + delta
          }
        }
      }
      for (const { pack, enemies } of dungeon.active) {
        if (mobileActors && pack.boss && enemies[0]?.alive) {
          const at = enemies[0].position, id = pack.boss.appearance
          const record = mobileActors.get(id) ?? { home: { ...at }, traveled: 0 }
          record.traveled = Math.max(record.traveled, distance(record.home, at))
          mobileActors.set(id, record)
        }
        if (activated.has(pack.id)) continue
        if (enemies.some(enemy => enemy.alive && (!enemy.body.enable || !enemy.collider))) {
          throw new Error('Un enemigo activo perdió sus colisiones')
        }
        activated.add(pack.id)
        if (telemetry) telemetry.enemies += enemies.length
        if (pack.boss) highestBossLife = Math.max(highestBossLife, enemies[0].maxLife)
        capture(pack.boss ? 'jefe' : 'combate', pack.boss ? enemies[0] : undefined)
        if (options.normal) continue
        // Keep real activation and damage. Shorten fights so the test focuses on the physical route.
        for (const enemy of enemies) {
          enemy.body.reset(warrior.position.x, warrior.position.y)
          enemy.life = 1
        }
      }
      chestGoal = options.chests ? map.chests.find(chest => !dungeon.state.chests.includes(chest.id) &&
        map.zones.findIndex(zone => zone.id === chest.zone) <= view.dungeon.zone)?.position : undefined
      focus = chestGoal ?? view.dungeon.goal ?? map.zones.at(-1).checkpoint
      if (view.dungeon.boss?.tell) tells.add(view.dungeon.boss.tell)
      tick()
      if (step % 30 === 0 && (scene.load.isLoading() || options.audio && step % 120 === 0)) await wait()
      if (step % 30 === 0) maxTerrain = Math.max(maxTerrain, terrain().length)
    }
    await scene.persist()
    const finalTerrain = terrain()
    const result = { phase: view.phase, initialResidents, telemetry, snapshot: saved, characters: scene.players.map(player => player.loadout), highestBossLife, checkpoints: [...checkpoints], packs: [...activated],
      visited: saved.seen.length, invalid, xp: view.dungeon.xp, maxScroll,
      finalPosition: { ...scene.players[0].position }, goal: view.dungeon.goal, cleared: saved.cleared,
      party: scene.players.map(player => ({ x: player.position.x, level: player.progression.level })),
      initialTerrain, finalTerrain, maxTerrain, rawArtMetadata: game.cache.json.getKeys(),
      initialBestiary, finalBestiary: bestiary(),
      scenery, captures, diagnostic, nestLife,
      bossMovement: mobileActors && Object.fromEntries([...mobileActors].map(([id, row]) => [id, row.traveled])),
      gates: gates?.map(({ index, area, art, body, fits, centered, closed }) => ({ index, fits, centered, closed,
        open: canOccupy(area, 5, scene.dungeon.collision) && !art.scene && !body.scene &&
          (art.name !== 'candy-gate' || scene.children.list.some(node => node.name === 'candy-gate-posts' && node.x === area.x && node.y === area.y)) })),
      inputAtEnd: options.debug ? scene.options.commands() : undefined,
      actualPositions: options.debug ? scene.players.map(player => ({ ...player.position })) : undefined,
      terrainPainted: finalTerrain.every(key => {
        const texture = game.textures.get(key)
        const frame = texture.get('__BASE')
        return frame.width > 0 && frame.height > 0 && frame.source.image.getContext('2d').getImageData(0, 0, 1, 1).data[3] === 255
      }) }
    scene.scene.stop()
    tick()
    const terrainAfterShutdown = terrain()
    game.destroy(true)
    tick()
    destroyed = true
    return { ...result, tells: [...tells], terrainAfterShutdown, bestiaryAfterDestroy: bestiary() }
  } finally {
    Math.random = random
    if (!destroyed) {
      game.destroy(true)
      tick()
    }
  }
}
