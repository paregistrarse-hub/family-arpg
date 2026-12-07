import Phaser from 'phaser'
import { forestXp, parseForest, startForest } from '../../src/domain/forest.ts'
import { ArenaScene } from '../../src/game/arena-scene.ts'
import { parseRound } from '../../src/game/save.ts'

export async function exerciseForest() {
  const characters = ['warrior', 'archer'].map(role => ({
    id: role, name: role, role, species: 'panda', color: '#67edbc', skills: {}, attributes: {}, equipment: {},
    progression: { level: 1, xp: 0, points: 0 },
  }))
  const idle = { x: 0, y: 0, basic: false, special: false, interact: false }
  const waves = new Set()
  let view
  let attacking = false
  let invalid = 0
  let time = 0
  const scene = new ArenaScene({
    characters,
    forest: startForest(characters.length, 'forest-probe'),
    commands: () => [{ ...idle, basic: attacking }, idle],
    save: async (round, forest) => {
      if (!parseRound(round, characters.length) || !parseForest(forest, round)) invalid++
      return true
    },
  }, current => { view = current })
  const game = new Phaser.Game({
    type: Phaser.CANVAS, banner: false, scene: [scene], width: 960, height: 480,
    physics: { default: 'arcade' }, input: { keyboard: false, mouse: false, touch: false },
  })
  const tick = () => game.headlessStep(time += 50, 50)
  const wait = () => new Promise(resolve => setTimeout(resolve, 5))
  try {
    for (let attempt = 0; !view && attempt < 1600; attempt++) await wait()
    if (!view) throw new Error('El Bosque no terminó de cargar')
    game.loop.sleep()

    for (let step = 0; step < 3000 && view.phase !== 'victory'; step++) {
      if (view.phase === 'checkpoint') scene.restartRound()
      if (view.phase === 'defeat') throw new Error('Cayó el equipo de prueba')
      if (scene.sys.isActive() && ['ready', 'playing'].includes(view.phase)) {
        const { encounter, wave } = view.forest
        const key = `${encounter}/${wave}`
        if (!waves.has(key)) {
          waves.add(key)
          // Exercise real basic attacks and transitions with a short, deterministic fight.
          for (const enemy of scene.enemies) {
            enemy.body.reset(480, 286)
            enemy.life = 1
          }
          attacking = false
          tick()
          attacking = true
        }
      }
      tick()
      if (scene.sys.settings.status === Phaser.Scenes.LOADING) await wait()
    }

    return {
      phase: view.phase, waves: [...waves], invalid,
      levels: view.progression.map(player => player.level),
      xp: view.forest.result && forestXp(view.forest.result),
    }
  } finally {
    game.destroy(true)
    tick()
  }
}
