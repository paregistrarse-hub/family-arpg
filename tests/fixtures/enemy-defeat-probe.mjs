import Phaser from 'phaser'
import { EnemyResources, EnemyView } from '../../src/graphics/enemy-art.ts'
import { enemyDefeatKind } from '../../src/graphics/enemy-defeat.ts'

export async function defeatProbe(world, screenshot = false) {
  const manifest = await fetch('/art/enemies/'+world+'/manifest.json').then(r=>r.json())
  const ids = Object.keys(manifest.enemies)
  const scene = new Phaser.Scene('actual-defeat-'+world)
  const resources = new EnemyResources(scene,world)
  scene.preload = () => resources.preload(ids,true)
  const ready = new Promise(resolve=>{scene.create=resolve})
  const game = new Phaser.Game({type:Phaser.CANVAS,scene:[scene],width:1190,height:1360,backgroundColor:'#292733',banner:false})
  const checks = []
  try {
    await ready
    game.loop.sleep()
    for (const [row,id] of ids.entries()) {
      const idle = resources.body(id,'idle'), death = resources.body(id,'death')
      if(!idle||!death)throw Error(id+' missing clip')
      const tex=game.textures.get(death.key), sheet=tex.getSourceImage(), style=enemyDefeatKind(world,id)
      const ver = {id, transformed:!!style, isCanvas:sheet instanceof HTMLCanvasElement, indices: [], frames:[]}
      const sample = (n) => {
        const c = document.createElement('canvas'); c.width = death.width; c.height = death.height
        const ctx = c.getContext('2d',{willReadFrequently:true}), frame = tex.get(n)
        ctx.drawImage(sheet,frame.cutX,frame.cutY,c.width,c.height,0,0,c.width,c.height)
        return ctx.getImageData(0,0,c.width,c.height).data
      }
      const base = sample(style?.source??0)
      scene.add.text(6,row*166+110,id,{fontSize:'14px'})
      for(let f=-1;f<6;f++){
        const view=new EnemyView(scene,resources,id), at={x:206+f*148,y:row*166+152}
        const pose=f<0?'idle':'death', timing=f<0?0:death.duration*(f+.2)/6
        if(f>=0){
          for(const dir of [-1,1]){
            if(!view.draw(at,pose,timing,dir,false)||view.image.frame.name!==death.frames[f]||
              view.image.flipX!==(dir<0)||view.image.texture.key!==death.key||view.image.scaleX!==death.scale)
              throw Error(id+' wrong frame/key/facing/scale at '+f)
            ver.indices.push(view.image.frame.name)
          }
          const data=sample(death.frames[f])
          let area=0,margin=999, retained=0
          for(let y=0;y<death.height;y++)for(let x=0;x<death.width;x++){
            const p=(y*death.width+x)*4
            if(data[p+3]>0){
              area++;margin=Math.min(margin,y,x,death.width-1-x,death.height-1-y)
              if(data[p]===base[p]&&data[p+1]===base[p+1]&&data[p+2]===base[p+2]&&data[p+3]===base[p+3])retained++
            }
          }
          ver.frames.push({ area, margin, retained })
        }
        view.draw(at,pose,timing,1,false)
      }
      checks.push(ver)
    }
    game.renderer.preRender();game.scene.render(game.renderer);game.renderer.postRender()
    return {checks, textureKeys:game.textures.getTextureKeys(),png:screenshot?game.canvas.toDataURL():undefined}
  }finally{game.destroy(true);game.headlessStep(16,16)}
}
