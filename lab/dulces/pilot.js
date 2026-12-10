// Dev-server only, not imported by the game or Vite's production entry point.
import Phaser from 'phaser'
import { compileFrameTimeline,candidateFrame,candidatePhaseFrame } from '../../src/graphics/candidate-timing.ts'
import animations from '../../art-reference/candy-092/animation-e01-index.json'

const candidates = '../../art-reference/candy-092/'
const d01 = candidates + 'candidates-D01/assets/'
const e01 = candidates + 'candidates-E01/'
const ui = Object.fromEntries(['charge','audio','candidate','team','status'].map(id => [id, document.getElementById(id)]))
const WIDTH = 960, HEIGHT = 500
const lane = { start: 190, end: 875, y: 252, half: 48 }
const warningMs = 1550, impactMs = 450, recoveryMs = 900
const staticFrame = 'unicornio-malvado/idle/candidate/00'
const clips = animations.clips.filter(clip => clip.id === 'unicornio-malvado')
const clipKey = clip => 'unicorn-' + clip.clip
const timelines = new Map(clips.map(clip=>[clipKey(clip),compileFrameTimeline(clip.frameMs)]))
const pixel = Phaser.Math.Clamp
const setStatus = s => { ui.status.textContent = s }

class Meadow extends Phaser.Scene {
  preload() {
    this.load.image('meadow', d01 + 'terrain/sugar-meadow-floor.png')
    this.load.atlas('bestiary', d01+'bestiary/bestiario-candidato.png', d01+'bestiary/bestiario-candidato.json')
    for (const clip of clips) this.load.atlas(clipKey(clip), e01+clip.image, e01+clip.data)
    for (const [key, file] of Object.entries({
      meadowMusic:'music/praderas-de-azucar', warning:'sfx/unicornio-aviso',
      charge:'sfx/unicornio-embestida', impact:'sfx/unicornio-impacto',
    })) this.load.audio(key, d01 + 'audio/' + file + '.ogg')
    this.failures = []
    this.load.on('loaderror', file => this.failures.push(file.key))
  }

