import Phaser from 'phaser'
import { ENEMY_LIFE } from '../../src/game/arena.ts'
import { Enemy } from '../../src/game/enemy.ts'
import { Player } from '../../src/game/player.ts'
import { Skills } from '../../src/game/skills.ts'
import { DungeonLoot } from '../../src/game/dungeon-loot.ts'
import { preloadCandyVfx } from '../../src/graphics/candy-vfx.ts'
import { outgoingDamage } from '../../src/domain/combat.ts'

export async function exerciseLegendary() {
  const scene = new Phaser.Scene('legendary')
  const ready = new Promise(resolve => { scene.create = resolve })
  const game = new Phaser.Game({ type: Phaser.CANVAS, banner: false, scene: [scene], width: 960, height: 480,
    physics: { default: 'arcade' }, input: { keyboard: false, mouse: false, touch: false } })
  let clock = 0
  const random = Math.random
  try {
    await ready
    game.loop.sleep()
    let seed = 169
    Math.random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 2 ** 32 * 0.2
    }
    const map = { width: 960, height: 480, cellSize: 30, obstacles: [], revision: 0 }
    const enemy = (x, y, ally = false) => {
      const actor = new Enemy(scene, { x, y, life: ENEMY_LIFE }, 8, ally)
      actor.body.reset(x, y)
      return actor
    }
    const cast = (role, kind, enemies, attack = 'basic', collision = map, level = 1, special, variant, basic) => {
      const character = { id: role, name: role, role, species: 'panda', color: '#67edbc',
        skills: { special, basic }, equipment: { weapon: kind }, attributes: {}, progression: { level, xp: 0, points: 0 },
        items: [{ id: kind, kind, rarity: 'legendary', level: 1, variant, affixes: { vitality: 1, energy: 1, luck: 1 } }] }
      const player = new Player(scene, { x: 100, y: 120, life: 100, mana: 100, heading: 0 }, 0xaaffff, 1, character)
      player.body.reset(100, 120)
      const hits = []
      const skills = new Skills(scene, ({ x, y }) => enemy(x, y, true), () => {}, () => true, () => true,
        undefined, (_, damage) => hits.push(damage), collision)
      if (!skills.attack(player, enemies, attack, clock)) throw new Error('Ataque de prueba rechazado')
      if (attack === 'basic') for (let frame = 0; frame < 20; frame++) skills.update(enemies, clock += 16, 16)
      return { skills, player, hits }
    }
    const sword = cast('warrior', 'sword', [enemy(140, 120), enemy(140, 145)])
    const slowed = enemy(170, 120)
    cast('archer', 'bow', [slowed])
    const slow = slowed.movementFactor
    slowed.updateSlow(clock + 1400)
    const book = cast('mage', 'spellbook', [enemy(170, 120), enemy(170, 187), enemy(170, 214)])
    const blockedTarget = enemy(170, 187)
    const wall = { ...map, obstacles: [{ x: 150, y: 150, width: 50, height: 12 }] }
    const blocked = cast('mage', 'spellbook', [enemy(170, 120), blockedTarget], 'basic', wall)
    const summoner = cast('summoner', 'scepter', [], 'special')
    const summoned = summoner.skills.companions.length
    const first = summoner.skills.companions[0]
    summoner.skills.attack(summoner.player, [], 'special', clock + 2500)
    const replaced = !summoner.skills.companions.includes(first) && summoner.skills.companions.length === summoned
    summoner.skills.update([], clock + 2500 + 7200, 16)
    const higher = cast('summoner', 'scepter', [], 'special', map, 40, 'spirit-army')
    const ally = higher.skills.allies[0]
    const summonedTarget = enemy(ally.actor.position.x + 5, ally.actor.position.y)
    const expectedSummonDamage = outgoingDamage(ally.cast.damage * 1.10, 'panda', 'special', 1, true)
    higher.skills.update([summonedTarget], clock + 16, 16)
    const chain = cast('mage', 'spellbook', [enemy(170, 120), enemy(230, 120), enemy(315, 120)],
      'basic', map, 20, undefined, undefined, 'electric-discharge')
    const chainWall = { ...map, obstacles: [{ x: 270, y: 120, width: 10, height: 50 }] }
    const blockedChain = cast('mage', 'spellbook', [enemy(170, 120), enemy(230, 120), enemy(315, 120)],
      'basic', chainWall, 20, undefined, undefined, 'electric-discharge')
    const tideSword = cast('warrior', 'sword', [enemy(140, 120), enemy(99, 179)], 'basic', map, 16, undefined, 'tide-sword')
    const coralBow = cast('archer', 'bow', [enemy(150, 120), enemy(200, 120), enemy(240, 120)], 'basic', map, 16, undefined, 'coral-bow')
    const grimoire = cast('mage', 'spellbook', [enemy(170, 120), enemy(170, 175), enemy(170, 188)], 'basic', map, 16, undefined, 'abyss-grimoire')
    const abyssChain = cast('mage', 'spellbook', [enemy(170, 120), enemy(170, 150), enemy(170, 180)],
      'basic', map, 20, undefined, 'abyss-grimoire', 'electric-discharge')
    const reefBlock = cast('mage', 'spellbook', [enemy(170, 120), enemy(170, 175)], 'basic', wall, 16, undefined, 'abyss-grimoire')
    const currentScepter = cast('summoner', 'scepter', [], 'special', map, 16, undefined, 'current-scepter')
    const waterSummon = currentScepter.skills.allies[0].summon
    const solar = cast('warrior', 'sword', [enemy(140, 120), enemy(140, 189)], 'basic', map, 20, undefined, 'solar-sword')
    const horizon = cast('archer', 'bow', [enemy(150, 120), enemy(200, 120), enemy(245, 120)], 'basic', map, 20, undefined, 'horizon-bow')
    const duneTarget = enemy(170, 120)
    cast('mage', 'spellbook', [duneTarget], 'basic', map, 20, undefined, 'dune-grimoire')
    const duneSlow = duneTarget.movementFactor
    duneTarget.updateSlow(clock + 1500)
    const ra = cast('summoner', 'scepter', [], 'special', map, 20, undefined, 'ra-scepter')
    const raAlly = ra.skills.allies[0]
    const raTarget = enemy(raAlly.actor.position.x + 5, raAlly.actor.position.y)
    ra.skills.update([raTarget], clock + 16, 16)
    const raExpected = outgoingDamage(raAlly.cast.damage * 1.12, 'panda', 'special', 1, true)
    return { abyssChain: abyssChain.hits, solar: solar.hits, horizon: horizon.hits, duneSlow, duneExpired: duneTarget.movementFactor,
      raHit: ra.hits[0], raExpected, tideSword: tideSword.hits, coralBow: coralBow.hits, grimoire: grimoire.hits, reefBlock: reefBlock.hits.length,
      waterSummon: { count: currentScepter.skills.companions.length, speed: waterSummon.speed, interval: waterSummon.interval, duration: waterSummon.duration },
      sword: sword.hits, slow, expiredSlow: slowed.movementFactor, book: book.hits,
      blocked: blocked.hits.length, summoned, replaced, expired: summoner.skills.companions.length,
      higher: higher.skills.companions.length, higherHit: higher.hits[0], expectedSummonDamage,
      chain: chain.hits, blockedChain: blockedChain.hits.length }
  } finally {
    Math.random = random
    game.destroy(true)
    game.headlessStep(clock + 16, 16)
  }
}

