import type Phaser from 'phaser'
import type { ClassId, SpeciesId } from '../content/characters.ts'
import { WIDTH, HEIGHT } from '../game/arena.ts'
import { DIRECTIONS, type Direction, type Pose } from './animation.ts'
import { CharacterView } from './character-view.ts'
import type { CharacterResources, GraphicsMode } from './resources.ts'

export interface PreviewOptions {
  species: SpeciesId
  role: ClassId
  pose: Pose
  direction: Direction
  speed: number
  overlay: boolean
  reference?: boolean
  effect?: string
}

export class GraphicsPreview {
  private view: CharacterView
  private heading: number

  constructor(scene: Phaser.Scene, resources: CharacterResources, private options: PreviewOptions, mode: GraphicsMode) {
    this.heading = DIRECTIONS.indexOf(options.direction) * Math.PI / 2
    const alive = options.pose !== 'downed' && options.pose !== 'fall'
    this.view = new CharacterView(scene, resources, mode, { ...options, color: '#67edbc' }, 0x67edbc, 1, this.heading, alive, options.reference)
    this.view.animation.preview(options.pose, options.direction)
    if (options.effect && mode === 'final' && !options.reference) this.view.previewEffect(options.effect)
  }

  update(delta: number): string {
    const { pose } = this.view.animation
    this.view.render({
      position: { x: WIDTH / 2, y: HEIGHT / 2 }, heading: this.heading, moving: this.options.pose === 'move',
      alive: pose !== 'fall' && pose !== 'downed', flash: false, buffed: false, reviveRatio: 0,
    }, delta, this.options.speed, this.options.overlay)
    return this.view.variant + '|' + this.view.animation.pose + '|' + this.view.frame
  }
}
