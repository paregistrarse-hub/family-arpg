import { finishPlanetPlate, floorVariation } from './floor-finish.ts'
import { PLANET_DESIGN, PLANET_PHASES, planetEnemyPattern, type PlanetPatternId } from '../content/planet/catalog.ts'
import Phaser from 'phaser'
import type { DungeonMap, Point, Rectangle } from '../content/maps/types.ts'
import { inTiles, walkableTile } from '../domain/map-geometry.ts'
import { actorDepth } from './animation.ts'

const base = '/lab/espacio/media/'
const sceneKey = 'planet-stage-r03'
const bodyKey = (id: string) => 'planet-body-' + id
type Clip = { frames: string[]; frameMs: number[]; loop: boolean; pivot: [number, number] }
type Pose = 'idle' | 'move' | 'attack' | 'hurt' | 'death' | 'special'
const display: Record<string,number> = { 'alien-grunt':88, 'pulse-drone':104, 'alien-medic':115.2,
  'alien-technician':115.2, 'blade-scout':115.2, 'shield-tank':152.64,'forge-colossus':207.36,'sentinel-overseer':207.36,'mechanical-emperor':300 }

export function preloadPlanetPilot(scene: Phaser.Scene, map: DungeonMap) {
  if (!map.planetBiome) return
  const media=map.bestiary==='planet'?import.meta.env.BASE_URL+'art/planet/':base
  const path = media + 'assets/' + map.planetBiome + '/atlas'
  scene.load.atlas(sceneKey, path + '.png', path + '.json')
  scene.load.json('planet-layout', media + 'environment-placements.json')
  for (let i=0;i<3;i++) scene.load.image('planet-margin-'+i,media+'environment/'+map.planetBiome+'/margin-'+i+'.png')
  const ids = new Set(map.encounters.flatMap(pack => pack.fixedPatrol?.map(member => member.enemyId) ?? []))
  if (map.encounters.some(pack=>pack.boss) || ids.has('alien-technician')) ids.add('pulse-drone')
  for (const id of ids) {
    const key = bodyKey(id), path = media + 'assets/' + id + '/'
    scene.load.atlas(key, path+'atlas.png', path+'atlas.json')
    scene.load.json(key+'-clips', path+'clips.json')
  }
  if(map.bestiary!=='planet')scene.load.audio('planet-pilot-music', base + 'music/planet-'+map.planetBiome+'.ogg')
  if(map.bestiary!=='planet')scene.load.audio('planet-pilot-air', base + 'ambience/planet-ambience-'+map.planetBiome+'.ogg')
  const phase=PLANET_PHASES.find(phase=>phase.biome===map.planetBiome)
  const boss=PLANET_DESIGN.bosses.find(boss=>boss.id===phase?.boss)
  const effects=new Set([...(phase?.hazards.map(hazard=>hazard.pattern)??[]),...boss?.patterns??[],
    ...Array.from(ids,planetEnemyPattern).filter((id): id is PlanetPatternId=>id!==undefined)])
  for(const id of effects){
    scene.load.atlas('planet-fx-'+id,media+'effects/'+id+'/atlas.png',media+'effects/'+id+'/atlas.json')
    if(map.bestiary!=='planet')for(const cue of ['warning','impact'])scene.load.audio('planet-fx-'+id+'-'+cue,base+'sfx/planet-'+id+'-'+cue+'.ogg')
  }

}
export function planetScenery(scene: Phaser.Scene,map: DungeonMap) {
  const geo = map.geometry, size = geo.tileSize
  const terrain = scene.textures.exists(sceneKey) ? scene.textures.get(sceneKey) : undefined
  const palette = map.regions[0]?.palette
  const path = Phaser.Display.Color.HexStringToColor(palette?.path ?? '#486275').color
  const ground = Phaser.Display.Color.HexStringToColor(palette?.shade ?? '#242f45').color
  const plates = new Map<string,string>()
  if (terrain && palette) for (let n=0;n<3;n++) {
    if (map.planetBiome === 'landing' && n>0) break
    const id='path-'+n
    if(!terrain.has(id))continue
    const source=terrain.get(id)
    for(let pattern=0;pattern<4;pattern++){
      const side=source.cutWidth, key='planet-floor-plate-'+map.planetBiome+'-'+n+'-'+pattern
      let canvas:HTMLCanvasElement|undefined
      try {
        canvas=Phaser.Display.Canvas.CanvasPool.create2D(scene,side,side)
        const ctx=canvas.getContext('2d')
        if(!ctx||ctx.isContextLost?.())throw Error('Planet floor canvas unavailable')
        ctx.imageSmoothingEnabled=false
        ctx.drawImage(source.source.image as CanvasImageSource,source.cutX,source.cutY,source.cutWidth,source.cutHeight,0,0,side,side)
        finishPlanetPlate(ctx,palette,side,pattern)
        const composed=scene.textures.create(key,canvas)
        if(!composed)throw Error('Planet floor texture unavailable')
        composed.add('__BASE',0,0,0,side,side)
        composed.setFilter(Phaser.Textures.FilterMode.NEAREST)
        plates.set(id+':'+pattern,key)
      }catch{
        if(scene.textures.exists(key))scene.textures.remove(key)
        if(canvas)Phaser.Display.Canvas.CanvasPool.remove(canvas)
      }
    }
  }
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
    for(const key of plates.values())if(scene.textures.exists(key))scene.textures.remove(key)
  })
  let fallback: Phaser.GameObjects.Graphics | undefined
  for (let row = 0; row < geo.rows; row++) for (let col = 0; col < geo.columns; col++) {
    // Landing runway variants have different seams: keep its compatible straight tile.
    const seed = floorVariation(col,row)
    const variant = seed % 3
    const open = walkableTile(geo,col,row)
    const tile = open ? 'path-' + (map.planetBiome === 'landing' ? 0 : variant) : 'ground-' + variant
    if (terrain?.has(tile)) {
      const plate=open ? plates.get(tile+':'+(seed >>> 9 & 3)) : undefined
      scene.add.image((col + .5) * size,(row + .5) * size,plate ?? sceneKey,plate ? undefined : tile).setDisplaySize(size,size).setDepth(-4)
    } else {
      fallback ??= scene.add.graphics().setDepth(-4).setName('planet-floor-fallback')
      fallback.fillStyle(open ? path : ground).fillRect(col * size,row * size,size,size)
    }
  }
  // The R03 atlas includes authored directional borders and obstacle sprites.
  // Use the physical tile geometry rather than adding decorative colliders.
  const sides = [[0,-1],[1,0],[0,1],[-1,0]] as const
  if (terrain) for (let row=0;row<geo.rows;row++) for (let col=0;col<geo.columns;col++) {
    const x=(col+.5)*size,y=(row+.5)*size
    if (walkableTile(geo,col,row)) {
      for (const [direction,[dx,dy]] of sides.entries()) {
        const id='edge-'+direction
        if (!walkableTile(geo,col+dx,row+dy) && terrain.has(id))
          scene.add.image(x,y,sceneKey,id).setDisplaySize(size,size).setDepth(-3.9).setName('planet-edge')
      }
    } else if (geo.obstacles.some(rect=>inTiles(col,row,rect)) && terrain.has('obstacle')) {
      scene.add.image(x,y,sceneKey,'obstacle').setDisplaySize(size,size)
        .setDepth(-2.95).setName('planet-obstacle')
    }
  }
  const layout = scene.cache.json.get('planet-layout') as {phases?: Record<string, {id: string;position: Point}[]>} | undefined
  const props = layout?.phases?.[map.id.replace(/-(veteran|heroic|legendary)$/,'')]
  if (Array.isArray(props)) for (const prop of props) {
    if (prop?.position && Number.isFinite(prop.position.x) && Number.isFinite(prop.position.y) && scene.textures.exists('planet-' + prop.id))
      scene.add.image(prop.position.x,prop.position.y,'planet-' + prop.id).setDepth(-3)
  }
  for (const {position,assetId} of map.landmarks)
    if (assetId && terrain?.has(assetId)) scene.add.image(position.x,position.y,sceneKey,assetId).setDepth(-2)
}

