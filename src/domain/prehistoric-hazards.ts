import type { Point, Rectangle } from '../content/maps/types.ts'

export interface PrehistoricTarget { id: string; position: Point; alive: boolean; zone: string }
interface TimedHazard { id: string; zone: string; startsAt: number; warningMs: number }
export interface Herd extends TimedHazard {
  kind: 'herd'; from: Point; to: Point; durationMs: number; lengthFraction: number; radius: number; damage: number
}
export interface Meteor extends TimedHazard {
  kind: 'meteor'; center: Point; impactMs: number; blastMs: number
  impactRadius: number; blastRadius: number; impactDamage: number; blastDamage: number; oncePerHero?: boolean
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
  private latestCompletedHerd = new Map<string, number>()
  private completedCount = 0
  private hitsByHero = new Map<string, number>()

  get completedHerdIds() { return [...this.latestCompletedHerd.keys()] }
  get herdHitsPerHero() { return Object.fromEntries(this.hitsByHero) as Readonly<Record<string, number>> }
  private hits = 0

  get statistics() { return { herdEventsCompleted: this.completedCount, herdHits: this.hits } }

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
      const wasObserved = this.observedHerds.delete(occurrence)
      if (event.kind === 'herd' && party.length && wasObserved &&
        event.startsAt > (this.latestCompletedHerd.get(event.id) ?? -Infinity)) {
        this.latestCompletedHerd.set(event.id,event.startsAt)
        this.completedCount++
      }
      return
    }
    if (cue === 'waiting' || cue === 'warning') return

    const type: PrehistoricImpact = event.kind === 'herd' ? 'herd' : cue === 'impact' ? 'meteor-impact' : 'meteor-blast'
    const key = occurrence + (event.kind === 'meteor' && event.oncePerHero ? 'meteor-impact' : type)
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
      if (type === 'herd') {
        this.hits++
        this.hitsByHero.set(p.id, (this.hitsByHero.get(p.id) ?? 0) + 1)
      }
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

export type PrehistoricHerdKind = 'gallimimus-herd' | 'gallimimus-herd-scripted'
export type PrehistoricPulseKind = 'amber-resin-pool' | 'mud-burst' | 'falling-rocks' | 'magma-geyser' | 'lava-splash-edge' | 'lava-cracks'
interface Placement { id: string; zone: string }
interface Timing { offsetMs?: number; periodMs?: number; triggerRadius?: number }
export interface HerdPlacement extends Placement, Timing {
  kind: PrehistoricHerdKind; from: Point; to: Point; count?: number
}
export interface MeteorPlacement extends Placement, Timing {
  kind: 'meteor-shower'; position: Point; radius?: number
}
export interface PulsePlacement extends Placement, Timing {
  kind: PrehistoricPulseKind; position: Point; radius?: number
}
export interface LavaPlacement extends Placement {
  kind: 'lava-river'; area: Rectangle; safe?: readonly Rectangle[]
}
export type PrehistoricHazardPlacement = HerdPlacement | MeteorPlacement | PulsePlacement | LavaPlacement
export const isHerd = (p: PrehistoricHazardPlacement): p is HerdPlacement =>
  p.kind === 'gallimimus-herd' || p.kind === 'gallimimus-herd-scripted'

/** Balance starts at conservative values; the logical shape and the ear/eye warning do not depend on frame assets. */
export const pulseSettings = {
  'amber-resin-pool': { radius: 61, warningMs: 0, activeMs: 0, periodMs: 0, damage: 2, color: 0xffc258 },
  'mud-burst': { radius: 45, warningMs: 1050, activeMs: 250, periodMs: 5900, damage: 8, color: 0xe9a64c },
  'falling-rocks': { radius: 42, warningMs: 950, activeMs: 230, periodMs: 5300, damage: 10, color: 0xf2ba78 },
  'magma-geyser': { radius: 51, warningMs: 1050, activeMs: 370, periodMs: 5200, damage: 13, color: 0xff8e64 },
  'lava-splash-edge': { radius: 35, warningMs: 850, activeMs: 300, periodMs: 5400, damage: 8, color: 0xff986f },
  'lava-cracks': { radius: 50, warningMs: 1000, activeMs: 280, periodMs: 5700, damage: 12, color: 0xff8e64 },
} as const

export function placementOrigin(p: PrehistoricHazardPlacement): Point {
  if (isHerd(p)) return { x: (p.from.x + p.to.x) / 2, y: (p.from.y + p.to.y) / 2 }
  if (p.kind === 'lava-river') return { x: p.area.x + p.area.width / 2, y: p.area.y + p.area.height / 2 }
  return p.position
}

export function hazardTiming(p: HerdPlacement | MeteorPlacement | PulsePlacement) {
  if (isHerd(p)) return { delay: p.offsetMs ?? 250, repeat: p.periodMs ?? 0 }
  if (p.kind === 'meteor-shower') return { delay: p.offsetMs ?? 2300, repeat: p.periodMs ?? 6300 }
  return { delay: p.offsetMs ?? 900, repeat: p.periodMs ?? pulseSettings[p.kind].periodMs }
}

export function buildHazard(p: HerdPlacement | MeteorPlacement | LavaPlacement, startsAt: number, damageScale: number): PrehistoricHazard {
  const { id, zone } = p
  if (isHerd(p)) return { id, zone, kind: 'herd', startsAt, from: p.from, to: p.to, warningMs: 1250,
    durationMs: Math.max(850, Math.hypot(p.from.x - p.to.x, p.from.y - p.to.y) / .55),
    radius: 17, lengthFraction: .17, damage: 12 * damageScale }
  if (p.kind === 'lava-river') return { id, zone, kind: 'lava', area: p.area, safe: p.safe ?? [], intervalMs: 780, damage: 9 * damageScale }
  const impactRadius = p.radius ?? 34
  return { id, zone, kind: 'meteor', startsAt, center: p.position, warningMs: 1280,
    impactMs: 125, blastMs: 245, impactRadius, blastRadius: impactRadius + 23,
    impactDamage: 15 * damageScale, blastDamage: 7 * damageScale, oncePerHero: true }
}

/** Left/top anchored exact half-open lava geometry. Bridge intersections are subtracted before drawing. */
export function lavaVisibleAreas(area: Rectangle, safe: readonly Rectangle[]): Rectangle[] {
  return safe.reduce<Rectangle[]>((areas, s) => areas.flatMap(a => {
    const left = Math.max(a.x, s.x), top = Math.max(a.y, s.y)
    const right = Math.min(a.x + a.width, s.x + s.width), bottom = Math.min(a.y + a.height, s.y + s.height)
    if (left >= right || top >= bottom) return [a]
    return [
      { x: a.x, y: a.y, width: a.width, height: top - a.y },
      { x: a.x, y: bottom, width: a.width, height: a.y + a.height - bottom },
      { x: a.x, y: top, width: left - a.x, height: bottom - top },
      { x: right, y: top, width: a.x + a.width - right, height: bottom - top },
    ].filter(r => r.width > 0 && r.height > 0)
  }), [area])
}
