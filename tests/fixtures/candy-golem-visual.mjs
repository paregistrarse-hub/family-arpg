import Phaser from 'phaser'
import { CANDY_VARIANTS } from '../../src/content/candy/catalog.ts'
import { CandyView, preloadCandy } from '../../src/graphics/candy-art.ts'
import source from '../../art-reference/candy-092/candidates-J01/manifest.json'

export async function inspectCaramelGolem() {
  const map = CANDY_VARIANTS.find(candidate => candidate.encounters.some(e => e.boss?.appearance === 'chocolate-golem-caramel'))
  const container = document.body.appendChild(document.createElement('div'))
  const key = 'candy-body-golem-caramelizado'
  const variant = source.contents.variants['golem-caramelizado']
  let game
  try {
    return await new Promise((resolve, reject) => {
      game = new Phaser.Game({
        type: Phaser.CANVAS, banner: false, parent: container, width: 240, height: 240, transparent: true,
        scene: {
          preload() { preloadCandy(this, map) },
          create() {
            try {
              const view = new CandyView(this, 'golem-caramelizado', true)
              const renderer = game.renderer
              const canvas = game.canvas
              const ctx = canvas.getContext('2d')
              const poses = Object.entries(variant.clips)
              const frames = []
              for (const [pose, clip] of poses) {
                let t = 0
                for (const [i, duration] of clip.frameMs.entries()) {
                  const drawn = view.draw({ x: 120, y: 170 }, pose, t + duration / 2, 1)
                  const image = this.children.list[0]
                  renderer.preRender()
                  game.scene.render(renderer)
                  renderer.postRender()
                  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
                  let opaque = 0
                  let digest = 2166136261
                  for (let p = 0; p < pixels.length; p += 4) {
                    if (pixels[p + 3] > 127) opaque++
                    for (let n = 0; n < 4; n++) digest = Math.imul(digest ^ pixels[p + n], 16777619) >>> 0
                  }
                  frames.push({ pose, i, drawn, texture: image?.texture.key, name: image?.frame.name,
                    origin: [image?.originX, image?.originY], opaque, digest })
                  t += duration
                }
              }
              const keys = this.textures.exists(key) ? this.textures.get(key).getFrameNames() : []
              view.destroy()
              resolve({ frames, keys })
            } catch (error) { reject(error) }
          },
        },
      })
    })
  } finally {
    game?.destroy(true)
    container.remove()
  }
}
