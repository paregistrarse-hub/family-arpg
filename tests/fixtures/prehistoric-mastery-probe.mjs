import { PREHISTORIC_STARS } from '../../src/content/prehistoric/catalog.ts'
import { SKILLS } from '../../src/content/skills.ts'
import { challengeDungeon, challengePassed } from '../../src/domain/campaign.ts'
import { dungeonMap } from '../../src/content/maps/index.ts'
import { exerciseDungeon } from './dungeon-probe.mjs'
import { masteryCommand } from './prehistoric-mastery-driver.mjs'

export async function playPrehistoricMasteries() {
  const cases = [
    { index: 0, roles: ['archer'] },
    { index: 0, roles: ['archer', 'mage'] },
    { index: 0, roles: ['archer', 'archer', 'mage'] },
    { index: 1, roles: ['summoner', 'mage'] },
    { index: 1, roles: ['warrior', 'mage', 'summoner'] },
    { index: 2, roles: ['archer'] },
    { index: 2, roles: ['archer', 'mage'] },
    { index: 2, roles: ['archer', 'archer', 'mage'] },
  ]
  const output = []
  for (const { index, roles } of cases) {
    const { id: star, mapId } = PREHISTORIC_STARS[index]
    const characters = roles.map((role, i) => {
      const byKind = kind => SKILLS[role].filter(skill => skill.kind === kind).at(-1).id
      const skills = index === 1 && role === 'mage' ? { basic: 'ice-ray', special: 'chain-lightning' } :
        index === 1 && role === 'summoner' ? { basic: 'ghost-orb', special: 'ancestral-golem' } :
        { basic: byKind('basic'), special: byKind('special') }
      return { id: role+i, name: role+i, role, species: ['panda','dragon','tiger'][i],
        color: ['#33ff66','#9b55ff','#ffaa33'][i], equipment: {}, skills,
        progression: { level: 1, xp: 0, points: 0 }, attributes: {} }
    })
    const run = await exerciseDungeon(roles, { characters, mapId, star, challenge: true,
      normal: true, seed: 169, maxSteps: 18000, driver: index === 0 && roles.length === 2 ? undefined : masteryCommand, diagnostic: index === 1 })
    const { snapshot } = run
    const map = challengeDungeon(dungeonMap(mapId), star)
    output.push({
      star, size: roles.length, phase: run.phase, pass: challengePassed(star, map, snapshot),
      elapsed: Math.round(snapshot.elapsed / 1000), xp: run.xp, packIds: run.packs,
      downs: snapshot.stats.map(hero => hero.downs), herd: snapshot.herdEventsCompleted, hits: snapshot.herdHits,
      nests: snapshot.completedNestIds, destroyed: snapshot.nestsDestroyed, nestLife: run.nestLife,
      triad: snapshot.trialEncounterIds,
    })
  }
  return output
}
