import type Phaser from 'phaser'
import type { DungeonMap } from '../content/maps/types.ts'
import { desertIdentity } from '../content/desert/rules.ts'
import type { DetailLookup } from '../content/polish091/terrain.ts'

const terrains: Readonly<Record<string, string>> = {
  'bosque-fase-4': 'silk', 'agua-fase-4': 'abyss', 'desierto-fase-2': 'oasis', 'prehistoria-fase-3': 'canyon',
}
const key = (name: string) => 'qa03-terrain-' + name
export function preloadQa03Terrain(scene: Phaser.Scene, map: DungeonMap): void {
  const name = terrains[desertIdentity(map.id)?.phase ?? map.id]
  if (!name || scene.textures.exists(key(name))) return
  const path = new URL('art/qa03/' + name, document.baseURI).href
  scene.load.atlas(key(name), path + '.png', path + '.json')
}
export function qa03Texture(scene: Phaser.Scene, map: DungeonMap): Phaser.Textures.Texture | undefined {
  const name = terrains[desertIdentity(map.id)?.phase ?? map.id]
  return name && scene.textures.exists(key(name)) ? scene.textures.get(key(name)) : undefined
}
export function qa03Frames(scene: Phaser.Scene, map: DungeonMap, fallback: DetailLookup): DetailLookup {
  const texture = qa03Texture(scene, map)
  if (!texture) return fallback
  return id => {
    if (!texture.has(id)) return fallback(id)
    const f = texture.get(id)
    return {image:f.source.image as CanvasImageSource,x:f.cutX,y:f.cutY,width:f.cutWidth,height:f.cutHeight}
  }
}
