import Phaser from 'phaser'
import { SKILLS } from '../../src/content/skills.ts'
import { ENEMY_LIFE, MAX_LIFE, MAX_MANA } from '../../src/game/arena.ts'
import { Enemy } from '../../src/game/enemy.ts'
import { Player } from '../../src/game/player.ts'
import { Skills } from '../../src/game/skills.ts'

export function exerciseSkills() {
  let game
  return new Promise((resolve, reject) => {
    class Probe extends Phaser.Scene {
      create() {
        try {
          const results = []
          for (const [role, catalog] of Object.entries(SKILLS)) {
            for (const skill of catalog) results.push(this.cast(role, skill))
          }
          resolve(results)
        } catch (error) {
          reject(error)
        } finally {
          game.destroy(true)
        }
      }

      cast(role, skill) {
        const character = {
          id: role, name: role, role, species: 'dragon', color: '#67edbc',
          skills: { [skill.kind]: skill.id }, attributes: {}, equipment: {},
          progression: { level: skill.level, points: 2 * (skill.level - 1), xp: 0 },
        }
        const player = new Player(this, { x: 410, y: 240, life: MAX_LIFE, mana: MAX_MANA, heading: 0 }, 0x67edbc, 1, character)
        const make = (x, y, ally) => new Enemy(this, { x, y, life: ENEMY_LIFE, archetype: 'basic' }, 15, ally)
        const enemies = [make(434, 240, false), make(464, 240, false), make(493, 242, false)]
        const spawned = []
        const engine = new Skills(this, (near, ally) => {
          const actor = make(near.x, near.y, ally)
          spawned.push(actor)
          return actor
        }, () => {}, () => false, () => true)
        const start = 100
        const cast = engine.attack(player, enemies, skill.kind, start)
        const cost = Math.round(player.maxMana - player.mana)
        const cooldown = engine.attack(player, enemies, skill.kind, start + 1)
        const immediate = enemies[0].maxLife - enemies[0].life
        const companionCount = engine.companions.length
        const sample = engine.companions[0]
        if (sample) {
          for (const companion of engine.companions) companion.body.reset(320, 240)
          engine.update(enemies, start + 175, 25)
        }
        const hopFrame = sample?.rabbit?.image.frame.name
        const rabbitTexture = sample?.rabbit?.image.texture.key
        for (const companion of engine.companions) companion.body.reset(434, 240)
        const strikeFrames = new Set()
        const hits = new Set()
        let slowed = false
        for (let time = start + 25; time < start + 2500; time += 25) {
          engine.update(enemies, time, 25)
          hits.add(enemies[0].life)
          if (sample?.rabbit) strikeFrames.add(sample.rabbit.image.frame.name)
          enemies[0].updateSlow(time)
          slowed ||= enemies[0].movementFactor < 1
        }
        const firstDamage = enemies[0].maxLife - enemies[0].life
        engine.update(enemies, start + 11000, 25)
        const result = {
          id: skill.id, cast, cost, cooldown, immediate, firstDamage,
          moved: player.position.x > 410, buff: Boolean(player.buff), slowed,
          hitTargets: enemies.filter(enemy => enemy.life < enemy.maxLife).length,
          hopFrame, rabbitTexture, strikeFrames: [...strikeFrames], companionCount, remainingCompanions: engine.companions.length, distinctLifeValues: hits.size,
        }
        for (const enemy of [...enemies, ...spawned]) if (enemy.sprite.scene) enemy.destroy()
        player.sprite.destroy()
        return result
      }
    }
    game = new Phaser.Game({
      type: Phaser.HEADLESS, banner: false, scene: [Probe], width: 960, height: 480,
      physics: { default: 'arcade' }, input: { keyboard: false, mouse: false, touch: false },
    })
  })
}
