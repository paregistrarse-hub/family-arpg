import Phaser from 'phaser'
import { FOREST_DUNGEON } from '../../src/content/maps/forest.ts'
import { challengeCharacter, challengeDungeon } from '../../src/domain/campaign.ts'
import { dungeonMap } from '../../src/content/maps/index.ts'
import { distance } from '../../src/domain/combat.ts'
import { parseDungeon, startDungeon } from '../../src/domain/dungeon.ts'
import { clearPath } from '../../src/game/arena.ts'
import { ArenaScene } from '../../src/game/arena-scene.ts'
import { Navigation } from '../../src/game/navigation.ts'

export async function exerciseDungeon(party = ['warrior', 'archer'], options = {}) {
  const selected = options.mapId ? dungeonMap(options.mapId) : FOREST_DUNGEON
  const map = options.challenge ? challengeDungeon(selected) : selected
  const roster = options.characters ?? party.map(role => ({
    id: role, name: role, role, species: 'panda', color: '#67edbc', skills: {}, attributes: {}, equipment: {},
    progression: { level: 1, xp: 0, points: 0 },
  }))
  const characters = options.challenge ? roster.map(challengeCharacter) : roster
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
  let maxScroll = 0
  let maxTerrain = 0
  const scene = new ArenaScene({
    characters,
    dungeon: {
      map, inhabited: !options.challenge, state: startDungeon(map, characters.length, 'expedition-probe'), recovered: false,
      save: async snapshot => {
        if (!parseDungeon(snapshot, characters.length)) invalid++
        saved = snapshot
        return true
      },
    },
    commands: () => scene.players.map((player, index) => {
      if (!paths || !focus) return idle
      const origin = player.position
      const collision = scene.dungeon.collision
      // The ranged characters follow the warrior through corners to stay within the shared camera.
      const lead = scene.players.find(member => member.alive) ?? scene.players[0]
      const visibleEnemy = options.normal && scene.enemies.find(enemy => enemy.alive &&
        distance(origin, enemy.position) <= player.stats.basic.range && clearPath(origin, enemy.position, 0, collision))
      const destination = visibleEnemy?.position ?? (lead === player ? focus : lead.position)
      let target = destination
      if (!clearPath(origin, destination, 15, collision)) {
        paths[index].update([destination])
        target = paths[index].waypoint(origin) ?? destination
      }
      const close = distance(origin, destination) < 15
      return { ...idle, x: close ? 0 : target.x - origin.x, y: close ? 0 : target.y - origin.y, basic: true, special: !!options.normal }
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
  const bestiary = () => Object.keys(game.textures.list ?? {}).filter(key => key.startsWith('forest-enemy-')).sort()
  let destroyed = false
  const random = Math.random
  try {
    if (options.normal) {
      let seed = 169
      Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        return seed / 2 ** 32
      }
    }
    for (let attempt = 0; !view && attempt < 1600; attempt++) await wait()
    if (!view) throw new Error('La mazmorra no terminó de cargar')
    game.loop.sleep()

    const sleeping = [...scene.dungeon.residents.values()].flatMap(pack => pack.enemies).filter(enemy => enemy.alive)
    if (sleeping.some(enemy => enemy.body.enable || enemy.collider)) throw new Error('Un residente en reposo ejecuta física')
    const initialResidents = sleeping.length
    const initialTerrain = terrain()
    const initialBestiary = bestiary()
    paths = characters.map(() => new Navigation(scene.dungeon.collision))
    for (let step = 0; step < 30000 && !['victory', 'defeat'].includes(view.phase); step++) {
      const dungeon = scene.dungeon
      checkpoints.add(dungeon.state.checkpoint)
      maxScroll = Math.max(maxScroll, scene.cameras.main.scrollX)
      const warrior = scene.players[0]
      for (const { pack, enemies } of dungeon.active) {
        if (activated.has(pack.id)) continue
        if (enemies.some(enemy => enemy.alive && (!enemy.body.enable || !enemy.collider))) {
          throw new Error('Un enemigo activo perdió sus colisiones')
        }
        activated.add(pack.id)
        if (pack.boss) highestBossLife = Math.max(highestBossLife, enemies[0].maxLife)
        if (options.normal) continue
        // Keep real activation and damage. Shorten fights so the test focuses on the physical route.
        for (const enemy of enemies) {
          enemy.body.reset(warrior.position.x, warrior.position.y)
          enemy.life = 1
        }
      }
      focus = view.dungeon.goal ?? map.zones.at(-1).checkpoint
      tick()
      if (step % 30 === 0 && (scene.load.isLoading() || options.audio && step % 120 === 0)) await wait()
      if (step % 30 === 0) maxTerrain = Math.max(maxTerrain, terrain().length)
    }
    await scene.persist()
    const finalTerrain = terrain()
    const result = { phase: view.phase, initialResidents, snapshot: saved, characters: scene.players.map(player => player.loadout), highestBossLife, checkpoints: [...checkpoints], packs: [...activated],
      visited: saved.seen.length, invalid, xp: view.dungeon.xp, maxScroll,
      finalPosition: { ...scene.players[0].position }, goal: view.dungeon.goal, cleared: saved.cleared,
      party: scene.players.map(player => ({ x: player.position.x, level: player.progression.level })),
      initialTerrain, finalTerrain, maxTerrain, rawArtMetadata: game.cache.json.getKeys(),
      initialBestiary, finalBestiary: bestiary(),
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
    return { ...result, terrainAfterShutdown, bestiaryAfterDestroy: bestiary() }
  } finally {
    Math.random = random
    if (!destroyed) {
      game.destroy(true)
      tick()
    }
  }
}
