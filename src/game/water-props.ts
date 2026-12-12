import type Phaser from 'phaser'
import type { Point, Rectangle } from '../content/maps/types.ts'
import { actorDepth } from '../graphics/animation.ts'
import { waterImage } from '../graphics/water-art.ts'

export function waterShrine(scene: Phaser.Scene, position: Point, state: 'inactive' | 'active' | 'cleared') {
  return waterImage(scene, position, `shrine-${state}`, 77)?.setOrigin(.5, .82).setDepth(actorDepth(position.y) - .02)
}

export function waterChest(scene: Phaser.Scene, position: Point, opened: boolean) {
  return waterImage(scene, position, opened ? 'chest-open' : 'chest-closed', 52)?.setOrigin(.5, .8).setDepth(actorDepth(position.y) - .01)
}

export function openWaterChest(scene: Phaser.Scene, image: Phaser.GameObjects.Image): void {
  const scale = image.scaleY
  scene.tweens.add({ targets: image, scaleY: scale * .78, duration: 85, onComplete: () => {
    image.setFrame('chest-open')
    scene.tweens.add({ targets: image, scaleY: scale, duration: 150, ease: 'Back.easeOut' })
  } })
  const glow = waterImage(scene, { x: image.x, y: image.y - 19 }, 'reward-glow', 88)?.setDepth(image.depth + .03)
  if (glow) scene.tweens.add({ targets: glow, alpha: 0, y: glow.y - 23, duration: 460, onComplete: () => glow.destroy() })
}

export function waterGate(scene: Phaser.Scene, rectangle: Rectangle, closed: boolean) {
  const { x, y, width, height } = rectangle
  const group = scene.add.container(x, y).setDepth(1)
  if (!closed) {
    for (const edge of [-1, 1]) {
      const end = height >= width ? { x: 0, y: edge * height * .47 } : { x: edge * width * .47, y: 0 }
      const art = waterImage(scene, end, 'gate-open', 52)
      if (art) group.add(art)
    }
    return group
  }
  const backing = scene.add.graphics().fillStyle(0x102e45, .70).fillRoundedRect(-width / 2, -height / 2, width, height, 12)
    .lineStyle(3, 0x7ad4ee, .85).strokeRoundedRect(-width / 2 + 5, -height / 2 + 5, width - 10, height - 10, 9)
  group.add(backing)
  const vertical = height >= width
  const length = vertical ? height : width
  const count = Math.max(1, Math.ceil(length / 109))
  for (let i = 0; i < count; i++) {
    const at = ((i + .5) / count - .5) * length
    const span=length/count, depth=vertical?width:height
    // Original atlas panel is 92×91. Rotate the complete panel, never stretch it.
    const size=Math.min(span*.98,depth*.95*92/91)
    const visual = waterImage(scene, vertical ? { x: 0, y: at } : { x: at, y: 0 }, 'gate-closed',size)
    if (visual) group.add(visual.setRotation(vertical?Math.PI/2:0))
  }
  return group
}