export function planetGate(scene: Phaser.Scene, rect: Rectangle, tileSize: number) {
  const vertical = rect.height > rect.width
  const count = (vertical ? rect.height : rect.width) / tileSize
  const art = scene.add.container(rect.x,rect.y).setDepth(1).setName('planet-gate')
  if (!scene.textures.exists(sceneKey) || !scene.textures.get(sceneKey).has('gate')) {
    const panel = scene.add.graphics().fillStyle(0x32486e).fillRect(-rect.width / 2,-rect.height / 2,rect.width,rect.height)
      .lineStyle(3,0x83deea,.9).strokeRect(-rect.width / 2 + 2,-rect.height / 2 + 2,rect.width - 4,rect.height - 4)
    art.add(panel)
    return art
  }
  for(let n=0;n<count;n++){
    const at=(n-(count-1)/2)*tileSize
    const panel=scene.add.image(vertical?0:at,vertical?at:0,sceneKey,'gate')
      .setDisplaySize(tileSize,tileSize).setRotation(vertical?Math.PI/2:0)
    art.add(panel)
  }
  return art
}

/** Cosmetic impact only. Collision, damage and hostile contours remain in the AI. */
export function planetEnemyImpact(scene: Phaser.Scene, id: PlanetPatternId, at: Point) {
  const key='planet-fx-'+id
  if (!scene.textures.exists(key)) return
  const frames=Array.from({length:6},(_,i)=>'impact/'+String(i).padStart(2,'0'))
  if (!frames.every(frame=>scene.textures.get(key).has(frame))) return
  const image=scene.add.image(at.x,at.y,key,frames[0]).setDisplaySize(48,48)
    .setDepth(2.6).setName('planet-enemy-impact')
  let index=0
  scene.time.addEvent({delay:55,repeat:5,callback:()=>{
    if (!image.scene) return
    if (++index===frames.length) image.destroy()
    else image.setFrame(frames[index]!)
  }})
}