  create() {
    if (this.failures.length) {
      setStatus('No se pudo cargar: ' + this.failures.join(', '))
      return
    }
    this.clipFrames = new Map(clips.map(clip=>[clipKey(clip),this.textures.get(clipKey(clip)).getFrameNames().sort()]))
    if (clips.some(clip=>this.clipFrames.get(clipKey(clip)).length!==clip.frameMs.length)) {
      setStatus('No se pudo cargar: número de fotogramas incorrecto')
      return
    }
    this.add.tileSprite(0,0,WIDTH,HEIGHT,'meadow').setOrigin(0)
    this.add.rectangle(0,0,WIDTH,HEIGHT,0x24172d,.28).setOrigin(0)
    this.draw = this.add.graphics().setDepth(1)
    this.unicorn = this.add.image(lane.start-35,lane.y+10,'bestiary',staticFrame).setOrigin(.5,.8).setDepth(3)
    this.player = this.add.container(530,lane.y).setDepth(4)
    this.player.add([this.add.circle(0,0,13,0x2d617d).setStrokeStyle(3,0xffffff),this.add.text(0,-29,'P1',{fontSize:'14px',backgroundColor:'#22192a'}).setOrigin(.5)])
    this.team = this.add.container().setDepth(3).setVisible(false)
    for (const [label,x,y,fill] of [['P2',600,180,0x65549a],['P3',685,336,0x976048]])
      this.team.add([this.add.circle(x,y,13,fill).setStrokeStyle(3,0xffffff),this.add.text(x,y-29,label,{fontSize:'14px',backgroundColor:'#22192a'}).setOrigin(.5)])
    this.keys = this.input.keyboard.addKeys({left:37,right:39,up:38,down:40})
    this.hint = this.add.text(WIDTH/2,58,'',{backgroundColor:'#261831',color:'#fff',fontFamily:'system-ui',fontSize:'24px',padding:{x:12,y:6}}).setOrigin(.5).setDepth(5)
    this.phase = 'idle'
    this.music = this.sound.add('meadowMusic',{loop:true,volume:.26})
    this.listen = new AbortController()
    const {signal} = this.listen
    for (const key of ['charge','audio','candidate','team']) ui[key].disabled = false
    ui.charge.addEventListener('click',()=>this.begin(),{signal})
    window.addEventListener('keydown', event => {
      if(event.code !== 'Space' || event.repeat || event.target?.matches?.('button,input')) return
      event.preventDefault()
      this.begin()
    },{signal})
    ui.audio.addEventListener('click',()=>{
      this.soundOn = !this.soundOn
      ui.audio.setAttribute('aria-pressed',String(this.soundOn))
      ui.audio.textContent = this.soundOn ? 'Silenciar audio' : 'Activar audio'
      if (this.soundOn) this.music.play()
      else this.sound.stopAll()
    },{signal})
    ui.team.addEventListener('change',()=>this.team.setVisible(ui.team.checked),{signal})
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
      this.listen.abort()
      this.sound.stopAll()
      this.music.destroy()
    })
    setStatus('Listo. Modelo B02 por defecto; E01 solo se muestra al activar la comparación.')
  }

  play(name) {
    if (this.soundOn) this.sound.play(name,{volume:.65})
  }

  begin() {
    if (this.phase !== 'idle') return
    this.phase = 'warning'
    ui.charge.disabled = true
    this.phaseAt = this.time.now
    this.result = ''
    this.hint.setText('¡Embestida! Sal del carril.')
    setStatus('Aviso de embestida')
    this.play('warning')
  }

  overlapsLane(age, delta) {
    // Includes the 13 px radius of the visible player marker.
    const front = t => Phaser.Math.Linear(lane.start-35,lane.end,pixel(t/impactMs,0,1))
    const start = Math.max(lane.start,front(age-delta)-35)
    const end = Math.min(lane.end,front(age)+35)
    if (end < start) return false
    const dx = this.player.x - pixel(this.player.x,start,end)
    const dy = this.player.y - pixel(this.player.y,lane.y-lane.half,lane.y+lane.half)
    return dx*dx+dy*dy <= 13*13
  }

  update(time, delta) {
    if (!this.player) return
    const {left,right,up,down} = this.keys
    const x = Number(right.isDown)-Number(left.isDown)
    const y = Number(down.isDown)-Number(up.isDown)
    const step = Math.min(delta,50)*.235/(Math.hypot(x,y)||1)
    this.player.x = pixel(this.player.x+x*step,25,WIDTH-25)
    this.player.y = pixel(this.player.y+y*step,90,HEIGHT-25)
    let age = time - this.phaseAt
    if (this.phase === 'warning' && age >= warningMs) {
      this.phase = 'impact'
      this.phaseAt = time
      age = 0
      this.play('charge')
      this.hint.setText('')
    }
    if (this.phase === 'impact' && this.result !== 'Impacto' && this.overlapsLane(age,delta)) {
      this.result = 'Impacto'
      this.play('impact')
      this.hint.setText(this.result)
      setStatus(this.result)
    }
    if (this.phase === 'impact' && age >= impactMs) {
      this.phase = 'recovery'
      this.phaseAt = time
      age = 0
      this.result ||= 'Embestida esquivada'
      this.hint.setText(this.result)
      setStatus(this.result)
    }
    if (this.phase === 'recovery' && age >= recoveryMs) {
      this.phase = 'idle'
      ui.charge.disabled = false
      this.hint.setText('')
    }
    this.draw.clear()
    if (this.phase === 'warning' || this.phase === 'impact') {
      const top = lane.y-lane.half, height = 2*lane.half, width = lane.end-lane.start
      this.draw.fillStyle(0x371829,.74).fillRect(lane.start,top,width,height)
      this.draw.fillStyle(this.phase==='warning'?0xffd06a:0xf66c70,.32).fillRect(lane.start,top,width,height)
      this.draw.lineStyle(3,0xffedb5,1).strokeRect(lane.start,top,width,height)
      for (let at=lane.start+36;at<lane.end-18;at+=55) {
        this.draw.beginPath().moveTo(at-10,lane.y-12).lineTo(at+4,lane.y).lineTo(at-10,lane.y+12).strokePath()
      }
    }
    const chargeProgress = this.phase==='impact' ? pixel(age/impactMs,0,1) : Number(this.phase==='recovery')
    this.unicorn.x = Phaser.Math.Linear(lane.start-35,lane.end,chargeProgress)
    if (!ui.candidate.checked) {
      this.unicorn.setTexture('bestiary',staticFrame).setOrigin(.5,.8).setScale(1)
      return
    }
    const clip = clips.find(c=>c.clip===(this.phase==='idle'?'idle':'charge'))
    const key = clipKey(clip)
    const frames = this.clipFrames.get(key)
    const timeline = timelines.get(key)
    let index
    if (this.phase==='warning') index = candidatePhaseFrame(timeline,age,warningMs,0,2)
    else if (this.phase==='impact') index = candidatePhaseFrame(timeline,age,impactMs,2,4)
    else if (this.phase==='recovery') index = candidatePhaseFrame(timeline,age,recoveryMs,4,6)
    else index = candidateFrame(timeline,time,true)
    this.unicorn.setTexture(key,frames[index]).setOrigin(clip.pivot[0]/clip.cell,clip.pivot[1]/clip.cell).setScale(128/clip.cell)
  }
}
new Phaser.Game({
  type:Phaser.CANVAS, width:WIDTH, height:HEIGHT, parent:'arena', pixelArt:true,
  scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH}, scene:Meadow,
})
