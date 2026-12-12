import Phaser from 'phaser'
import { ArenaScene } from '../../src/game/arena-scene.ts'
import { ManagedPhaserGame } from '../../src/game/managed-phaser.ts'
import { planetPilotMap } from '../../src/content/planet/pilot.ts'
import { startDungeon } from '../../src/domain/dungeon.ts'
import { challengeCharacter } from '../../src/domain/campaign.ts'

const held=new Set()
const keys=['KeyA','KeyW','KeyS','KeyD','KeyJ','KeyK','KeyE']
window.addEventListener('keydown',e=>{ if(keys.includes(e.code)){e.preventDefault();held.add(e.code)} })
window.addEventListener('keyup',e=>held.delete(e.code))
window.addEventListener('blur',()=>held.clear())
const status=document.getElementById('status')
const soundButton=document.getElementById('sound')
let game, scene, audio=false, sounds=[]
function syncSound(){
  if(!scene?.sys.isActive() || !scene.cache.audio.exists('planet-pilot-music'))return
  if(!sounds.length)sounds=[scene.sound.add('planet-pilot-music',{loop:true,volume:.26}),scene.sound.add('planet-pilot-air',{loop:true,volume:.17})]
  for(const sample of sounds){if(audio&&!sample.isPlaying)sample.play(); else if(!audio)sample.stop()}
}
soundButton.onclick=()=>{audio=!audio;soundButton.textContent=audio?'Silenciar':'Activar sonido';soundButton.setAttribute('aria-pressed',String(audio));syncSound()}
function launch(party){
  game?.destroy(true)
  held.clear();sounds=[]
  const map=planetPilotMap(party,Number(document.getElementById('phase').value))
  const characters=['warrior','archer','mage'].slice(0,party).map((role,i)=>challengeCharacter({
    id:role,name:['Tigre','Panda','Dragón'][i],role,species:['tiger','panda','dragon'][i],
    color:['#eb9951','#73bcda','#b590e0'][i],skills:{},attributes:{},equipment:{},
    progression:{level:40,xp:0,points:0},
  },'prehistoria-habilidad'))
  let last=''
  class SpaceArena extends ArenaScene {
    preload(){this.loadErrors=[];this.load.on('loaderror',file=>this.loadErrors.push(file.key));super.preload()}
    create(){super.create(); if(this.loadErrors.length)status.textContent='Error de carga: '+this.loadErrors.join(', ');else syncSound()}
  }
  scene=new SpaceArena({characters,dungeon:{map,state:startDungeon(map,party,'space-lab'),recovered:false,save:async()=>true},
    commands:()=>{const axis=(p,i)=>Math.abs(p?.axes[i]??0)>.19?p.axes[i]:0
      const pads=Array.from(navigator.getGamepads()).filter(p=>p?.connected)
      return characters.map((_,i)=>i===0?{
        x:Number(held.has('KeyD'))-Number(held.has('KeyA')),y:Number(held.has('KeyS'))-Number(held.has('KeyW')),
        basic:held.has('KeyJ'),special:held.has('KeyK'),interact:held.has('KeyE'),
      }:{x:axis(pads[i-1],0),y:axis(pads[i-1],1),basic:!!pads[i-1]?.buttons[0]?.pressed,
        special:!!pads[i-1]?.buttons[1]?.pressed,interact:!!pads[i-1]?.buttons[2]?.pressed})},
    save:async()=>true,
  },view=>{
    const current=view.phase==='victory'?map.name+' completada':view.phase==='defeat'?'Equipo derrotado. Elige jugadores para reintentar.':
      'Zona '+((view.dungeon?.zone??0)+1)+' de 3 · '+party+(party===1?' jugador':' jugadores')
    if(current!==last){last=current;status.textContent=current}
  })
  game=new ManagedPhaserGame({type:Phaser.AUTO,parent:'game',scene:[scene],width:960,height:480,
    pixelArt:true,backgroundColor:'#101624',banner:false,physics:{default:'arcade'}})
}
document.getElementById('solo').onclick=()=>launch(1)
document.getElementById('trio').onclick=()=>launch(3)
