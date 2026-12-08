import Phaser from 'phaser'
import { CELL, ENEMY_SPAWNS, HEIGHT, OBSTACLES, PARTY, WIDTH } from './arena.ts'

export function drawArena(scene: Phaser.Scene): Phaser.Physics.Arcade.StaticGroup {
  const floor = scene.add.graphics().setDepth(-1)
  floor.fillStyle(0x121f2b).fillRect(0, 0, WIDTH, HEIGHT)
  if (scene.renderer.type === Phaser.WEBGL) {
    floor.fillGradientStyle(0x121f2b, 0x121f2b, 0x0e1821, 0x0e1821)
  } else floor.fillStyle(0x121f2b)
  floor.fillRect(0, 0, WIDTH, HEIGHT)

  floor.lineStyle(1, 0x284051, 0.45)
  for (let x = CELL; x < WIDTH; x += CELL) floor.lineBetween(x, 0, x, HEIGHT)
  for (let y = CELL; y < HEIGHT; y += CELL) floor.lineBetween(0, y, WIDTH, y)

  const centerX = WIDTH / 2
  const centerY = HEIGHT / 2
  floor.fillStyle(0x295a58, 0.15).fillCircle(centerX, centerY, 88)
  floor.lineStyle(1, 0x6ab6ab, 0.26).strokeCircle(centerX, centerY, 88).strokeCircle(centerX, centerY, 97)
  floor.lineStyle(1, 0x6ab6ab, 0.34)
  for (let step = 0; step < 24; step++) {
    const angle = step * Math.PI / 12
    const x = Math.cos(angle)
    const y = Math.sin(angle)
    floor.lineBetween(centerX + x * 93, centerY + y * 93, centerX + x * 101, centerY + y * 101)
  }
  for (const { spawn, color } of PARTY) {
    floor.fillStyle(color, 0.09).fillCircle(spawn.x, spawn.y, 26)
  }
  for (const point of ENEMY_SPAWNS) {
    floor.fillStyle(0xfc7974, 0.07).fillCircle(point.x, point.y, 25)
    floor.lineStyle(1, 0xfc7974, 0.22).strokeCircle(point.x, point.y, 25)
  }

  floor.lineStyle(1, 0x607a88, 0.33).strokeRect(9, 9, WIDTH - 18, HEIGHT - 18)
  floor.lineStyle(2, 0x8ba9b4, 0.65)
  for (const [x, y, dx, dy] of [[9, 9, 1, 1], [WIDTH - 9, 9, -1, 1],
    [9, HEIGHT - 9, 1, -1], [WIDTH - 9, HEIGHT - 9, -1, -1]] as const) {
    floor.lineBetween(x, y, x + dx * 23, y).lineBetween(x, y, x, y + dy * 23)
  }

  const solids = scene.physics.add.staticGroup()
  const walls = floor
  for (const { x, y, width, height } of OBSTACLES) {
    solids.add(scene.add.rectangle(x, y, width, height).setVisible(false))

    const left = x - width / 2
    const top = y - height / 2
    walls.fillStyle(0x071118, 0.65).fillRoundedRect(left + 3, top + 6, width, height, 4)
    walls.fillStyle(0x293d48).fillRoundedRect(left, top, width, height, 4)
    walls.lineStyle(1, 0x65818f, 0.75).strokeRoundedRect(left + 0.5, top + 0.5, width - 1, height - 1, 4)
    walls.fillStyle(0x1e2d38).fillRoundedRect(left + 5, top + 5, width - 10, height - 10, 2)
    walls.lineStyle(1, 0x506973, 0.7).lineBetween(left + 7, top + 7, left + width - 7, top + 7)
    walls.fillStyle(0x72939c, 0.72)
    for (const boltX of [left + 9, left + width - 9]) {
      for (const boltY of [top + 9, top + height - 9]) walls.fillCircle(boltX, boltY, 1.5)
    }
  }
  if (scene.game.renderer) {
    const key = 'arena-static'
    if (!scene.textures.exists(key)) floor.generateTexture(key, WIDTH, HEIGHT)
    scene.add.image(0, 0, key).setOrigin(0).setDepth(-1)
    floor.destroy()
  }
  return solids
}
