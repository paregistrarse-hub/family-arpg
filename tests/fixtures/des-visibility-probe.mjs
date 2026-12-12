import Phaser from 'phaser'
import { dungeonMap } from '../../src/content/maps/index.ts'
import { startDungeon } from '../../src/domain/dungeon.ts'
import { ArenaScene } from '../../src/game/arena-scene.ts'
import { canOccupy, clearPath } from '../../src/game/arena.ts'

function rendered(image) {
  if (!image?.visible || !image.alpha) return { visible: false }
  const { frame } = image
  const canvas = document.createElement('canvas')
  canvas.width = frame.cutWidth
  canvas.height = frame.cutHeight
  const ctx = canvas.getContext('2d')
  ctx.drawImage(frame.source.image, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, 0, 0, canvas.width, canvas.height)
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  let pixels = 0
  for (let i = 3; i < data.length; i += 4) if (data[i] > 16) pixels++
  return { visible: true, pixels, key: image.texture.key, canvas: frame.source.image instanceof HTMLCanvasElement }
}

export async function inspectActorVisibility(mapId, atBoss = false) {
  const map = dungeonMap(mapId)
  const characters = ['tiger', 'monkey', 'panda'].map((species,i) => ({
    id: species, name: species, role: ['warrior','archer','mage'][i], species, color: '#67edbc',
    skills: {}, attributes: {}, equipment: {}, progression: { level: 40, xp: 0, points: 78 },
  }))
  const state = startDungeon(map, characters.length, 'visibility-test')
  const boss = atBoss && map.encounters.find(pack => pack.boss)
  if (boss) {
    state.checkpoint = map.zones.findIndex(region => region.id === boss.zone)
    state.cleared = [...new Set([...map.zones.slice(0, state.checkpoint).flatMap(entry => entry.required), ...(boss.requires ?? [])])]
  }
  let view, motion = false
  const scene = new ArenaScene({
    characters, dungeon: { map, state, recovered: false, save: async () => true },
    commands: () => characters.map(() => ({ x: motion ? .4 : 0, y: 0, basic: false, special: false, interact: false })),
    save: async () => true,
  }, value => { view = value })
  const game = new Phaser.Game({ type: Phaser.CANVAS, width: 960, height: 480, scene: [scene], banner: false,
    physics: { default: 'arcade' }, input: { keyboard: false, mouse: false, touch: false } })
  const wait = () => new Promise(resolve => setTimeout(resolve, 25))
  const waitFor = async (test, label) => {
    for (let i = 0; i < 250; i++) {
      if (test()) return
      await wait()
    }
    throw new Error(mapId + ' · ' + label)
  }
  try {
    await waitFor(() => scene.players?.length && view, 'ready')
    if (boss) {
      const collision = scene.dungeon.collision
      const points = Array.from({ length: 16 }, (_, i) => ({
        x: boss.position.x + 210 * Math.cos(i * Math.PI / 8), y: boss.position.y + 210 * Math.sin(i * Math.PI / 8),
      }))
      const near = points.find(p => canOccupy(p, 21, collision) && clearPath(p, boss.position, 0, collision))
      if (!near) throw new Error('No hay posición visible frente al jefe')
      scene.players.forEach((p,i) => p.body.reset(near.x, near.y + i * 24))
      scene.dungeon.camera(scene.players, 0, true)
    }
    const players = () => scene.playerViews.map(actor => ({ pose: actor.animation.pose, ...rendered(actor.body) }))
    const ready = players()
    motion = true
    await waitFor(() => scene.playerViews.every(p => p.animation.pose === 'move'), 'move')
    motion = false
    await waitFor(() => scene.playerViews.every(p => p.animation.pose === 'idle'), 'idle')
    const result = { ready, idle: players() }
    if (boss) {
      const actor = () => scene.dungeon.active.find(pack => pack.pack.id === boss.id)?.enemies[0]
      await waitFor(() => view?.dungeon?.boss && view.dungeon.boss.tell, 'jefe anuncia su ataque')
      result.boss = { name: view.dungeon.boss.name, appearance: rendered(actor()?.art?.image),
        procedural: (actor()?.visual?.commandBuffer.length ?? 0) > 40 }
    }
    return result
  } finally { game.destroy(true); await wait() }
}