export async function exerciseCandyLegendary() {
  const scene = new Phaser.Scene('candy-legendary')
  scene.preload = () => preloadCandyVfx(scene)
  const ready = new Promise(resolve => { scene.create = resolve })
  const game = new Phaser.Game({ type: Phaser.CANVAS, banner: false, scene: [scene], width: 960, height: 480,
    physics: { default: 'arcade' }, input: { keyboard: false, mouse: false, touch: false } })
  let clock = 0
  try {
    await ready
    game.loop.sleep()
    const map = { width: 960, height: 480, cellSize: 30, obstacles: [], revision: 0 }
    const enemy = (x,y,ally=false,boss) => {
      const actor = new Enemy(scene,{x,y,life:ENEMY_LIFE},40,ally,undefined,boss)
      actor.body.reset(x,y)
      return actor
    }
    const setup = (role,kind,variant) => {
      const character = { id:role,name:role,role,species:'panda',color:'#67edbc',skills:{},attributes:{},
        equipment:{weapon:kind}, progression:{level:32,xp:0,points:0},
        items:[{id:kind,kind,rarity:'legendary',level:32,variant,affixes:{vitality:1,energy:1,luck:1}}] }
      const player = new Player(scene,{x:100,y:120,life:100,mana:100,heading:0},0xaaffff,1,character)
      player.body.reset(100,120)
      const hits = [], logs = []
      const skills = new Skills(scene,({x,y})=>enemy(x,y,true),event=>logs.push(event),()=>true,()=>true,
        undefined,(_,damage)=>hits.push(damage),map)
      const attack=(enemies,kind='basic',delay=400)=>{
        if (!skills.attack(player,enemies,kind,clock)) throw new Error('Ataque de Dulces rechazado')
        for(let ticks=0;ticks<delay;ticks+=16) skills.update(enemies,clock+=16,16)
      }
      const expected=kind=>outgoingDamage(player.stats[kind].damage*player.stats.damage[kind],'panda',kind,1,true)
      return {skills,player,hits,logs,attack,expected}
    }
    const sword=setup('warrior','sword','sugarblade')
    sword.attack([enemy(136,120),enemy(141,136)])
    // Both targets receive the attack; only the first receives the bonus.
    const bow=setup('archer','bow','royal-licorice-bow')
    const marked=enemy(145,120)
    for(let n=0;n<3;n++) bow.attack([marked])
    const mage=setup('mage','spellbook','abyssal-cocoa-grimoire')
    const primary=enemy(150,120), near=enemy(161,134), next=enemy(167,142), farther=enemy(190,146)
    const sleeping=enemy(152,134,false,'nightmare-king')
    sleeping.body.enable=false
    mage.attack([primary,near,next,farther,sleeping],'special')
    const scepter=setup('summoner','scepter','nightmare-scepter')
    scepter.attack([],'special',900)
    const ally=scepter.skills.companions[0]
    const summonedTarget=enemy(ally.position.x+22,ally.position.y)
    // An ally attack that was already active must be eligible after a basic.
    scepter.skills.update([summonedTarget],clock+=16,16)
    scepter.attack([enemy(146,120)])
    const before=scepter.hits.length
    for(let n=0;n<80;n++) scepter.skills.update([summonedTarget],clock+=16,16)
    const visibleEffects=()=>scene.children.list.flatMap(object=>object.texture?.key==='candy-fx-loot'?[object.frame.name]:[])
    let collected=false, allowPickup=false, attempts=0
    const drops=['first','second'].map(id=>({
      owner:sword.player.loadout.id,position:sword.player.position,
      item:{id,kind:'sword',rarity:'legendary',variant:'sugarblade',level:32,affixes:{vitality:1,energy:1,luck:1}},
    }))
    const loot=new DungeonLoot(scene,map,'candy-loot',{
      visible:()=>collected?[]:drops, capacity:()=>2, automatic:()=>false,
      collect:async (_,owner,ids)=>{
        if(owner!==sword.player.loadout.id || ids.length!==2)throw new Error('Esperaba una recogida agrupada')
        attempts++
        if(allowPickup)collected=true
        return allowPickup
      },
    })
    loot.update([sword.player],[],clock,undefined,true,true)
    await Promise.resolve()
    const rejectedPickupEffect=visibleEffects().includes('legendary-pickup/00')
    allowPickup=true
    loot.update([sword.player],[],clock+4000,undefined,true,true)
    await Promise.resolve()
    const effects=visibleEffects()
    return {
      sword:sword.hits, swordExpected:sword.expected('basic'), bow:bow.hits, bowExpected:bow.expected('basic'),
      mage:mage.hits, mageExpected:mage.expected('special'),
      sleeping:sleeping.life===sleeping.maxLife,
      scepterBuff:scepter.logs.filter(value=>value.includes('Cetro de la pesadilla dulce')).length,
      scepterAfter:scepter.hits.slice(before), scepterExpected:scepter.expected('special'),
      summonCount:scepter.skills.companions.length,effects,rejectedPickupEffect,attempts,collected,
    }
  } finally {
    game.destroy(true)
    game.headlessStep(clock+16,16)
  }
}
