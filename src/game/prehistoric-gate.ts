import type Phaser from 'phaser'
import type { Rectangle } from '../content/maps/types.ts'

/** One centered palisade over the actual blocking rectangle, not a landmark sprite. */
export function prehistoricGate(scene: Phaser.Scene, { x, y, width, height }: Rectangle) {
  const horizontal = width > height
  const depth = Math.min(width, height)
  const span = Math.max(width, height)
  const art = scene.add.graphics({ x, y }).setName('prehistoric-gate').setDepth(1)
    .setRotation(horizontal ? Math.PI / 2 : 0)
  const left = -depth / 2, top = -span / 2
  // Leave the contour visible on every biome, including dark basalt and lava.
  art.fillStyle(0x291e16, .64).fillRect(left, top, depth, span)
  art.lineStyle(3, 0xf6d393, .90).strokeRect(left + 3, top + 3, depth - 6, span - 6)
  const count = Math.max(1, Math.ceil(span / 34))
  for (let index = 0; index < count; index++) {
    const y = top + span * (index + .5) / count
    const skew = (index % 2 ? 1 : -1) * depth * .04
    art.fillStyle(0x3c2518).fillPoints([
      { x: left + depth * .12, y: y - 10 }, { x: depth * .23, y: y - 10 + skew },
      { x: depth * .42, y: y + skew }, { x: depth * .23, y: y + 10 + skew },
      { x: left + depth * .12, y: y + 10 },
    ], true)
    art.lineStyle(5, 0xa47442).lineBetween(left + depth * .16, y, depth * .23, y + skew)
    art.lineStyle(3, 0xe9c999).lineBetween(depth * .21, y + skew, depth * .36, y + skew)
  }
  for (const strap of [-depth * .2, depth * .11]) {
    art.lineStyle(5, 0xd5a36d).lineBetween(strap, top + 10, strap, span / 2 - 10)
    art.lineStyle(2, 0xffdc9f, .8).lineBetween(strap + 1, top + 10, strap + 1, span / 2 - 10)
  }
  return art
}
