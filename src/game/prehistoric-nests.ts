import { prehistoricSound } from '../audio/game-audio.ts'
import type Phaser from 'phaser'
import type { Point } from '../content/maps/types.ts'
import { ENEMIES } from '../content/combat.ts'
import { prehistoricNestLife, NEST_WAVE_DELAY, PREHISTORIC_NEST_IDS, prehistoricNestWave, type NestId } from '../domain/prehistoric-masteries.ts'
import { ENEMY_LIFE } from './arena.ts'
import { Enemy } from './enemy.ts'
import type { Player } from './player.ts'

const TEXTURE = 'prehistoric-nest-status'
export function preloadPrehistoricNests(scene: Phaser.Scene): void {
  if (!scene.textures.exists(TEXTURE)) {
    const path = `${import.meta.env.BASE_URL}assets/wildverse/prehistoric-nests/nest-status`
    scene.load.atlas(TEXTURE, path + '.png', path + '.json')
  }
}


interface Nest {
  id: NestId
  at: Point
  damaged?: boolean
  status: 'pending' | 'active' | 'complete' | 'lost'
  view: Phaser.GameObjects.Graphics
  label: Phaser.GameObjects.Text
  badge?: Phaser.GameObjects.Image
}

/** Challenge-only objective. Nest actors go only into AI targets, never into
 * companions, opponent lists, scenery collision, hazards, or XP/loot award. */
export class PrehistoricNests {
  private readonly nests: readonly Nest[]
  private index = 0
  private active?: Enemy
  private secondReady?: number
  private secondOpen = false
  private previousHealth?: number
  private readonly maxLife: number

  constructor(private readonly scene: Phaser.Scene, anchors: readonly Point[], party: number,private readonly space=false) {
    this.maxLife = prehistoricNestLife(party)
    if (anchors.length !== PREHISTORIC_NEST_IDS.length) throw Error('Se requieren exactamente tres nidos.')
    this.nests = PREHISTORIC_NEST_IDS.map((id, i) => {
      const at = anchors[i]!
      const view = scene.add.graphics().setPosition(at.x, at.y).setDepth(3.2)
      const label = scene.add.text(at.x, at.y - 36, '', {
        color: '#ffffff', fontSize: '13px', backgroundColor: '#171311', padding: { x: 4, y: 2 },
      }).setDepth(3.3).setOrigin(.5, 1)
      const badge = space?scene.add.image(at.x,at.y,'planet-stage-r03','shield-generator').setDisplaySize(78,78).setOrigin(.5,.8).setDepth(3.2):scene.textures.exists(TEXTURE) ? scene.add.image(at.x + 30, at.y, TEXTURE, 'nest-inactive').setDisplaySize(22, 22).setDepth(3.2) : undefined
      const nest = { id, at, view, label, badge, status: 'pending' as const }
      this.paint(nest)
      return nest
    })
  }

  get objective(): Point | undefined { return this.nests[this.index]?.at }

  get targets(): readonly Enemy[] { return this.active?.alive ? [this.active] : [] }

  get statistics() {
    return {
      completedNestIds: this.nests.filter(nest => nest.status === 'complete').map(nest => nest.id),
      ...(this.space?{generatorsDamaged:this.nests.filter(n=>n.damaged).length}:{}),
      nestsDestroyed: this.nests.filter(nest => nest.status === 'lost').length,
    }
  }

  allows(encounterId: string): boolean {
    const nest = this.nests.findIndex(n => prehistoricNestWave(n.id, 1) === encounterId || prehistoricNestWave(n.id, 2) === encounterId)
    if (nest < 0 || nest < this.index) return true
    if (nest !== this.index || !this.active) return false
    return prehistoricNestWave(this.nests[nest]!.id, 1) === encounterId || this.secondOpen
  }

  update(players: readonly Player[], cleared: readonly string[], time: number): void {
    const nest = this.nests[this.index]
    if (!nest) return
    if (!this.active) {
      if (!players.some(p => p.alive && Math.hypot(nest.at.x - p.position.x, nest.at.y - p.position.y) <= 150)) return
      this.active = new Enemy(this.scene, { x: nest.at.x, y: nest.at.y, life: ENEMY_LIFE, archetype: 'basic' }, this.maxLife / ENEMIES.basic.life)
      this.active.body.moves = false
      this.active.body.immovable = true
      nest.status = 'active'
      if(!this.space)prehistoricSound('nest-wave',{priority:3,gain:.62})
      this.previousHealth = undefined
    }
    const hp = this.active.life
    const firstCleared = cleared.includes(prehistoricNestWave(nest.id, 1))
    if (firstCleared) this.secondReady ??= time + this.waveDelay
    const opening = !this.secondOpen && this.secondReady !== undefined && time >= this.secondReady
    if (opening) {
      this.secondOpen = true
      if(!this.space)prehistoricSound('nest-wave',{priority:3,gain:.62})
    }
    if (hp<this.maxLife)nest.damaged=true
    if (!this.space && this.previousHealth !== undefined && hp < this.previousHealth) prehistoricSound('nest-damage',{priority:3,gain:.52,cooldownMs:380})
    if (hp <= 0) nest.status = 'lost'
    if (hp !== this.previousHealth || opening || (firstCleared && this.secondReady === time + this.waveDelay)) {
      this.paint(nest, hp, this.secondOpen ? 'Oleada 2/2' : firstCleared ? 'Próxima oleada' : 'Oleada 1/2')
      this.previousHealth = hp
    }
    if (!cleared.includes(prehistoricNestWave(nest.id, 2))) return
    if (hp > 0) nest.status = 'complete'
    this.paint(nest)
    this.active.destroy()
    this.active = undefined
    this.secondReady = undefined
    this.secondOpen = false
    this.index++
  }

  private get waveDelay(){return this.space?1800:NEST_WAVE_DELAY}

  private paint(nest: Nest, life = this.maxLife, wave?: string): void {
    const { view, label, status, id } = nest
    const color = status === 'lost' ? 0xf97373 : status === 'complete' ? 0xb9ed86 : status === 'active' ? 0xffc66b : 0x9ca3af
    view.clear().fillStyle(0x26160d, .7).fillEllipse(0, 3, 37, 22)
      .lineStyle(2, color, .95).strokeEllipse(0, 2, 38, 23)
    if (!this.space&&status !== 'lost') view.fillStyle(0xffe6ae, .95).fillEllipse(-6, -2, 7, 11).fillEllipse(3, -4, 8, 12).fillEllipse(9, 1, 6, 9)
    if (status === 'active') {
      view.fillStyle(0x150b08, .95).fillRect(-20, -23, 40, 6)
      view.fillStyle(color, 1).fillRect(-19, -22, Math.ceil(38 * life / this.maxLife), 4)
    }
    if(this.space)nest.badge?.setAlpha(status==='lost'?.3:1)
    else nest.badge?.setFrame(status === 'lost' ? 'nest-destroyed' : status === 'pending' ? 'nest-inactive' : `nest-${status}`)
    const state = status === 'active' ? wave : status === 'complete' ? 'Protegido' : status === 'lost' ? 'Perdido' : 'Sin activar'
    label.setText(`${this.space?'Generador':'Nido'} ${id.at(-1)} · ${state}`)
  }

  destroy(): void {
    this.active?.destroy()
    this.active = undefined
    for (const { view, label, badge } of this.nests) { view.destroy(); label.destroy(); badge?.destroy() }
    if (this.scene.textures.exists(TEXTURE)) this.scene.textures.remove(TEXTURE)
  }
}
