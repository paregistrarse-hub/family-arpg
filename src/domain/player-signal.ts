export type PlayerSignal =
  | { kind: 'basic' | 'special'; heading: number; cooldown: number; skill?: string }
  | { kind: 'hurt' | 'fall' | 'revive' | 'celebrate' }
