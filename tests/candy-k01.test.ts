import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { dungeonMap } from '../src/content/maps/index.ts'
import type { DungeonMap } from '../src/content/maps/types.ts'

const path=new URL('../art-reference/candy-092/candidates-K01/',import.meta.url)
const read=(name:string)=>readFileSync(new URL(name,path))
const json=(name:string)=>JSON.parse(read(name).toString('utf8'))

test('Dulces K01 conserva 34 archivos y los cinco atlas y composiciones apuntan al mapa real',()=>{
  const listing=readdirSync(path,{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
  const sums=read('SHA256SUMS').toString('utf8').trim().split('\n')
  assert.equal(listing.length,34)
  assert.equal(sums.length,33)
  for(const entry of sums){
    const [sha,file]=entry.trim().split(/\s+/)
    assert.ok(sha&&file&&!file.includes('..'))
    assert.equal(createHash('sha256').update(read(file)).digest('hex'),sha)
  }
  const m=json('manifest.json')
  assert.equal(m.terrain.length,5)
  for(const phase of m.integration.phaseIds){
    const map=dungeonMap(phase) as DungeonMap
    assert.ok(map)
    const layout=json('scenery/'+phase+'-layout.json')
    const atlas=m.terrain.find((t:{biome:string})=>t.biome===layout.biome)
    assert.ok(atlas)
    assert.deepEqual([layout.columns,layout.rows,layout.tileSize],[map.geometry.columns,map.geometry.rows,map.geometry.tileSize])
    const frames=json(atlas.data).frames
    assert.equal(Object.keys(frames).length,44)
    const positions=new Set()
    for(const tile of layout.visualTiles){
      assert.ok(Number.isInteger(tile.x)&&tile.x>=0&&tile.x<layout.columns)
      assert.ok(Number.isInteger(tile.y)&&tile.y>=0&&tile.y<layout.rows)
      assert.ok(Object.hasOwn(frames,tile.frame))
      const id=tile.y*layout.columns+tile.x
      assert.ok(!positions.has(id))
      positions.add(id)
    }
  }
})

test('Dulces K01 declara ocho estados gráficos y 33 efectos sin alterar hitboxes',()=>{
  const m=json('manifest.json')
  const interactive=json(m.interactives.atlas.data).frames
  assert.deepEqual(Object.keys(interactive).sort(),[...m.interactives.states].sort())
  assert.equal(m.interactives.states.length,8)
  const ids=new Set()
  for(const atlas of m.vfx){
    const frames=json(atlas.data).frames
    for(const id of Object.keys(atlas.clips)){
      const clip=atlas.clips[id]
      assert.ok(!ids.has(id))
      ids.add(id)
      assert.equal(clip.frames.length,6)
      assert.equal(clip.frameMs.length,6)
      assert.ok(clip.frames.every((name:string)=>Object.hasOwn(frames,name)))
      assert.equal(clip.presentationOnly,true)
      assert.equal(clip.useExistingGameplayGeometry,true)
    }
  }
  assert.equal(ids.size,33)
})
