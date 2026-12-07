import Phaser from 'phaser'
import type { ForestBossId } from '../content/forest.ts'
import { HEIGHT, OBSTACLES, WIDTH } from './arena.ts'
import entry from './art/entry.png'
import trail from './art/trail.png'
import ambush from './art/ambush.png'
import nest from './art/nest.png'
import guardian from './art/guardian.png'

const boards = [entry, trail, ambush, nest, guardian]

export function loadForest(scene: Phaser.Scene, encounter: number): void {
  const key = `wildverse-forest-${encounter}`
  if (!scene.textures.exists(key)) scene.load.image(key, boards[encounter]!)
}

export function drawForest(scene: Phaser.Scene, encounter: number): Phaser.Physics.Arcade.StaticGroup {
  const key = `wildverse-forest-${encounter}`
  if (scene.textures.exists(key)) {
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST)
    scene.add.image(0, 0, key).setOrigin(0).setDisplaySize(WIDTH, HEIGHT).setDepth(-1)
  } else scene.add.rectangle(0, 0, WIDTH, HEIGHT, 0x254338).setOrigin(0).setDepth(-1)

  const solids = scene.physics.add.staticGroup()
  for (const { x, y, width, height } of OBSTACLES) {
    const obstacle = scene.add.rectangle(x, y, width, height, 0x142c23)
    obstacle.setVisible(!scene.textures.exists(key))
    solids.add(obstacle)
  }
  return solids
}

export function drawForestBoss(art: Phaser.GameObjects.Graphics, boss: ForestBossId, color: number): void {
  const eyes = boss === 'guardian' ? 0xffe6a3 : 0xffa4bb
  art.fillStyle(0x10191b, 0.7).fillEllipse(0, 13, 61, 26)
  if (boss === 'spider') {
    for (const side of [-1, 1]) {
      art.lineStyle(4, color).beginPath().moveTo(side * 7, -13).lineTo(side * 18, -18)
        .lineTo(side * 27, -10).moveTo(side * 8, -5).lineTo(side * 26, -9)
        .lineTo(side * 32, 1).moveTo(side * 8, 3).lineTo(side * 24, 6)
        .lineTo(side * 29, 15).moveTo(side * 5, 8).lineTo(side * 17, 15)
        .lineTo(side * 21, 21).strokePath()
    }
    art.fillStyle(0x38223f).fillRect(-12, -18, 24, 23).fillRect(-9, 0, 18, 13)
    art.fillStyle(color).fillRect(-8, -15, 16, 5).fillRect(-7, -10, 14, 2)
  } else {
    art.fillStyle(0x392c2b).fillRect(-16, -24, 32, 40).fillRect(-22, -13, 44, 21)
    art.fillStyle(color).fillRect(-21, -25, 16, 12).fillRect(5, -25, 16, 12)
      .fillRect(-13, -31, 26, 13).fillRect(-12, 14, 8, 7).fillRect(4, 14, 8, 7)
    art.fillStyle(0x785347).fillRect(-16, -10, 4, 19).fillRect(12, -10, 4, 19)
    art.fillStyle(eyes).fillRect(-3, 5, 6, 8)
  }
  art.fillStyle(eyes).fillRect(-6, -2, 4, 4).fillRect(2, -2, 4, 4)
}
