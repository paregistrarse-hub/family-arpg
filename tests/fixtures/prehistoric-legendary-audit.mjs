import Phaser from 'phaser'
import { ENEMIES } from '../../src/content/combat.ts'
import { dungeonMap } from '../../src/content/maps/index.ts'
import { PREHISTORIC_LEGENDARIES } from '../../src/content/prehistoric/rewards.ts'
import { prehistoricProfile } from '../../src/content/prehistoric/bestiary.ts'
import { adventureScale } from '../../src/domain/combat.ts'
import { ENEMY_LIFE, MAX_LIFE, MAX_MANA } from '../../src/game/arena.ts'
import { Enemy } from '../../src/game/enemy.ts'
import { Player } from '../../src/game/player.ts'
import { PrehistoricBoss } from '../../src/game/prehistoric-boss.ts'
import { Skills } from '../../src/game/skills.ts'

const sceneSizes = { width: 1280, height: 900, cellSize: 64, obstacles: [], revision: 0 }
const bossAt = { x: 745, y: 440 }
const delta = 1000 / 60
const WINDOW = 12000
const maps = ['prehistoria-fase-2', 'prehistoria-fase-4', 'prehistoria-fase-5']
const idle = { x:0, y:0, interact:false, basic:false, special:false }
const attributes = {
  warrior:{vitality:26,defense:24,strength:24,agility:4},
  archer:{vitality:22,defense:20,strength:30,agility:6},
  mage:{vitality:22,defense:20,power:29,agility:7},
  summoner:{vitality:24,defense:20,power:26,agility:8},
}
const definitions = maps.map(id => {
  const map = dungeonMap(id)
  const encounter = map.encounters.find(p => p.boss)
  return { boss: encounter.boss, zone: map.zones.find(z => z.id === encounter.zone) }
})

