import type { Point, Rectangle } from '../content/maps/types.ts'

export interface PrehistoricTarget { id: string; position: Point; alive: boolean; zone: string }
interface TimedHazard { id: string; zone: string; startsAt: number; warningMs: number }
export interface Herd extends TimedHazard {
  kind: 'herd'; from: Point; to: Point; durationMs: number; lengthFraction: number; radius: number; damage: number
}
export interface Meteor extends TimedHazard {
  kind: 'meteor'; center: Point; impactMs: number; blastMs: number
  impactRadius: number; blastRadius: number; impactDamage: number; blastDamage: number
}
export interface Lava {
  kind: 'lava'; id: string; zone: string; area: Rectangle; safe: readonly Rectangle[]; intervalMs: number; damage: number
}
export type PrehistoricHazard = Herd | Meteor | Lava
export type PrehistoricImpact = 'herd' | 'meteor-impact' | 'meteor-blast' | 'lava'
type Contact = (target: PrehistoricTarget, damage: number, kind: PrehistoricImpact, origin: Point) => boolean

const inside = (p: Point, r: Rectangle) =>
  p.x >= r.x && p.x < r.x + r.width && p.y >= r.y && p.y < r.y + r.height
const near = (a: Point, b: Point, radius: number) => (a.x-b.x)**2 + (a.y-b.y)**2 <= radius**2
const distanceAlong = (p: Point, a: Point, b: Point) => {
  const x = b.x-a.x, y = b.y-a.y, length2 = x*x + y*y
  const t = length2 ? Math.max(0, Math.min(1, ((p.x-a.x)*x + (p.y-a.y)*y) / length2)) : 0
  return { x: a.x + t*x, y: a.y + t*y }
}
/** Same shape and times for the visual warning and the damage check. */
export function prehistoricCue(event: PrehistoricHazard, now: number) {
  if (event.kind === 'lava') return 'active'
  const warningEnd = event.startsAt + event.warningMs
  if (now < event.startsAt) return 'waiting'
  if (now < warningEnd) return 'warning'
  if (event.kind === 'herd') return now < warningEnd + event.durationMs ? 'active' : 'ended'
  if (now < warningEnd + event.impactMs) return 'impact'
  return now < warningEnd + event.impactMs + event.blastMs ? 'blast' : 'ended'
}

/** The renderer and the hit test share the same moving capsule. */
export function prehistoricHerdSegment(event: Herd, now: number) {
  const progress = Math.max(0, Math.min(1, (now-event.startsAt-event.warningMs) / event.durationMs))
  const point = (t: number) => ({
    x: event.from.x + (event.to.x-event.from.x)*t,
    y: event.from.y + (event.to.y-event.from.y)*t,
  })
  return { from: point(Math.max(0, progress-event.lengthFraction)), to: point(progress), radius: event.radius }
}

/** Per expedition; the scene supplies real party positions and accepts or rejects damage. */
export class PrehistoricHazardRun {
  private contacts = new Map<string, Set<string>>()
  private lavaReady = new Map<string, Map<string, number>>()
  private observedHerds = new Set<string>()
  private completedHerds = new Set<string>()
  private hits = 0

  get statistics() { return { herdEventsCompleted: this.completedHerds.size, herdHits: this.hits } }

  update(event: PrehistoricHazard, targets: readonly PrehistoricTarget[], now: number, contact: Contact) {
    const cue = prehistoricCue(event, now)
    const party = targets.filter(p => p.alive && p.zone === event.zone)
    if (event.kind === 'lava') {
      let ready = this.lavaReady.get(event.id)
      if (!ready) this.lavaReady.set(event.id, ready = new Map())
      for (const p of party) {
        if (!inside(p.position, event.area) || event.safe.some(zone => inside(p.position, zone)) ||
          now < (ready.get(p.id) ?? -Infinity)) continue
        ready.set(p.id, now + event.intervalMs)
        contact(p, event.damage, 'lava', p.position)
      }
      return
    }

    const occurrence = JSON.stringify([event.id, event.startsAt])
    if (event.kind === 'herd' && cue === 'active' && party.length) this.observedHerds.add(occurrence)
    if (cue === 'ended') {
      if (event.kind === 'herd' && party.length && this.observedHerds.delete(occurrence)) this.completedHerds.add(occurrence)
      else this.observedHerds.delete(occurrence)
      return
    }
    if (cue === 'waiting' || cue === 'warning') return

    const type: PrehistoricImpact = event.kind === 'herd' ? 'herd' : cue === 'impact' ? 'meteor-impact' : 'meteor-blast'
    const key = occurrence + type
    let used = this.contacts.get(key)
    if (!used) this.contacts.set(key, used = new Set())
    const segment = event.kind === 'herd' ? prehistoricHerdSegment(event, now) : undefined
    for (const p of party) {
      if (used.has(p.id)) continue
      const origin = event.kind === 'meteor' ? event.center : distanceAlong(p.position, segment!.from, segment!.to)
      const radius = event.kind === 'herd' ? event.radius : cue === 'impact' ? event.impactRadius : event.blastRadius
      if (!near(p.position, origin, radius)) continue
      const damage = event.kind === 'herd' ? event.damage : cue === 'impact' ? event.impactDamage : event.blastDamage
      if (!contact(p, damage, type, origin)) continue
      used.add(p.id)
      if (type === 'herd') this.hits++
    }
  }

  /** Scheduler calls once it removes an expired event. Counted results stay for mastery. */
  forget(event: Herd | Meteor) {
    const occurrence = JSON.stringify([event.id, event.startsAt])
    this.observedHerds.delete(occurrence)
    this.contacts.delete(occurrence + 'herd')
    this.contacts.delete(occurrence + 'meteor-impact')
    this.contacts.delete(occurrence + 'meteor-blast')
  }
}
