import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { CANDY_PHASES } from '../src/content/candy/catalog.ts'
import { dungeonMap } from '../src/content/maps/index.ts'
import { inTiles } from '../src/domain/map-geometry.ts'

const setup = (path: string) => JSON.parse(readFileSync(new URL('../art-reference/candy-092/candidates-K01/' + path, import.meta.url), 'utf8'))
const decor = setup('scenery/decor.json').frames
const landmarks = setup('scenery/landmarks.json').frames

test('K01 contiene la capa visual exacta de las cinco fases sin tapar peligros ni desplazar geometría', () => {
  for (const { id, biome } of CANDY_PHASES) {
    const map = dungeonMap(id)!
    const g = map.geometry
    const layout = setup('scenery/' + id + '-layout.json')
    const frames = setup('terrain/' + biome + '.json').frames
    assert.deepEqual([layout.phase,layout.biome,layout.columns,layout.rows,layout.tileSize],
      [id,biome,g.columns,g.rows,g.tileSize])
    const cells = new Set<string>()
    for (const {x,y,frame} of layout.visualTiles) {
      assert(g.walkable.some(rect=>inTiles(x,y,rect)), id)
      assert(frame.startsWith(biome + '/') && Object.hasOwn(frames,frame), id)
      assert(!cells.has(x+'/'+y), id)
      cells.add(x+'/'+y)
    }
    const walkable = g.walkable.reduce((count,[,,w,h])=>count+w*h,0)
    assert.equal(cells.size,walkable,id)
    const placed = new Set<string>()
    for (const prop of layout.props) {
      assert.equal(prop.layer,'y-sort',id)
      assert.deepEqual(prop.pivot,[128,224],id)
      const size=prop.displayWidth
      if (prop.existingAnchor) {
        const at = map.landmarks.find(mark=>mark.assetId===prop.existingAnchor)?.position
        assert.deepEqual(at,{x:prop.x,y:prop.y},id)
        assert(Object.hasOwn(landmarks,prop.frame),id)
        placed.add(prop.existingAnchor)
      } else {
        const [col,row]=prop.existingObstacle
        assert(g.obstacles.some(rect=>inTiles(col,row,rect)),id)
        assert.deepEqual([prop.x,prop.y],[(col+.5)*g.tileSize,(row+.5)*g.tileSize],id)
        assert(Object.hasOwn(decor,prop.frame),id)
      }
      for (const hazard of map.hazards ?? []) {
        const {x,y}=hazard.position
        const dx = x - Math.max(prop.x-size*.5,Math.min(prop.x+size*.5,x))
        const dy = y - Math.max(prop.y-size*.875,Math.min(prop.y+size*.125,y))
        assert(Math.hypot(dx,dy)>=hazard.radius, `${id} ${prop.frame} tapa ${hazard.id}`)
      }
    }
    assert.equal(placed.size,map.landmarks.length,id)
  }
})
