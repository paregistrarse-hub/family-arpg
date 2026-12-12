import Phaser from 'phaser'
import { dungeonMap } from '../../src/content/maps/index.ts'
import { startDungeon } from '../../src/domain/dungeon.ts'
import { ArenaScene } from '../../src/game/arena-scene.ts'

const wait = (ms) => new Promise(resolve => setTimeout(resolve,ms))

export async function inspectTerrain(mapId, fault = false) {
  const map = dungeonMap(mapId)
  const character = { id: 'hero', name: 'Sol', species: 'tiger', role: 'warrior', color: '#67edbc',
    skills: {}, attributes: {}, equipment: {}, progression: { level: 50, xp: 0, points: 98 } }
  const scene = new ArenaScene({
    characters: [character], dungeon: { map, state: startDungeon(map,1,'terrain-test'), recovered:false, save: async()=>true },
    commands:()=>[{x:0,y:0,basic:false,special:false,interact:false}], save:async()=>true,
  },()=>{})
  const pool = Phaser.Display.Canvas.CanvasPool
  const original = pool.create2D
  const changed = new Map()
  if (fault) pool.create2D = function(owner,width,height,...rest) {
    const canvas=original.call(this,owner,width,height,...rest)
    if (owner===scene && width>=72 && height>=72) {
      if (!changed.has(canvas)) changed.set(canvas,canvas.getContext)
      canvas.getContext=()=>null
    }
    return canvas
  }
  const game = new Phaser.Game({ type:Phaser.CANVAS, width:960,height:480,scene:[scene],banner:false,
    backgroundColor:'#111d27',physics:{default:'arcade'},input:{keyboard:false,mouse:false,touch:false} })
  try {
    for(let i=0;i<240&&!scene.dungeon;i++)await wait(25)
    if(!scene.dungeon)throw new Error(mapId+' no arrancó')
    await wait(160)
    const { data } = game.canvas.getContext('2d').getImageData(0,0,960,480)
    let empty=0, total=0
    const colors = new Set()
    for(let y=24;y<480;y+=24)for(let x=24;x<960;x+=24){
      const offset=(y*960+x)*4
      const [r,g,b,a]=data.subarray(offset,offset+4)
      if(!a || r===17 && g===29 && b===39 || Math.max(r,g,b)<8)empty++
      colors.add(r*65536+g*256+b)
      total++
    }
    const list=scene.children.list
    return { coverage:1-empty/total, colors:colors.size,
      direct:list.filter(node=>node.name==='candy-floor-tile').length,
      fallback:list.filter(node=>node.name==='terrain-fallback').length,
      chunks:scene.dungeon.terrain.views.size }
  } finally {
    pool.create2D=original
    for(const [canvas, method] of changed)canvas.getContext=method
    game.destroy(true)
    await wait(30)
  }
}
