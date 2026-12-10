import Phaser from 'phaser'
import { threatContour, threatContourLayer } from '../../src/game/prehistoric-threat-art.ts'

/** Actual Canvas compositor: a player impact fills the same pixels as a hazard. */
export async function inspectPrehistoricThreatContour() {
  const scene = new Phaser.Scene('prehistoric-visibility-probe')
  const ready = new Promise(resolve => { scene.create = resolve })
  const game = new Phaser.Game({ type: Phaser.CANVAS, banner: false, scene: [scene], width: 360, height: 240,
    input: { keyboard: false, mouse: false, touch: false } })
  try {
    await ready
    game.loop.sleep()
    const hostileFill = scene.add.graphics().setDepth(-.15).fillStyle(0xc93921).fillCircle(180,120,56)
    const playerImpact = scene.add.graphics().setDepth(5).fillStyle(0x64ded7).fillRect(90,35,180,165)
    const outline = threatContourLayer(scene)
    threatContour(outline,0xffd385,false,g=>g.strokeCircle(180,120,56))
    const sample = () => {
      game.renderer.preRender()
      game.scene.render(game.renderer)
      game.renderer.postRender()
      const ctx = game.canvas.getContext('2d')
      const at = (x,y) => [...ctx.getImageData(x,y,1,1).data].slice(0,3)
      return { danger: at(180,64), casing: at(180,62), player: at(180,120) }
    }
    const visible = sample()
    outline.clear()
    const cleared = sample()
    outline.destroy()
    return { visible, cleared, depths: [hostileFill.depth,playerImpact.depth] }
  } finally {
    game.destroy(true)
    game.headlessStep(1,1)
  }
}
