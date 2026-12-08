import { rabbitAtlas } from './enrichment.ts'
import Phaser from 'phaser'
import { actorDepth } from './animation.ts'

const key = 'woodland-rabbit'
const hop = ['0', '1', '2', '1'] as const
const palette: Record<string, string> = {
  o: '#282536', d: '#82718b', c: '#b7a3b2', w: '#f5e1c4', r: '#c87e86', e: '#232535', m: '#64cfb0', g: '#f1bc64',
}
const rabbit = [
  '..............oo....',
  '........oo...owdo...',
  '.......ocdoo.ocdo...',
  '.......ocwroodco....',
  '........ocroocco....',
  '.........odcwwo.....',
  '........ocwwwwwwo...',
  '.....ooocwcwwewwwo..',
  '..ooocccwwdwwwwrwo..',
  '.ocwocccwwcdmwwooo..',
  '.owccwwwwwmmdwo.....',
  '..odccwwwwwmgdo.....',
  '...odccwwwwddo......',
  '....ooddoooowwo.....',
  '.....owwo..oooo.....',
  '.....oooo...........',
]

function makeTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(key)) return
  const texture = scene.textures.createCanvas(key, 24 * 5, 20)
  if (!texture) return
  const ctx = texture.getContext()
  for (let frame = 0; frame < 5; frame++) {
    texture.add(String(frame), 0, frame * 24, 0, 24, 20)
    const leap = frame === 2 ? 2 : frame === 1 ? 1 : 0
    for (const [y, row] of rabbit.entries()) for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]!]
      if (!color) continue
      ctx.fillStyle = color
      const legs = y >= 12 && frame === 1 ? (x < 10 ? -1 : 1) : 0
      const lunge = frame === 3 ? (y < 10 ? 2 : 1) : 0
      ctx.fillRect(frame * 24 + 1 + x + legs + lunge, y + 2 - leap + Number(frame === 4), 1, 1)
    }
  }
  if (scene.game.renderer) texture.refresh()
  texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
}

export class RabbitView {
  private readonly enriched: boolean
  private readonly image: Phaser.GameObjects.Image

  constructor(scene: Phaser.Scene) {
    this.enriched = scene.textures.exists(rabbitAtlas)
    if (!this.enriched) makeTexture(scene)
    this.image = this.enriched
      ? scene.add.image(0, 0, rabbitAtlas, 0).setOrigin(0.5, 0.78)
      : scene.add.image(0, 0, key, '0').setScale(1.7)
    this.image.texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
  }

  draw(x: number, y: number, time: number, speed: number, facing: number, hit: boolean, strike?: number): void {
    const frame = strike !== undefined ? (time - strike < 105 ? '3' : '4') :
      speed > 25 ? hop[Math.floor(time / 95) % 4]! : '0'
    this.image.setPosition(x, this.enriched ? y + 6 : y - 6).setFlipX(facing < 0).setVisible(true)
    const index = this.enriched ? Number(frame) : frame
    if (this.image.frame.name !== index) this.image.setFrame(index)
    if (hit && !this.image.isTinted) this.image.setTintFill(0xffe6cc)
    else if (!hit && this.image.isTinted) this.image.clearTint()
    const depth = actorDepth(y)
    if (this.image.depth !== depth) this.image.setDepth(depth)
  }

  hide(): void { this.image.setVisible(false) }
  destroy(): void { this.image.destroy() }
}
