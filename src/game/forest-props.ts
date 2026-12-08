import { forestAtlas } from '../graphics/enrichment.ts'
import type Phaser from 'phaser'
import type { Point } from '../content/maps/types.ts'
import { actorDepth } from '../graphics/animation.ts'

export type ForestProp = Phaser.GameObjects.Graphics | Phaser.GameObjects.Image

export function checkpointArt(scene: Phaser.Scene, position: Point, active: boolean, art?: ForestProp): ForestProp {
  const frame = active ? 'checkpoint-on' : 'checkpoint-off'
  if (art?.type === 'Image') return (art as Phaser.GameObjects.Image).setFrame(frame)
  if (scene.textures.exists(forestAtlas)) {
    return scene.add.image(position.x, position.y, forestAtlas, frame).setOrigin(0.5, 0.85)
      .setDepth(actorDepth(position.y) - 0.02)
  }
  const g = (art as Phaser.GameObjects.Graphics | undefined)?.clear() ?? scene.add.graphics(position).setDepth(actorDepth(position.y) - 0.02)
  const glow = active ? 0xb8ffb4 : 0x879a91
  g.fillStyle(0x0b161b, 0.57).fillEllipse(0, 10, 87, 30)
  g.fillStyle(0x3e5551).fillPoints([
    { x: -40, y: 1 }, { x: -24, y: -7 }, { x: 25, y: -7 }, { x: 41, y: 1 },
    { x: 37, y: 14 }, { x: 22, y: 21 }, { x: -23, y: 21 }, { x: -39, y: 14 },
  ], true)
  g.fillStyle(0x6d8070).fillEllipse(0, 3, 74, 15)
  g.fillStyle(0x476949).fillEllipse(-24, 7, 17, 7).fillEllipse(24, 3, 18, 8).fillEllipse(7, 13, 16, 5)
  if (active) {
    g.fillStyle(glow, 0.12).fillEllipse(0, -26, 70, 91)
    g.fillStyle(glow, 0.22).fillEllipse(0, -27, 47, 69)
    g.lineStyle(2, glow, 0.78).strokeEllipse(0, 5, 54, 13)
  }
  g.fillStyle(0x26373e).fillRoundedRect(-15, -44, 30, 53, 5)
  g.fillStyle(0x60766e).fillRoundedRect(-14, -43, 24, 44, 4)
  g.fillStyle(0x829681).fillRect(-10, -41, 14, 3).fillRect(-13, -38, 4, 33)
  g.fillStyle(0x2d443d).fillRect(-6, -33, 12, 23)
  g.lineStyle(2, glow).strokePoints([
    { x: 0, y: -36 }, { x: 7, y: -28 }, { x: 0, y: -20 }, { x: -7, y: -28 },
  ], true).lineBetween(0, -20, 0, -12)
  g.fillStyle(active ? 0xe7ffd4 : 0x546864).fillRect(-2, -30, 4, 4)
  g.fillStyle(0x718c5b).fillRect(-20, -7, 14, 4).fillRect(8, -8, 8, 5)
  if (active) g.fillStyle(0xe9ffd5).fillRect(-24, -23, 3, 3).fillRect(21, -37, 3, 3).fillRect(15, -51, 2, 3)
  return g
}

export function paintChest(g: Phaser.GameObjects.Graphics, openness: number): void {
  const top = -14 - Math.round(openness * 15)
  const front = -7 - Math.round(openness * 12)
  g.clear().fillStyle(0x15151c, 0.68).fillEllipse(0, 13, 61, 20)
  g.fillStyle(0x281f26).fillRoundedRect(-24, -12, 48, 29, 4)
  g.fillStyle(0x733e29).fillRect(-20, -4, 40, 17)
  g.fillStyle(0xad6741).fillRect(-18, 0, 36, 4)
  g.fillStyle(0x492c27).fillRect(-18, 5, 36, 2).fillRect(-18, 11, 36, 2)
  g.fillStyle(0x624335).fillRect(-21, -8, 42, 4)
  if (openness > 0) {
    g.fillStyle(0x261d2b).fillRect(-20, -8, 40, 10)
    g.fillStyle(0x694e63).fillRect(-17, -8, 34, 3)
  }
  g.fillStyle(0x362830).fillPoints([
    { x: -24, y: front }, { x: -22, y: top + 1 }, { x: -14, y: top - 4 },
    { x: 15, y: top - 4 }, { x: 23, y: top + 2 }, { x: 24, y: front },
  ], true)
  g.fillStyle(0xa56537).fillRect(-17, top - 2, 34, Math.max(5, front - top + 2))
  g.fillStyle(0xe1ad5f).fillRect(-21, front - 2, 42, 4).fillRect(-21, 12, 42, 3)
  for (const x of [-18, 14]) {
    g.fillStyle(0xbd8b4e).fillRect(x, top, 4, Math.max(4, front - top)).fillRect(x, 0, 4, 13)
    g.fillStyle(0xffdd94).fillRect(x, top, 2, 2).fillRect(x, 11, 2, 2)
  }
  g.fillStyle(0xf9cf74).fillRect(-4, front - 2, 8, 8)
  g.fillStyle(0x604735).fillRect(-1, front, 2, 4)
}

export function chestArt(scene: Phaser.Scene, position: Point, opened: boolean): ForestProp {
  if (scene.textures.exists(forestAtlas)) {
    return scene.add.image(position.x, position.y, forestAtlas, opened ? 'chest-3' : 'chest-0')
      .setOrigin(0.5, 0.77).setDepth(actorDepth(position.y) - 0.01)
  }
  const g = scene.add.graphics(position).setDepth(actorDepth(position.y) - 0.01)
  paintChest(g, Number(opened))
  return g
}

export function openChestArt(scene: Phaser.Scene, art: ForestProp): void {
  if (art.type === 'Image') {
    const image = art as Phaser.GameObjects.Image
    for (let frame = 1; frame < 4; frame++) {
      scene.time.delayedCall(frame * 75, () => image.setFrame(`chest-${frame}`))
    }
    return
  }
  const g = art as Phaser.GameObjects.Graphics
  const lid = { openness: 0 }
  scene.tweens.add({
    targets: lid, openness: 1, duration: 230, ease: 'Cubic.easeOut',
    onUpdate: () => paintChest(g, lid.openness),
  })
  const spark = scene.add.graphics({ x: g.x, y: g.y - 11 }).setDepth(g.depth + 0.05)
  for (let index = 0; index < 7; index++) {
    const theta = Math.PI + index * Math.PI / 6
    const x = Math.cos(theta) * 28, y = Math.sin(theta) * 26
    spark.fillStyle(index % 2 ? 0xffc06d : 0xffebad).fillRect(x - 1, y - 4, 3, 9).fillRect(x - 4, y - 1, 9, 3)
  }
  scene.tweens.add({ targets: spark, y: spark.y - 21, alpha: 0, duration: 520, onComplete: () => spark.destroy() })
}
