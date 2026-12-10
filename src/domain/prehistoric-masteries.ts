export const PREHISTORIC_NEST_IDS = ['nest-1', 'nest-2', 'nest-3'] as const
export const PREHISTORIC_TRIAD = ['trial-dimetrodon', 'trial-triceratops-elite', 'trial-ankylo'] as const
export type PrehistoricTrialId = 'prehistoria-habilidad' | 'prehistoria-cooperacion' | 'prehistoria-dominio'
export type NestId = typeof PREHISTORIC_NEST_IDS[number]
export const prehistoricNestLife = (party: number): number => party >= 3 ? 1200 : 900
export const NEST_WAVE_DELAY = 2500

interface PrehistoricTrialEvidence {
  stats: readonly { downs: number }[]
  herdEventsCompleted?: number
  herdHits?: number
  completedNestIds?: readonly string[]
  nestsDestroyed?: number
  trialEncounterIds?: readonly string[]
}

export function prehistoricChallengePassed(star: PrehistoricTrialId, snapshot: PrehistoricTrialEvidence): boolean {
  if (snapshot.stats.length < 1 || snapshot.stats.length > 3 || snapshot.stats.some(s => s.downs !== 0)) return false
  if (star === 'prehistoria-habilidad') return (snapshot.herdEventsCompleted ?? 0) >= 3 && snapshot.herdHits === 0
  if (star === 'prehistoria-cooperacion') return snapshot.stats.length >= 2 && snapshot.nestsDestroyed === 0 &&
    snapshot.completedNestIds?.length === 3 && PREHISTORIC_NEST_IDS.every(id => snapshot.completedNestIds?.includes(id)) || false
  if (star !== 'prehistoria-dominio') return false
  return snapshot.trialEncounterIds?.length === 3 && PREHISTORIC_TRIAD.every((id, i) => snapshot.trialEncounterIds?.[i] === id)
}

export function prehistoricNestWave(id: NestId, wave: 1 | 2): string { return `${id}-wave-${wave}` }
