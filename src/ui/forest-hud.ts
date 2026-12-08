import { WORLDS, campaignIdentity } from '../content/worlds.ts'
import { dungeonMap } from '../content/maps/index.ts'
import { FOREST, FOREST_ENCOUNTERS } from '../content/forest.ts'
import type { CombatStats } from '../domain/combat.ts'
import { forestXp } from '../domain/forest.ts'
import type { ArenaView, Phase } from '../game/arena-scene.ts'
import { find } from './dom.ts'

export function createForestHud(names: readonly string[]) {
  const objective = find('#forest-objective')
  const bossPanel = find('#forest-boss')
  const bossName = find('#forest-boss-name')
  const bossLife = find('#forest-boss-life')
  const tell = find('#forest-boss-tell')
  const results = find('#forest-results')
  const summary = find('#forest-results-summary')
  const route = find('#result-route')
  const players = find('#forest-results-players')
  const party = find('#forest-results-party')
  const number = new Intl.NumberFormat('es', { maximumFractionDigits: 0 })
  let renderedRun: string | undefined

  function row(name: string, { damage, received, downs, revives }: CombatStats): HTMLTableRowElement {
    const tr = document.createElement('tr')
    const heading = document.createElement('th')
    heading.scope = 'row'
    heading.textContent = name
    tr.append(heading)
    for (const stat of [damage, received, downs, revives]) {
      const field = document.createElement('td')
      field.textContent = number.format(stat)
      tr.append(field)
    }
    return tr
  }

  return (view: ArenaView) => {
    const { forest, dungeon } = view
    if (!forest && !dungeon) return
    const encounter = forest && FOREST_ENCOUNTERS[forest.encounter]
    if (forest && encounter) {
      const title = `Encuentro ${forest.encounter + 1}/${FOREST_ENCOUNTERS.length} · ${encounter.title}`
      const progress = view.phase === 'victory' ? 'Aventura completada' : view.phase === 'checkpoint' ? 'Punto de control alcanzado' :
        encounter.waves[forest.wave]!.boss ? encounter.objective : `Oleada ${forest.wave + 1}/${encounter.waves.length} · ${encounter.objective}`
      const text = `${title} · ${progress}`
      if (objective.textContent !== text) objective.textContent = text
    }
    const boss = dungeon?.boss ?? forest?.boss
    bossPanel.hidden = !boss
    if (boss) {
      const title = dungeon?.boss?.name ?? encounter?.title ?? ''
      const name = boss.phase ? `${title} · Fase ${boss.phase}/2` : title
      if (bossName.textContent !== name) bossName.textContent = name
    }
    const ratio = boss && boss.maximum > 0 ? Math.max(0, Math.min(1, boss.life / boss.maximum)) : 0
    const fill = String(ratio)
    const maximum = boss?.maximum || 100
    const hp = String(maximum * ratio)
    if (bossLife.getAttribute('aria-valuemax') !== String(maximum)) bossLife.setAttribute('aria-valuemax', String(maximum))
    if (bossLife.getAttribute('aria-valuenow') !== hp) bossLife.setAttribute('aria-valuenow', hp)
    if (bossLife.style.getPropertyValue('--boss-health') !== fill) {
      bossLife.style.setProperty('--boss-health', fill)
    }
    if (tell.textContent !== (boss?.tell ?? '')) tell.textContent = boss?.tell ?? ''

    const result = dungeon?.result ?? forest?.result
    results.hidden = !result
    route.hidden = !result || !dungeon || !campaignIdentity(dungeon.map.id)
    if (result && renderedRun !== result.run) {
      renderedRun = result.run
      const seconds = Math.floor(result.elapsed / 1000)
      const time = `${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, '0')} s`
      const stats = 'stats' in result ? result.stats : result.players
      const identity = dungeon && campaignIdentity(dungeon.map.id)
      if (identity) {
        const phases = WORLDS[identity.world].phases
        const current = phases.findIndex(phase => phase.id === identity.phase)
        route.replaceChildren(...phases.map((phase, index) => {
          const entry = document.createElement('li')
          entry.textContent = dungeonMap(phase.id)!.name
          entry.dataset.state = index === current ? 'current' : index < current ? 'previous' : 'later'
          if (index === current) entry.setAttribute('aria-current', 'step')
          return entry
        }))
      }
      const metrics = dungeon && 'chests' in result
        ? [['Zonas', `${dungeon.completed}/${dungeon.map.zones.length}`], ['Cofres', `${result.chests.length}/${dungeon.map.chests.length}`],
          ['Tiempo', time], ['XP por participante', number.format(dungeon.xp)]]
        : [['Encuentros', `${FOREST_ENCOUNTERS.length}/${FOREST_ENCOUNTERS.length}`], ['Tiempo', time],
          ['XP por participante', number.format(forestXp(forest!.result!))]]
      summary.replaceChildren(...metrics.map(([label, amount]) => {
        const metric = document.createElement('span')
        const value = document.createElement('b')
        value.textContent = amount!
        metric.append(value, label!)
        return metric
      }))
      players.replaceChildren(...stats.map((stats, index) => row(names[index]!, stats)))
      const total = stats.reduce((sum, stats) => ({
        damage: sum.damage + stats.damage, received: sum.received + stats.received,
        downs: sum.downs + stats.downs, revives: sum.revives + stats.revives,
      }), { damage: 0, received: 0, downs: 0, revives: 0 })
      party.replaceChildren(row('Equipo', total))
    }
  }
}

export function forestMessage(phase: Phase, encounterIndex: number): { heading: string; detail: string } {
  const encounter = FOREST_ENCOUNTERS[encounterIndex]!
  if (phase === 'checkpoint') return {
    heading: 'Punto de control alcanzado',
    detail: `+${encounter.xp} XP por participante · El equipo se recupera al continuar.`,
  }
  if (phase === 'respite') return {
    heading: 'Oleada despejada',
    detail: 'Los aliados en pie recuperan parte de su vida y maná.',
  }
  if (phase === 'victory') return {
    heading: '¡Bosque encantado liberado!',
    detail: `+${FOREST.victoryXp} XP adicionales por la victoria.`,
  }
  if (phase === 'defeat') return {
    heading: 'El equipo ha caído',
    detail: `Volveréis al inicio de ${encounter.title.toLocaleLowerCase('es')} con la experiencia obtenida.`,
  }
  return { heading: 'Listos para jugar', detail: 'Moveos o atacad para empezar.' }
}
