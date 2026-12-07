import Phaser from 'phaser'
import { FOREST_DUNGEON as map } from '../../src/content/maps/forest.ts'
import { distance } from '../../src/domain/combat.ts'
import { parseDungeon, startDungeon } from '../../src/domain/dungeon.ts'
import { clearPath } from '../../src/game/arena.ts'
import { ArenaScene } from '../../src/game/arena-scene.ts'
import { Navigation } from '../../src/game/navigation.ts'

export async function exerciseDungeon(party = ['warrior', 'archer']) {
  const characters = party.map(role => ({
    id: role, name: role, role, species: 'panda', color: '#67edbc', skills: {}, attributes: {}, equipment: {},
    progression: { level: 1, xp: 0, points: 0 },
  }))
  const idle = { x: 0, y: 0, basic: false, special: false, interact: false }
  const checkpoints = new Set([0])
  const activated = new Set()
  let paths
  let view
  let saved
  let invalid = 0
  let time = 0
  let focus
  let maxScroll = 0
  let maxTerrain = 0
  const scene = new ArenaScene({
    characters,
    dungeon: {
      map, state: startDungeon(map, characters.length, 'expedition-probe'), recovered: false,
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
      const destination = index === 0 ? focus : scene.players[0].position
      let target = destination
      if (!clearPath(origin, destination, 15, collision)) {
        paths[index].update([destination])
        target = paths[index].waypoint(origin) ?? destination
      }
      const close = distance(origin, destination) < 15
      return { ...idle, x: close ? 0 : target.x - origin.x, y: close ? 0 : target.y - origin.y, basic: true }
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
  try {
    for (let attempt = 0; !view && attempt < 1600; attempt++) await wait()
    if (!view) throw new Error('La mazmorra no terminó de cargar')
    game.loop.sleep()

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
        activated.add(pack.id)
        // Keep real activation and damage. Shorten fights so the test focuses on the physical route.
        for (const enemy of enemies) {
          enemy.body.reset(warrior.position.x, warrior.position.y)
          enemy.life = 1
        }
      }
      focus = view.dungeon.goal ?? map.zones.at(-1).checkpoint
      tick()
      if (step % 30 === 0 && scene.load.isLoading()) await wait()
      if (step % 30 === 0) maxTerrain = Math.max(maxTerrain, terrain().length)
    }
    await scene.persist()
    const finalTerrain = terrain()
    const result = { phase: view.phase, checkpoints: [...checkpoints], packs: [...activated],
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
    if (!destroyed) {
      game.destroy(true)
      tick()
    }
  }
}
