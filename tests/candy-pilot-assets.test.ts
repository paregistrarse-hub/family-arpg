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


type InventoryFile = {path:string;sha256:string;bytes:number}
type AtlasFrame = {frame:{x:number;y:number;w:number;h:number};rotated:boolean;trimmed:boolean}
function verifyDelta(indexName:string,dir:string,count:number){
  const index=json(indexName)
  const inventory:InventoryFile[]=index.files
  assert.equal(inventory.length,count)
  assert.deepEqual(files(dir),inventory.map(f=>full(dir+f.path)).sort())
  for(const f of inventory)verify(dir+f.path,f.sha256,f.bytes)
}
function verifyGrid(dir:string,imagePath:string,dataPath:string,cell:number,count:number){
  const image=readFileSync(new URL(dir+imagePath,root))
  assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  assert.equal(image[24],8);assert.equal(image[25],6)
  const width=image.readUInt32BE(16),height=image.readUInt32BE(20)
  assert(width<=2048&&height<=2048)
  const atlas=json(dir+dataPath)
  assert.equal(atlas.meta.size.w,width);assert.equal(atlas.meta.size.h,height)
  const frames=Object.values(atlas.frames) as AtlasFrame[]
  assert.equal(frames.length,count)
  const used=new Set<string>()
  for(const {frame:f,trimmed,rotated} of frames){
    assert.equal(f.w,cell);assert.equal(f.h,cell)
    assert(Number.isInteger(f.x)&&Number.isInteger(f.y)&&f.x>=0&&f.y>=0&&f.x%cell===0&&f.y%cell===0)
    assert(f.x+f.w<=width&&f.y+f.h<=height)
    assert.equal(trimmed,false);assert.equal(rotated,false)
    const key=f.x+','+f.y
    assert(!used.has(key),'Atlas contains duplicate cell');used.add(key)
  }
  return Object.keys(atlas.frames).sort()
}

test('Dulces F01/E02: seis archivos íntegros, seis props y seis poses de marcha',()=>{
  const dir='candidates-F01-E02/'
  verifyDelta('props-f01-delta-index.json',dir,6)
  const ids=verifyGrid(dir,'props-F01/props.png','props-F01/props.json',256,6)
  assert.deepEqual(ids,['cotton-candy-tree','lollipop-grove','licorice-tree','chocolate-rocks','caramel-crystals','palace-pillar'].sort())
  const poses=verifyGrid(dir,'animation-E02/gominola-move-east.png','animation-E02/gominola-move-east.json',128,6)
  assert.deepEqual(poses,Array.from({length:6},(_,i)=>'gominola/move/east/0'+i))
})
test('Dulces G01: quince archivos íntegros, 30 poses de ataque y seis interactivos',()=>{
  const dir='candidates-G01/'
  verifyDelta('g01-delta-index.json',dir,15)
  const manifest=json(dir+'manifest.json')
  assert.equal(manifest.status,'partial-candidates-not-integrated')
  assert.deepEqual(manifest.clips.map((c:{id:string})=>c.id).sort(),['gominola','mago-donut','chaman-piruleta','golem-chocolate','rey-pesadillas-dulces'].sort())
  for(const clip of manifest.clips){
    verifyGrid(dir,clip.image,clip.data,clip.cell,6)
    assert.equal(clip.frames,6);assert.equal(clip.frameMs.length,6);assert.equal(clip.loop,false)
    assert(clip.frameMs.every((t:number)=>Number.isInteger(t)&&t>0))
    assert(clip.pivot.length===2&&clip.pivot.every((v:number)=>Number.isInteger(v)&&v>=0&&v<clip.cell))
  }
  const i=manifest.interactives
  const keys=verifyGrid(dir,i.image,i.data,i.cell,6)
  assert.deepEqual(keys,Array.from({length:6},(_,j)=>'interactives/0'+j))
  assert.deepEqual(i.frames.map((f:{id:string})=>f.id),['chest-closed','chest-open','checkpoint-inactive','checkpoint-active','caramel-gate-closed','candy-portal'])
  assert.deepEqual(i.frames.map((f:{index:number})=>f.index),[0,1,2,3,4,5])
})
