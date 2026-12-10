/** QA04: presentation only; never used to determine cast availability. */
export type HudState = 'down' | 'reviving' | 'ready' | 'mana' | 'cooldown'
export function combatStatus(life: number, mana: number, cost: number, ready: boolean, revive: number): { state: HudState; label: string } {
  if (revive > 0) return { state: 'reviving', label: `Revivir ${Math.min(100, Math.floor(revive * 100))}%` }
  if (life <= 0) return { state: 'down', label: 'Caído' }
  if (ready) return { state: 'ready', label: 'Especial listo' }
  if (mana < cost) return { state: 'mana', label: `Falta maná (${cost})` }
  return { state: 'cooldown', label: 'En recarga' }
}