function runWindow(scene, { boss, zone }, weapon, count, edition, favorable) {
  const { id, kind, role, name } = weapon
  const party = adventureScale(1, zone.damage, count)
  const actor = new Enemy(scene, { ...bossAt, life: ENEMY_LIFE, archetype: boss.archetype },
    boss.life * party.bossLife / ENEMIES[boss.archetype].life, false, undefined, boss.appearance,
    sceneSizes, prehistoricProfile(boss.archetype, boss.appearance))
  actor.body.reset(bossAt.x, bossAt.y)
  if (role === 'warrior' && favorable) actor.life = actor.maxLife * .35
  const openingLife = actor.life
  const member = (rarity = 'epic') => ({
    id: role, name: role, role, species: 'panda', color: '#808080',
    progression: { level:40, xp:0, points:0 }, attributes: attributes[role], skills:{}, equipment:{weapon:'audit-weapon'},
    items:[{id:'audit-weapon',kind,level:40, rarity, upgrade:2, affixes:{ vitality:6, agility:6, luck:6 },
      ...(edition === 'legendary' && rarity === 'legendary' ? {variant:id} : {})}],
  })
  const start = () => ({
    x: bossAt.x - (role === 'warrior' ? 100 : role === 'archer' ? favorable ? 382 : 155 :
      role === 'mage' ? 170 : favorable ? 105 : 580), y: bossAt.y,
  })
  const playerAt = start()
  let hurt = 0, damage = 0, procs = 0, last = 0, defeatedAt, dormantImmune, patterns = 0
  const player = new Player(scene, { ...playerAt, life: MAX_LIFE, mana: MAX_MANA, heading: 0 }, 0xaaffff, 1, member(edition === 'epic' ? 'epic' : 'legendary'),
    () => {}, amount => { hurt += amount })
  // Equal legendary affixes/stats, but no Forest or Prehistory proc. Isolates
  // the exclusive effect from the independently existing rarity premium.
  if (edition === 'rarity-only') player.stats.legendary = undefined
  player.stats.critical = 0 // isolate damage from random criticals without replacing Phaser UUID randomness
  player.body.reset(playerAt.x, playerAt.y)
  const players = [player]
  for (let i=1;i<count;i++) {
    const at = { x: 55 + i * 60, y: 790 }
    const teammate = new Player(scene, { ...at, life:MAX_LIFE, mana:MAX_MANA, heading:0 },
      0xabaaaa, i+1, { ...member(), equipment:{}, items:[] })
    teammate.body.reset(at.x, at.y)
    players.push(teammate)
  }
  const bossLogic = new PrehistoricBoss(scene, actor, boss.appearance, party.damage, sceneSizes, () => {}, () => { patterns++ }, count === 1 ? boss.soloRecovery : 1)
  const skills = new Skills(scene, (at, ally, life) => {
    const summoned = new Enemy(scene, { ...at, life: ENEMY_LIFE, archetype:'basic' }, life / ENEMIES.basic.life, ally)
    summoned.body.reset(at.x, at.y)
    return summoned
  }, log => { if(log.includes(' · ' + name)) procs++ }, () => false, () => true, undefined,
    (_, amount) => { damage += amount }, sceneSizes)

  try {
    actor.body.enable = false
    const immune = actor.hit(100, 0, player)
    dormantImmune = !actor.canBeTargeted && actor.life === openingLife && immune === 0
    actor.body.enable = true
    let nextSummon = 0
    for (let n = 0; n < WINDOW / delta; n++) {
      const t = n * delta
      last = t
      // Control one factor per paired case. In the slow-arrival scenario no
      // companion is within even the attacker's range until after priming expiry.
      if (role === 'summoner' && !favorable && n === 316) {
        player.body.reset(bossAt.x - 104, bossAt.y)
        skills.companions.forEach((ally,i) => ally.body.reset(bossAt.x - 24 - i * 4,bossAt.y))
      }
      player.move(idle, delta, t)
      if (role === 'mage') {
        if (favorable && n % 120 === 0) skills.attack(player, [actor], 'basic', t)
        else if ((!favorable && n % 65 === 0) || favorable && n % 120 === 36) skills.attack(player, [actor], 'special', t)
      } else if (role === 'summoner') {
        if (t >= nextSummon && (favorable || n === 0)) {
          skills.attack(player, [actor], 'special', t)
          nextSummon += 5000
        }
      } else skills.attack(player, [actor], 'basic', t)
      skills.update([actor], t, delta)
      bossLogic.update(players, skills.companions, t, delta)
      scene.physics.world.step(delta / 1000)
      scene.physics.world.postUpdate()
      if (!actor.alive) { defeatedAt = t; break }
      if (!player.alive) break
    }
    return { damage, procs, openingLife, maxLife: actor.maxLife, damageTaken: hurt, alive: player.alive,
      defeatedAt, observedMs: Math.round(last + delta), dormantImmune, patterns }
  } finally {
    bossLogic.destroy()
    scene.tweens.killAll()
    scene.children.removeAll(true)
  }
}

export async function auditPrehistoricLegendaries() {
  const scene = new Phaser.Scene('prehistoric-legendary-audit')
  const ready = new Promise(resolve => { scene.create = resolve })
  const game = new Phaser.Game({ type: Phaser.CANVAS, banner: false, scene: [scene], width:sceneSizes.width, height:sceneSizes.height,
    physics:{default:'arcade'}, input:{keyboard:false,mouse:false,touch:false} })
  try {
    await ready
    game.loop.sleep()
    const rows = []
    for (const definition of definitions) for (const count of [1,2,3])
      for (const weapon of PREHISTORIC_LEGENDARIES) for (const favorable of [false,true]) {
        const metrics = edition => runWindow(scene, definition, weapon, count, edition, favorable)
        rows.push({ boss: definition.boss.appearance, count, id: weapon.id, favorable,
          epic:metrics('epic'), rarityOnly:metrics('rarity-only'), legendary:metrics('legendary') })
      }
    return rows
  } finally {
    game.destroy(true)
    game.headlessStep(0, 0)
  }
}
