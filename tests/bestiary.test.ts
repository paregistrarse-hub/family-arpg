import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { ENEMY_ORDER } from '../src/content/combat.ts'
import { FOREST_BESTIARY, FOREST_POSES } from '../src/content/forest-enemies.ts'
import { FOREST_DUNGEON as map } from '../src/content/maps/forest.ts'
import { activeGates, dungeonWalls, encounterSpawn, parseDungeon, startDungeon } from '../src/domain/dungeon.ts'
import { dungeonCollision } from '../src/domain/map-geometry.ts'
import { readEnemyManifest } from '../src/graphics/enemy-manifest.ts'

const repo = new URL('../', import.meta.url)
const assets = new URL('public/art/enemies/forest/', repo)
const source = () => JSON.parse(readFileSync(new URL('manifest.json', assets), 'utf8'))

test('el arte original conserva sus sumas y declara 240 fotogramas con índices y pivotes válidos', () => {
  const checksums = readFileSync(new URL('art-reference/forest/SHA256SUMS', repo), 'utf8').trim().split('\n')
  assert.equal(checksums.length, 20)
  for (const entry of checksums) {
    const [sha, file] = entry.split('  ')
    assert.equal(createHash('sha256').update(readFileSync(new URL(file!, repo))).digest('hex'), sha, file)
  }
  const { enemies, effects } = readEnemyManifest(source())
  assert.equal(enemies.size, 6)
  assert.equal(effects.size, 8)
  let frames = 0
  for (const [id, sheet] of enemies) {
    const png = readFileSync(new URL(id + '.png', assets))
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [sheet.width * 6, sheet.height * 4])
    for (const pose of FOREST_POSES) frames += sheet.clips[pose]!.frames.length
  }
  for (const [id, sheet] of effects) {
    const png = readFileSync(new URL('effects/' + id + '.png', assets))
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [sheet.width * 4, sheet.height * 3])
    frames += sheet.frames.length
  }
  assert.equal(frames, 240)
})

test('el catálogo ignora un clip inválido y conserva los clips restantes', () => {
  const raw = source()
  raw.enemies.wolf.clips.move.frames[0] = 24
  raw.effects['guardian-beam'].pivot[0] = -1
  const { enemies, effects } = readEnemyManifest(raw)
  assert.equal(enemies.get('wolf')!.clips.move, undefined)
  assert.ok(enemies.get('wolf')!.clips.idle)
  assert.equal(effects.has('guardian-beam'), false)
  assert.ok(effects.has('guardian-pulse'))
})

test('el Bosque usa cuatro arquetipos y la partida v6 conserva una patrulla vieja herida', () => {
  assert.equal(ENEMY_ORDER.length, 8)
  assert.deepEqual(new Set(map.encounters.flatMap(pack => pack.enemies)), new Set(Object.keys(FOREST_BESTIARY)))
  const pack = map.encounters[0]!
  const state = startDungeon(map, 3, 'bosque-043')
  const collision = dungeonCollision(map.geometry, [...dungeonWalls(map), ...activeGates(map, state).values()])
  const modern = encounterSpawn(pack, 3, collision)
  const legacy = encounterSpawn({ ...pack, enemies: pack.legacyEnemies! }, 3, collision)
  legacy[2]!.life = 17.5
  state.active = [{ id: pack.id, enemies: legacy }]
  assert.deepEqual(parseDungeon(state, 3)?.active, state.active)
  state.active[0]!.enemies = modern
  assert.deepEqual(parseDungeon(state, 3)?.active, state.active)
  modern[2] = legacy[2]!
  assert.equal(parseDungeon(state, 3), undefined)
})
