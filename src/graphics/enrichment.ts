import type Phaser from 'phaser'

export const forestAtlas = 'enriched-forest'
export const rabbitAtlas = 'enriched-rabbit'

export function preloadEnrichment(scene: Phaser.Scene, dungeon: boolean, summons: boolean): void {
  const root = new URL('art/enrichment/', document.baseURI)
  if (dungeon && !scene.textures.exists(forestAtlas)) {
    scene.load.atlas(forestAtlas, new URL('forest.png', root).href, new URL('forest.json', root).href)
  }
  if (summons && !scene.textures.exists(rabbitAtlas)) {
    scene.load.spritesheet(rabbitAtlas, new URL('rabbit.png', root).href, { frameWidth: 40, frameHeight: 36 })
  }
}