export class PlanetEnemyView {
  private image?: Phaser.GameObjects.Image
  private readonly clips?: Record<string,Clip>
  constructor(private readonly scene: Phaser.Scene, private readonly id: string) {
    this.clips = scene.cache.json.get(bodyKey(id)+'-clips') as Record<string,Clip> | undefined
  }
  draw(at: Point, pose: Pose, elapsed: number, facing: number, duration?: number) {
    const direction = facing<0?'west':'east'
    const clip=this.clips?.[direction+'/'+pose] ?? (pose==='special'?this.clips?.[direction+'/attack']:undefined)
    const key = bodyKey(this.id)
    if (!clip || !Array.isArray(clip.frames) || !Array.isArray(clip.frameMs) || !clip.frames.length ||
      clip.frames.length !== clip.frameMs.length || !Array.isArray(clip.pivot) || clip.pivot.length !== 2 ||
      !clip.pivot.every(Number.isFinite) || !this.scene.textures.exists(key)) { this.hide(); return false }
    const total=clip.frameMs.reduce((sum,ms)=>sum+ms,0)
    if (!(total > 0) || !Number.isFinite(total)) { this.hide(); return false }
    let time=Math.max(0,elapsed)*(duration ? total/duration : 1)
    if(clip.loop)time%=total
    let i=0
    while(i<clip.frameMs.length-1 && time>=clip.frameMs[i]!){time-=clip.frameMs[i]!;i++}
    const frame = clip.frames[i]
    if (!frame || !this.scene.textures.get(key).has(frame)) { this.hide(); return false }
    const image = this.image ??= this.scene.add.image(0,0,key,frame).setName(this.id)
    image.setFrame(frame).setOrigin(clip.pivot[0]/image.width,clip.pivot[1]/image.height)
      .setPosition(at.x,at.y+7).setDisplaySize(display[this.id]??115,display[this.id]??115)
      .setVisible(true).setDepth(actorDepth(at.y))
    return true
  }
  hide(){this.image?.setVisible(false)}
  destroy(){this.image?.destroy()}
}
