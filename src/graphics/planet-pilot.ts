import { PLANET_DESIGN, PLANET_PHASES } from '../content/planet/catalog.ts'
import Phaser from 'phaser'
import type { DungeonMap, Point, Rectangle } from '../content/maps/types.ts'
import { walkableTile } from '../domain/map-geometry.ts'
import { actorDepth } from './animation.ts'

const base = '/lab/espacio/media/'
const sceneKey = 'planet-stage-r03'
const bodyKey = (id: string) => 'planet-body-' + id
type Clip = { frames: string[]; frameMs: number[]; loop: boolean; pivot: [number, number] }
type Pose = 'idle' | 'move' | 'attack' | 'hurt' | 'death'
const display: Record<string,number> = { 'alien-grunt':88, 'pulse-drone':104, 'alien-medic':115.2,
  'alien-technician':115.2, 'blade-scout':115.2, 'shield-tank':152.64,'forge-colossus':207.36,'sentinel-overseer':207.36,'mechanical-emperor':300 }

export function preloadPlanetPilot(scene: Phaser.Scene, map: DungeonMap) {
  if (!map.planetBiome) return
  const media=map.bestiary==='planet'?import.meta.env.BASE_URL+'art/planet/':base
  const path = media + 'assets/' + map.planetBiome + '/atlas'
  scene.load.atlas(sceneKey, path + '.png', path + '.json')
  scene.load.json('planet-layout', media + 'environment-placements.json')
  for (let i=0;i<3;i++) scene.load.image('planet-margin-'+i,media+'environment/'+map.planetBiome+'/margin-'+i+'.png')
  for (const id of new Set(map.encounters.flatMap(pack => pack.fixedPatrol?.map(member => member.enemyId) ?? []).concat(map.encounters.some(pack=>pack.boss)?['pulse-drone']:[]))) {
    const key = bodyKey(id), path = media + 'assets/' + id + '/'
    scene.load.atlas(key, path+'atlas.png', path+'atlas.json')
    scene.load.json(key+'-clips', path+'clips.json')
  }
  if(map.bestiary!=='planet')scene.load.audio('planet-pilot-music', base + 'music/planet-'+map.planetBiome+'.ogg')
  if(map.bestiary!=='planet')scene.load.audio('planet-pilot-air', base + 'ambience/planet-ambience-'+map.planetBiome+'.ogg')
  const phase=PLANET_PHASES.find(phase=>phase.biome===map.planetBiome)
  const boss=PLANET_DESIGN.bosses.find(boss=>boss.id===phase?.boss)
  const effects=new Set([...(phase?.hazards.map(hazard=>hazard.pattern)??[]),...boss?.patterns??[]])
  for(const id of effects){
    scene.load.atlas('planet-fx-'+id,media+'effects/'+id+'/atlas.png',media+'effects/'+id+'/atlas.json')
    if(map.bestiary!=='planet')for(const cue of ['warning','impact'])scene.load.audio('planet-fx-'+id+'-'+cue,base+'sfx/planet-'+id+'-'+cue+'.ogg')
  }

}
export function planetScenery(scene: Phaser.Scene,map: DungeonMap) {
  const geo=map.geometry, size=geo.tileSize
  for (let row=0; row<geo.rows; row++) for(let col=0; col<geo.columns; col++) {
    // Landing runway variants have different seams: keep its compatible straight tile.
    const variant=(col*7+row*13)%3
    const tile = walkableTile(geo,col,row) ? 'path-'+(map.planetBiome==='landing'?0:variant) : 'ground-'+variant
    scene.add.image((col+.5)*size,(row+.5)*size,sceneKey,tile).setDisplaySize(size,size).setDepth(-4)
  }
  const layout = scene.cache.json.get('planet-layout') as {phases: Record<string, {id: string;position: Point}[]>}
  for (const { id, position } of layout.phases[map.id.replace(/-(veteran|heroic|legendary)$/,'')] ?? [])
    scene.add.image(position.x,position.y,'planet-'+id).setDepth(-3)
  for(const {position,assetId} of map.landmarks)
    if(assetId) scene.add.image(position.x,position.y,sceneKey,assetId).setDepth(-2)
}
export function planetGate(scene: Phaser.Scene, rect: Rectangle, tileSize: number) {
  const vertical = rect.height > rect.width
  const count = (vertical ? rect.height : rect.width) / tileSize
  const art = scene.add.container(rect.x,rect.y).setDepth(1).setName('planet-gate')
  for(let n=0;n<count;n++){
    const at=(n-(count-1)/2)*tileSize
    const panel=scene.add.image(vertical?0:at,vertical?at:0,sceneKey,'gate')
      .setDisplaySize(tileSize,tileSize).setRotation(vertical?Math.PI/2:0)
    art.add(panel)
  }
  return art
}

export class PlanetEnemyView {
  private image: Phaser.GameObjects.Image
  private readonly clips: Record<string,Clip>
  constructor(scene: Phaser.Scene, private readonly id: string) {
    const key=bodyKey(id)
    this.clips=scene.cache.json.get(key+'-clips') as Record<string,Clip>
    this.image=scene.add.image(0,0,key,'east/idle/00').setName(id).setVisible(false)
  }
  draw(at: Point, pose: Pose, elapsed: number, facing: number, duration?: number) {
    const clip=this.clips[(facing<0?'west':'east')+'/'+pose]
    if(!clip) return false
    const total=clip.frameMs.reduce((sum,ms)=>sum+ms,0)
    let time=Math.max(0,elapsed)*(duration ? total/duration : 1)
    if(clip.loop)time%=total
    let i=0
    while(i<clip.frameMs.length-1 && time>=clip.frameMs[i]!){time-=clip.frameMs[i]!;i++}
    this.image.setFrame(clip.frames[i]!).setOrigin(clip.pivot[0]/this.image.width,clip.pivot[1]/this.image.height)
      .setPosition(at.x,at.y+7).setDisplaySize(display[this.id]??115,display[this.id]??115)
      .setVisible(true).setDepth(actorDepth(at.y))
    return true
  }
  hide(){this.image.setVisible(false)}
  destroy(){this.image.destroy()}
}
