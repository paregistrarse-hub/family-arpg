import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = new URL('../art-reference/candy-092/', import.meta.url)
const json = (path: string) => JSON.parse(readFileSync(new URL(path, root), 'utf8'))
const sha = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')
const verify = (path: string, hash: string, count?: number) => {
  const data = readFileSync(new URL(path, root))
  assert.equal(sha(data), hash, path)
  if (count !== undefined) assert.equal(data.length, count, path)
  return data
}
const files = (path: string) => readdirSync(new URL(path + '/', root), {
  recursive: true, withFileTypes: true,
}).filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name)).sort()
const full = (path: string) => fileURLToPath(new URL(path, root))

test('Dulces D01: los 45 candidatos conservan el contenido y el inventario exactos', () => {
  const dir = 'candidates-D01/'
  const source = json('terrain-d01-index.json').package
  verify(dir + 'candidate-index.json', source.candidateIndexSha256)
  const { files: inventory } = json(dir + 'candidate-index.json')
  assert.equal(inventory.length, source.assets)
  assert.deepEqual(files(dir), ['candidate-index.json', ...inventory.map(({path}: {path: string}) => path)].map(p=>full(dir+p)).sort())
  for(const f of inventory) {
    const data = verify(dir + f.path, f.sha256, f.bytes)
    if (f.path.endsWith('.png')) {
      assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
      assert.equal(data.readUInt32BE(16),f.width)
      assert.equal(data.readUInt32BE(20),f.height)
      assert.equal(data[24],8)
      assert.equal(data[25],6)
    }
    if (f.path.endsWith('.ogg')) assert.equal(data.toString('ascii',0,4),'OggS')
  }
})

test('Dulces E01: tres clips candidatos, límites y tiempos correctos', () => {
  const dir = 'candidates-E01/'
  const index = json('animation-e01-index.json')
  verify(dir + 'manifest.json', index.package.manifestSha256)
  assert.equal(index.clips.length, 3)
  assert.deepEqual(files(dir), ['manifest.json', ...index.clips.flatMap((c:{image:string;data:string})=>[c.image,c.data])].map(p=>full(dir+p)).sort())
  for (const clip of index.clips) {
    const image = verify(dir + clip.image,clip.sha256,clip.bytes)
    const atlas = JSON.parse(verify(dir + clip.data,clip.dataSha256).toString('utf8'))
    const width = image.readUInt32BE(16), height = image.readUInt32BE(20)
    const frames = Object.values(atlas.frames) as {frame:{x:number;y:number;w:number;h:number};trimmed:boolean;rotated:boolean}[]
    assert.equal(frames.length,clip.frames)
    assert.equal(clip.frameMs.length,clip.frames)
    assert.ok(clip.frameMs.every((t:number)=>Number.isInteger(t)&&t>0))
    assert.ok(clip.pivot.every((p:number)=>Number.isInteger(p)&&p>=0&&p<clip.cell))
    for (const {frame:f,trimmed,rotated} of frames) {
      assert.equal(f.w,clip.cell); assert.equal(f.h,clip.cell)
      assert.ok(f.x>=0&&f.y>=0&&f.x+f.w<=width&&f.y+f.h<=height)
      assert.equal(trimmed,false); assert.equal(rotated,false)
    }
  }
})
