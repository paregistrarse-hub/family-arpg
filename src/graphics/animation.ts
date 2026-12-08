import type { PlayerSignal } from '../domain/player-signal.ts'

export const DIRECTIONS = ['east', 'south', 'west', 'north'] as const
export type Direction = typeof DIRECTIONS[number]
export const POSES = ['idle', 'move', 'basic', 'special', 'hurt', 'fall', 'downed', 'revive', 'celebrate'] as const
export type Pose = typeof POSES[number]
export type ClipPose = Exclude<Pose, 'downed'>

const priority: Record<Pose, number> = {
  idle: 0, move: 0, basic: 1, special: 2, hurt: 3, celebrate: 4, revive: 5, fall: 6, downed: 6,
}

export const provisionalDuration: Record<ClipPose, number> = {
  idle: 1400, move: 420, basic: 260, special: 420, hurt: 210, fall: 400, revive: 480, celebrate: 720,
}

export function directionOf(heading: number): Direction {
  const turn = Math.round(heading / (Math.PI / 2))
  return DIRECTIONS[((turn % 4) + 4) % 4]!
}

export function loops(pose: Pose): boolean {
  return pose === 'idle' || pose === 'move'
}

export class CharacterAnimation {
  pose: Pose = 'idle'
  elapsed = 0
  revision = 0
  private cooldown = Infinity
  private finished = false
  direction: Direction

  constructor(direction: Direction, alive = true) {
    this.direction = direction
    if (!alive) this.preview('downed', direction)
  }

  signal(signal: PlayerSignal): boolean {
    const next = signal.kind
    if (this.pose === 'fall' || this.pose === 'downed') {
      if (next !== 'revive') return false
    } else if (next !== 'fall' && !this.finished && priority[next] < priority[this.pose]) return false

    this.preview(next, 'heading' in signal ? directionOf(signal.heading) : this.direction)
    if ('cooldown' in signal) this.cooldown = signal.cooldown
    return true
  }

  preview(pose: Pose, direction: Direction): void {
    this.pose = pose
    this.direction = direction
    this.elapsed = pose === 'downed' ? Infinity : 0
    this.cooldown = Infinity
    this.finished = false
    this.revision++
  }

  // The cap derives from an accepted cast. Changing clip speed never changes combat timing.
  advance(delta: number, heading: Direction, moving: boolean, speed: number,
    durationOf: (pose: ClipPose, direction: Direction) => number): void {
    if (this.pose === 'downed') return
    const resting = moving ? 'move' : 'idle'
    if (this.finished) this.preview(resting, heading)
    if (loops(this.pose) && (this.pose !== resting || this.direction !== heading)) this.preview(resting, heading)
    const duration = durationOf(this.pose, this.direction)
    this.elapsed += delta * Math.max(speed, duration / this.cooldown)
    if (this.elapsed < duration || loops(this.pose)) return
    if (this.pose === 'fall') {
      this.pose = 'downed'
      this.elapsed = duration
    } else {
      this.finished = true
      this.elapsed = duration
    }
  }
}

export function frameStep(elapsed: number, duration: number, count: number, loop: boolean): number {
  const step = Math.floor(elapsed / duration * count)
  return loop ? step : Math.min(count - 1, step)
}

export const actorDepth = (y: number) => 3.2 + Math.floor(y / 8) * 0.0016
