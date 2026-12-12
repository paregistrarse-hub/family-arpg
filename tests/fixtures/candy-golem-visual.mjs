import Phaser from 'phaser'
import { candyProfile } from '../../src/content/candy/bestiary.ts'
import { ENEMY_LIFE } from '../../src/game/arena.ts'
import { Enemy } from '../../src/game/enemy.ts'
import { CANDY_VARIANTS } from '../../src/content/candy/catalog.ts'
import { CandyView, preloadCandy } from '../../src/graphics/candy-art.ts'
import source from '../../art-reference/candy-092/candidates-J01/manifest.json'

export async function inspectCaramelGolem() {
  const map = CANDY_VARIANTS.find(candidate => candidate.encounters.some(e => e.boss?.appearance === 'chocolate-golem-caramel'))
  const container = document.body.appendChild(document.createElement('div'))
  const key = 'candy-body-golem-caramelizado'
  const variant = source.contents.variants['golem-caramelizado']
  let game
  try {
    return await new Promise((resolve, reject) => {
      game = new Phaser.Game({
        type: Phaser.CANVAS, banner: false, parent: container, width: 240, height: 240, transparent: true,
        scene: {
          preload() { preloadCandy(this, map) },
          create() {
            try {
              const view = new CandyView(this, 'golem-caramelizado', true)
              const renderer = game.renderer
              const canvas = game.canvas
              const ctx = canvas.getContext('2d')
              const poses = Object.entries(variant.clips)
              const frames = []
              for (const [pose, clip] of poses) {
                let t = 0
                for (const [i, duration] of clip.frameMs.entries()) {
                  const drawn = view.draw({ x: 120, y: 170 }, pose, t + duration / 2, 1)
                  const image = this.children.list[0]
                  renderer.preRender()
                  game.scene.render(renderer)
                  renderer.postRender()
                  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
                  let opaque = 0
                  let digest = 2166136261
                  for (let p = 0; p < pixels.length; p += 4) {
                    if (pixels[p + 3] > 127) opaque++
                    for (let n = 0; n < 4; n++) digest = Math.imul(digest ^ pixels[p + n], 16777619) >>> 0
                  }
                  frames.push({ pose, i, drawn, texture: image?.texture.key, name: image?.frame.name,
                    origin: [image?.originX, image?.originY], opaque, digest })
                  t += duration
                }
              }
              const keys = this.textures.exists(key) ? this.textures.get(key).getFrameNames() : []
              view.destroy()
              resolve({ frames, keys })
            } catch (error) { reject(error) }
          },
        },
      })
    })
  } finally {
    game?.destroy(true)
    container.remove()
  }
}

export async function inspectCandyHurt() {
  const boss = 'chocolate-golem-caramel'
  const map = CANDY_VARIANTS.find(candidate => candidate.encounters.some(e => e.boss?.appearance === boss))
  const container = document.body.appendChild(document.createElement('div'))
  let game
  try {
    return await new Promise((resolve, reject) => {
      game = new Phaser.Game({
        type: Phaser.CANVAS, banner: false, parent: container, width: 240, height: 240, transparent: true,
        physics: { default: 'arcade' },
        scene: {
          preload() { preloadCandy(this, map) },
          create() {
            try {
              const enemy = (archetype, appearance) => new Enemy(this,
                { x: 120, y: 170, life: ENEMY_LIFE, archetype }, 1, false,
                undefined, appearance, undefined, candyProfile(archetype, appearance))
              const basic = enemy('basic')
              const golem = enemy('tank', boss)
              const read = (actor, id, times) => times.map(time => {
                actor.render(time)
                const body = this.children.list.find(image => image.texture?.key === 'candy-body-' + id + (id==='golem-caramelizado'?'-white-chocolate':''))
                return body?.frame.name.split('/')[1]
              })
              const basicPose = times => read(basic, 'gominola', times)
              const golemPose = times => read(golem, 'golem-caramelizado', times)
              const freshBasic = basicPose([0, 1, 100, 269, 270])
              const freshBoss = golemPose([0, 1, 100, 269, 270])
              basic.body.setVelocityX(80)
              const movingBasic = basicPose([120, 330])
              basic.body.stop()
              const hitAtZero = basic.hit(1, 0)
              const realHurt = basicPose([0, 100, 399, 400])
              const zeroHit = basic.hit(0, 500)
              const zeroHitPose = basicPose([500, 600])
              golem.body.enable = false
              const preventedHit = golem.hit(1, 500)
              const preventedPose = golemPose([500])
              golem.body.enable = true
              const bossHit = golem.hit(1, 600)
              const bossHurt = golemPose([600, 999, 1000])
              resolve({ freshBasic, freshBoss, movingBasic, hitAtZero, realHurt, zeroHit, zeroHitPose,
                preventedHit, preventedPose, bossHit, bossHurt })
            } catch (error) { reject(error) }
          },
        },
      })
    })
  } finally {
    game?.destroy(true)
    container.remove()
  }
}


export async function inspectCandyProportions() {
  const map = {...CANDY_VARIANTS[0],encounters:CANDY_VARIANTS.flatMap(m=>m.encounters)}
  const host=document.body.appendChild(document.createElement('div'))
  let game
  try {
    return await new Promise((resolve,reject)=>{
      game=new Phaser.Game({type:Phaser.CANVAS,banner:false,parent:host,width:640,height:480,transparent:true,
        scene:{preload(){preloadCandy(this,map)},create(){
          try{
            const results=[]
            const ids=['gominola','mago-donut','chaman-piruleta','unicornio-malvado','golem-chocolate','golem-caramelizado','rey-pesadillas-dulces']
            for(const id of ids){
              const boss=id.startsWith('golem')||id.startsWith('rey')
              const view=new CandyView(this,id,boss)
              const poses=[]
              for(const pose of ['idle','move','hurt','attack','death']){
                const drawn=view.draw({x:320,y:300},pose,0,1)
                const image=this.children.list.find(o=>o.type==='Image')
                const frame=image.frame,source=frame.source.image
                const c=document.createElement('canvas');c.width=frame.cutWidth;c.height=frame.cutHeight
                const ctx=c.getContext('2d',{willReadFrequently:true})
                ctx.drawImage(source,frame.cutX,frame.cutY,frame.cutWidth,frame.cutHeight,0,0,c.width,c.height)
                const data=ctx.getImageData(0,0,c.width,c.height).data
                let minY=c.height,maxY=-1,n=0,light=0
                for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
                  const i=(y*c.width+x)*4
                  if(data[i+3]<128)continue
                  minY=Math.min(minY,y);maxY=Math.max(maxY,y);n++
                  light+=.299*data[i]+.587*data[i+1]+.114*data[i+2]
                }
                poses.push({pose,drawn,texture:image.texture.key,display:image.displayHeight,
                  bodyHeight:(maxY-minY+1)*image.displayHeight/c.height,light:light/Math.max(1,n)})
              }
              results.push({id,poses})
              view.destroy()
            }
            resolve(results)
          }catch(e){reject(e)}
        }}})
    })
  }finally{game?.destroy(true);host.remove()}
}
