import Phaser from 'phaser'
import { CharacterResources } from '../../src/graphics/resources.ts'
import { CharacterView } from '../../src/graphics/character-view.ts'
import { COMBAT_CLASSES } from '../../src/content/combat.ts'
import { projectileArt } from '../../src/graphics/projectile-art.ts'
import { WEAPONS } from '../../src/graphics/manifest.ts'

const outfits = ['tiger', 'monkey', 'panda', 'dragon'].flatMap(species =>
  Object.keys(WEAPONS).map(role => ({ species, role, color: '#67edbc' })))
const headings = { east: 0, south: Math.PI / 2, west: Math.PI, north: -Math.PI / 2 }
const tile = { width: 144, height: 110 }
const stage = { width: tile.width * 4, height: tile.height * 4 }
const check = (condition, message) => { if (!condition) throw new Error(message) }
const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height })
const paint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))

export async function inspectProductionArt(save) {
  const root = new URL('art/characters/', document.baseURI)
  const manifest = await (await fetch(new URL('manifest.json', root))).json()
  check(!Object.values(manifest.textures).some(({ image }) => /\/lateral\.png$/.test(image)), 'rejected body in catalog')
  const decoded = canvas(1, 1)
  const context = decoded.getContext('2d', { willReadFrequently: true })
  let rgba = 0
  let cells = 0
  for (const [id, { image, width, height }] of Object.entries(manifest.textures)) {
    const response = await fetch(new URL(image, root))
    check(response.ok && response.headers.get('content-type')?.includes('image/png'), id + ' PNG')
    const bitmap = await createImageBitmap(await response.blob())
    check(bitmap.width % width === 0 && bitmap.height % height === 0, id + ' dimensions')
    rgba += bitmap.width * bitmap.height * 4
    decoded.width = width
    decoded.height = height
    for (let y = 0; y < bitmap.height; y += height) {
      for (let x = 0; x < bitmap.width; x += width) {
        context.clearRect(0, 0, width, height)
        context.drawImage(bitmap, x, y, width, height, 0, 0, width, height)
        const data = context.getImageData(0, 0, width, height).data
        let occupied = 0
        for (let k = 3; k < data.length; k += 4) {
          if (!data[k]) continue
          occupied++
          const column = ((k - 3) / 4) % width
          const row = Math.floor((k - 3) / 4 / width)
          check(column > 0 && row > 0 && column < width - 1 && row < height - 1, id + ' opaque edge')
        }
        check(occupied > 0 && occupied < width * height, id + ' empty or opaque cell')
        cells++
      }
    }
    if (id.endsWith('-chibi')) {
      const signature = (frame, from, rows) => {
        const x = frame % (bitmap.width / width) * width, y = Math.floor(frame / (bitmap.width / width)) * height
        context.clearRect(0, 0, width, height)
        context.drawImage(bitmap, x, y, width, height, 0, 0, width, height)
        return context.getImageData(0, from, width, rows).data.join(',')
      }
      const south = [20, 21, 22, 23, 24, 25]
      check(new Set(south.map(frame => signature(frame, 70, 16))).size >= 5, id + ' walking feet south')
      check(new Set(south.map(frame => signature(frame, 0, 64))).size === 1, id + ' canonical torso south')
      check(new Set([14, 15, 16, 17, 18, 19].map(frame => signature(frame, 70, 16))).size >= 3, id + ' walking feet north')
    }
    bitmap.close()
  }

  let pending
  let selection
  class Probe extends Phaser.Scene {
    preload() {
      this.resources ??= new CharacterResources(this)
      this.resources.preload(outfits, selection)
    }

    create() {
      this.cameras.main.setBackgroundColor('#263244')
      this.views = outfits.map((outfit, index) => {
        const view = new CharacterView(this, this.resources, 'final', outfit, 0x67edbc, 1, 0, true,
          Boolean(selection?.reference && outfit === selection.outfit))
        const x = index % 4 * tile.width
        const y = Math.floor(index / 4) * tile.height
        this.add.text(x + 4, y + 93, outfit.species + ' / ' + outfit.role, { fontSize: '10px' })
        return view
      })
      pending(this)
    }

    select(next) {
      selection = next
      return new Promise(resolve => {
        pending = resolve
        this.scene.restart()
      })
    }

    render(index, pose, direction, fraction, reference = false) {
      const outfit = outfits[index]
      const view = this.views[index]
      const heading = headings[direction]
      const clipPose = pose === 'downed' ? 'fall' : pose
      const art = this.resources.resolve(outfit, clipPose, direction, reference)
      check(art && art.composed === reference, [outfit.species, outfit.role, pose, direction, reference].join('/'))
      if (reference) check(!art.weapon && !art.armor && !art.accessory, 'duplicate layers')
      view.animation.preview(pose, direction)
      const position = { x: index % 4 * tile.width + 72, y: Math.floor(index / 4) * tile.height + 70 }
      const actor = { position, heading, moving: pose === 'move', alive: pose !== 'downed' && pose !== 'fall',
        flash: false, buffed: false, reviveRatio: 0 }
      view.render(actor, art.body.duration * fraction, 1, true)
      const body = view.body
      const frame = art.body.frames.find(item => String(item.id) === String(body.frame.name))
      check(body.x === position.x && body.y === position.y &&
        body.angle === 0 && body.scaleX === art.body.scale, 'body transform')
      check(body.flipX === (direction === 'west' && ['hurt', 'fall', 'downed', 'revive', 'celebrate'].includes(pose)),
        'preserve west facing for shared sprites')
      if (pose === 'move') {
        check(body.texture.key === 'wildverse-art-' + outfit.species + '-chibi' && art.body.frames.length === 6 &&
          Number(body.frame.name) === art.body.frames[Math.floor(6 * fraction)].id, 'directional chibi cycle')
      }
      if (art.weapon && frame?.anchors.weapon) {
        const weapon = view.layers.weapon
        check(weapon.visible &&
          Math.abs(weapon.x - (body.x + (frame.anchors.weapon[0] - body.displayOriginX) * body.scaleX)) < 0.01 &&
          Math.abs(weapon.y - (body.y + (frame.anchors.weapon[1] - body.displayOriginY) * body.scaleY)) < 0.01,
        'weapon anchor')
      }
      if (!reference && outfit.role === 'mage' && (pose === 'basic' || pose === 'special')) {
        const expected = Math.min(art.weapon.frames.length - 1, Math.floor(fraction * art.weapon.frames.length))
        check(art.weapon.frames.length >= 6 &&
          String(art.weapon.frames[expected].id) === String(view.layers.weapon.frame.name), 'book cast ' + direction)
      }
      if (pose === 'fall' && fraction >= 1 || pose === 'downed') {
        check(view.animation.pose === 'downed' && view.frame === art.body.frames.at(-1).id, 'terminal fall')
        const before = view.frame
        view.render(actor, 1200, 1, true)
        check(view.frame === before, 'fall loop')
      }
      return String(view.frame)
    }

    startMotion(direction) {
      for (const [index, view] of this.views.entries()) {
        view.animation.preview('idle', direction)
        this.motionFrame(index, direction, 0, 'idle', false)
      }
    }

    motionFrame(index, direction, elapsed, expected, moving, signal) {
      const { animation } = this.views[index]
      const heading = headings[direction]
      if (signal) this.views[index].signal({ kind: signal, heading, cooldown: 1000 })
      const position = { x: index % 4 * tile.width + 72, y: Math.floor(index / 4) * tile.height + 70 }
      this.views[index].render({ position, heading, moving, alive: expected !== 'downed' && expected !== 'fall',
        flash: false, buffed: false, reviveRatio: 0 }, elapsed)
      check(animation.pose === expected && animation.direction === direction &&
        this.views[index].source === 'final' && !this.views[index].artwork.fallback, 'real transition ' + expected)
    }
  }

  const ready = new Promise(resolve => { pending = resolve })
  const game = new Phaser.Game({ type: Phaser.CANVAS, width: stage.width, height: stage.height, scene: [Probe],
    banner: false, audio: { noAudio: true } })
  let modules = 0
  let variants = 0
  let effects = 0
  try {
    let probe = await ready
    const referenceTextures = () => Object.keys(game.textures.list).filter(id => id.startsWith('wildverse-art-approved-'))
    check(referenceTextures().length === 0, 'reference textures leaked into combat')
    for (const [role, id, style] of [['archer', 'basic-bow', 'arrow'], ['mage', 'basic-spellbook', 'magic'], ['summoner', 'basic-scepter', 'spirit']]) {
      const shot = projectileArt(probe, probe.resources, COMBAT_CLASSES[role].basic, { x: 20, y: 20 }, Math.PI / 2, 500, style)
      const image = probe.children.list.at(-1)
      shot.move({ x: 20, y: 90 }, 650)
      check(image.texture.key === 'wildverse-art-' + id && image.x === 20 && image.y === 90 &&
        image.rotation === Math.PI / 2, 'projectile projection')
      shot.destroy()
      check(!image.scene, 'projectile image release')
    }
    for (const pose of ['idle', 'move', 'basic', 'special', 'hurt', 'fall', 'downed', 'revive', 'celebrate']) {
      for (const direction of Object.keys(headings)) {
        const sheet = canvas(stage.width * 3, stage.height)
        const fractions = [0, 0.5, pose === 'fall' ? 1 : 0.92]
        for (const [index, fraction] of fractions.entries()) {
          for (let i = 0; i < outfits.length; i++) probe.render(i, pose, direction, fraction)
          await paint()
          sheet.getContext('2d').drawImage(game.canvas, index * stage.width, 0)
        }
        await save(`modular-${pose}-${direction}.png`, sheet.toDataURL())
        modules += outfits.length
      }
    }
    // Capture the real animation controller consuming movement and action signals, with no preview
    // between states. Each frame contains the four classes of each species.
    const motion = [
      [100, 'idle'], [100, 'idle'],
      ...Array.from({ length: 6 }, () => [100, 'move']),
      [55, 'basic', 'basic'], [125, 'basic'], [195, 'basic'],
      [50, 'special', 'special'], [180, 'special'],
      [50, 'hurt', 'hurt'], [310, 'hurt'],
      [120, 'fall', 'fall'], [600, 'downed'], [150, 'downed'],
      [100, 'revive', 'revive'], [420, 'revive'], [680, 'revive'],
      [100, 'celebrate', 'celebrate'], [920, 'celebrate'], [300, 'idle'],
    ]
    for (const direction of Object.keys(headings)) {
      probe.startMotion(direction)
      for (const [index, [elapsed, expected, signal]] of motion.entries()) {
        for (let outfit = 0; outfit < outfits.length; outfit++) {
          probe.motionFrame(outfit, direction, elapsed, expected, expected === 'move', signal)
        }
        await paint()
        await save(`transicion-${direction}-${String(index).padStart(2, '0')}.png`, game.canvas.toDataURL())
      }
    }
    for (const pose of ['basic', 'special']) {
      for (const direction of ['east', 'west']) {
        const sheet = canvas(stage.width * 3, stage.height)
        for (let i = 0; i < outfits.length; i++) {
          const outfit = outfits[i]
          probe = await probe.select({ ...outfit, outfit, pose, direction, reference: true })
          check(referenceTextures().length === 1, 'reference cache bound')
          const frames = []
          for (const [index, fraction] of [0, 0.45, 0.9].entries()) {
            frames.push(probe.render(i, pose, direction, fraction, true))
            await paint()
            const x = i % 4 * tile.width
            const y = Math.floor(i / 4) * tile.height
            sheet.getContext('2d').drawImage(game.canvas, x, y, tile.width, tile.height,
              index * stage.width + x, y, tile.width, tile.height)
          }
          check(new Set(frames).size === 3, 'reference frame sequence')
          variants++
        }
        await save(`referencia-${pose}-${direction}.png`, sheet.toDataURL())
      }
    }
    const ids = Object.keys(manifest.effects)
    const sheet = canvas(3 * tile.width, ids.length * 70)
    for (const [index, id] of ids.entries()) {
      probe = await probe.select({ ...outfits[0], effect: id })
      check(referenceTextures().length === 0, 'reference cache release')
      const clip = probe.resources.namedEffect(id)
      check(clip, 'effect ' + id)
      const image = probe.add.image(72, 45, clip.key, String(clip.frames[0].id)).setScale(clip.scale).setDepth(10)
      probe.add.text(5, 5, id, { fontSize: '10px' }).setDepth(11)
      for (const [column, fraction] of [0, 0.5, 0.92].entries()) {
        image.setFrame(String(clip.frames[Math.floor(clip.frames.length * fraction)].id))
        await paint()
        sheet.getContext('2d').drawImage(game.canvas, 0, 0, tile.width, 70, column * tile.width, index * 70, tile.width, 70)
      }
      effects++
    }
    await save('efectos.png', sheet.toDataURL())
    return { png: Object.keys(manifest.textures).length, cells, rgbaMiB: rgba / 2 ** 20, modules, variants, effects,
      transitions: motion.length * Object.keys(headings).length * outfits.length }
  } finally {
    game.destroy(true)
  }
}
