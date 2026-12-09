// Pure presentation timing. No hit detection, damage, or combat state changes.
export type FrameTimeline = Readonly<{ ends: readonly number[]; duration: number }>
export function compileFrameTimeline(frameMs: readonly number[]): FrameTimeline {
  if (!Array.isArray(frameMs) || !frameMs.length || frameMs.length > 120) throw new RangeError('Invalid frame count')
  let duration = 0
  const ends = Array.from(frameMs, ms => {
    if (!Number.isFinite(ms) || ms < 1 || ms > 10000) throw new RangeError('Invalid frame duration')
    return duration += ms
  })
  return Object.freeze({ ends: Object.freeze(ends), duration })
}
function findFrame(timeline: FrameTimeline, time: number, start = 0, end = timeline.ends.length): number {
  let lo = start, hi = end - 1
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (time < timeline.ends[mid]!) hi = mid
    else lo = mid + 1
  }
  return lo
}
const safeTime = (elapsed: number) => Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0
// Looping clips restart; one-shots keep their last pose, including defeat.
export function candidateFrame(timeline: FrameTimeline, elapsed: number, loop: boolean): number {
  const age = safeTime(elapsed)
  return findFrame(timeline, loop ? age % timeline.duration : Math.min(age, timeline.duration))
}
// Map authoritative combat phase progress to an authored slice. Never infer
// the combat phase from an animation's playback time. End is exclusive.
export function candidatePhaseFrame(timeline: FrameTimeline, elapsed: number, phaseDuration: number, start: number, end: number): number {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start || end > timeline.ends.length ||
      !Number.isFinite(phaseDuration) || phaseDuration <= 0) throw new RangeError('Invalid phase slice')
  const before = start ? timeline.ends[start - 1]! : 0
  const length = timeline.ends[end - 1]! - before
  const progress = Math.min(1, safeTime(elapsed) / phaseDuration)
  return findFrame(timeline, before + progress * length, start, end)
}
