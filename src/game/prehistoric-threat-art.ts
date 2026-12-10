import type Phaser from 'phaser'

// Spell impacts at depth 5 can occupy the same arena pixels as a hazard or boss
// cue. Keep only the thin contour above them, not the opaque fill over heroes.
export function threatContourLayer(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  return scene.add.graphics().setName('prehistoric-threat-contour').setDepth(6)
}

export function threatContour(outline: Phaser.GameObjects.Graphics, color: number, active: boolean,
  shape: (outline: Phaser.GameObjects.Graphics) => void): void {
  // Dark casing retains contrast against bright spells; the luminous inner line
  // remains visible on shadowed terrain and under the reduced-motion preference.
  outline.lineStyle(active ? 7 : 6, 0x221422, .94)
  shape(outline)
  outline.lineStyle(active ? 3 : 2.5, color, 1)
  shape(outline)
}
