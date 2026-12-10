import Phaser from 'phaser'
import { ENEMY_LIFE } from '../../src/game/arena.ts'
import { Enemy } from '../../src/game/enemy.ts'
import { Player } from '../../src/game/player.ts'
import { Skills } from '../../src/game/skills.ts'
import { preloadPrehistoricRewardFx } from '../../src/graphics/prehistoric-rewards.ts'
import { incomingDamage, outgoingDamage } from '../../src/domain/combat.ts'
import { PREHISTORIC_SET } from '../../src/content/prehistoric/rewards.ts'

export async function exercisePrehistoricRewards() {
  const scene = new Phaser.Scene('prehistoric-reward-probe')
  scene.preload = () => preloadPrehistoricRewardFx(scene)
  const ready = new Promise(resolve => { scene.create = resolve })
  const game = new Phaser.Game({ type: Phaser.CANVAS, banner: false, scene: [scene], width: 960, height: 480,
    physics: { default: 'arcade' }, input: { keyboard: false, mouse: false, touch: false } })
  let clock = 0
  try {
    await ready
    game.loop.sleep()
    const map = { width: 960, height: 480, cellSize: 30, obstacles: [], revision: 0 }
    const enemy = (x, y, ally = false) => {
      const actor = new Enemy(scene, { x, y, life: ENEMY_LIFE }, 40, ally)
      actor.body.reset(x, y)
      return actor
    }
    const setup = (role, kind, variant, equipmentSet = false) => {
      const items = [{ id: kind, kind, rarity: 'legendary', level: 40, variant, affixes: { vitality: 1, energy: 1, luck: 1 } }]
      const equipment = { weapon: kind }
      if (equipmentSet) for (const piece of PREHISTORIC_SET.pieces) {
        equipment[piece] = piece
        items.push({ id: piece, kind: piece, rarity: 'rare', level: 40, set: PREHISTORIC_SET.id, affixes: {} })
      }
      const character = { id: role, name: role, role, species: 'panda', color: '#67edbc', skills: {}, attributes: {},
        equipment, progression: { level: 40, xp: 0, points: 78 }, items }
      const player = new Player(scene, { x: 100, y: 120, life: 220, mana: 100, heading: 0 }, 0xaaffff, 1, character)
      player.body.reset(100, 120)
      const hits = []
      const skills = new Skills(scene, ({ x, y }) => enemy(x, y, true), () => {}, () => true, () => true,
        undefined, (_, damage) => hits.push(damage), map)
      const attack = (enemies, type = 'basic', duration = 950) => {
        if (!skills.attack(player, enemies, type, clock)) throw new Error('Ataque de Prehistoria rechazado')
        for (let frame = 0; frame < duration; frame += 16) skills.update(enemies, clock += 16, 16)
      }
      const expected = type => outgoingDamage(player.stats[type].damage * player.stats.damage[type], 'panda', type, 1, true)
      return { skills, player, attack, hits, expected }
    }

    const sword = setup('warrior', 'sword', 'obsidian-jaw', true)
    const injured = enemy(135, 120), secondInjured = enemy(136, 140), healthy = enemy(138, 120)
    injured.life = injured.maxLife * .35
    secondInjured.life = secondInjured.maxLife * .35
    const baseIncoming = incomingDamage(30, sword.player.stats.defense, 'panda')
    const environmental = sword.player.hurt(30, 0, 'environment')
    const ordinary = sword.player.hurt(30, 3000)
    sword.attack([injured, secondInjured]); sword.attack([healthy])

    const bow = setup('archer', 'bow', 'titan-sinew-bow')
    bow.attack([enemy(220, 120)]); bow.attack([enemy(490, 120)])
    const mage = setup('mage', 'spellbook', 'cataclysm-chronicle')
    const marked = enemy(185, 120)
    mage.attack([marked]); mage.attack([marked, enemy(190, 132)], 'special')

    const scepter = setup('summoner', 'scepter', 'ancestral-brood-scepter')
    scepter.attack([], 'special', 16)
    const [one, two] = scepter.skills.companions
    if (!one || !two) throw new Error('Invocaciones incompletas')
    const victim = enemy(one.position.x + 14, one.position.y)
    scepter.skills.update([victim], clock += 16, 16)
    const effects = scene.children.list.filter(node => node.texture?.key === 'prehistoric-fx-vfx/legendary')
      .map(node => node.frame.name).sort()
    return { sword: sword.hits, swordExpected: sword.expected('basic'), bow: bow.hits, bowExpected: bow.expected('basic'),
      mage: mage.hits, mageBasic: mage.expected('basic'), mageSpecial: mage.expected('special'),
      scepter: scepter.hits, scepterExpected: scepter.expected('special'), effects, baseIncoming, environmental, ordinary }
  } finally {
    game.destroy(true)
    game.headlessStep(clock + 16, 16)
  }
}
