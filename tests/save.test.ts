import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { CLASSES, SPECIES } from '../src/content/characters.ts'
import { FOREST_PHASES, FOREST_STARS } from '../src/content/forest-campaign.ts'
import { WATER_PHASES } from '../src/content/water/catalog.ts'
import { WATER_STARS } from '../src/content/water/rules.ts'
import { DESERT_PHASES } from '../src/content/desert/catalog.ts'
import { DESERT_STARS } from '../src/content/desert/rules.ts'
import { KEYBOARD, matchesDevice, validParty, type Device } from '../src/domain/party.ts'
import { addCharacter, addProfile, parseRoster, type Character, type PlayerProfile } from '../src/domain/roster.ts'
import { freshRound, LEGACY_ROUND_KEY } from '../src/game/save.ts'
import { checkImportSize, exceedsTextLimit, MAX_IMPORT_BYTES, FORMAT, SAVE_VERSION, LEGACY_CONTROLS_KEY, legacySave, parseImport, parseSave, recordRound } from '../src/persistence/schema.ts'

const appearance = { name: 'Bruma', role: 'mage', species: 'tiger', color: '#67edbc' } as const
const roster = addCharacter(addProfile([], ' Alba ', 'alba'), 'alba', appearance, 'bruma')

test('admite las dieciséis combinaciones y limita cada perfil a ocho personajes', () => {
  let profiles = addProfile(addProfile([], 'Perfil A', 'a'), 'Perfil B', 'b')
  let index = 0
  for (const species of Object.keys(SPECIES) as Character['species'][]) {
    for (const role of Object.keys(CLASSES) as Character['role'][]) {
      profiles = addCharacter(profiles, index < 8 ? 'a' : 'b', { ...appearance, species, role }, `character-${index++}`)
    }
  }
  assert.equal(index, 16)
  assert.deepEqual(parseRoster(profiles), profiles.map(profile => ({
    ...profile,
    characters: profile.characters.map(character => ({ ...character, device: undefined })),
  })))
  assert.throws(() => addCharacter(profiles, 'a', appearance, 'extra'), /ocho/)
  assert.throws(() => addCharacter(roster, 'alba', { ...appearance, color: '#xyz' }, 'mal'), /Revisa/)
  assert.throws(() => addProfile([], '   ', 'vacío'), /Escribe/)
})

test('permite cualquier orden de dispositivos y exige personajes y dispositivos únicos', () => {
  const bruma = roster[0]!.characters[0]!
  const pad: Device = { kind: 'pad', index: 4, fingerprint: 'USB' }
  const other = { ...bruma, id: 'luz' }
  assert.equal(validParty([{ device: pad, character: bruma }, { device: KEYBOARD, character: other }]), true)
  assert.equal(validParty([{ device: pad, character: bruma }, { device: pad, character: other }]), false)
  assert.equal(validParty([{ device: pad, character: bruma }, { device: KEYBOARD, character: bruma }]), false)
  assert.equal(matchesDevice({ kind: 'pad', fingerprint: 'USB' }, pad), true)
})

test('migra los dos datos del prototipo sin modificar localStorage', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const round = freshRound()
  round.players[0]!.mana = 35
  const mapping = { attacks: { basic: { kind: 'button', index: 4 }, special: { kind: 'button', index: 5 } } }
  const entries = new Map([
    [LEGACY_ROUND_KEY, JSON.stringify(round)],
    [LEGACY_CONTROLS_KEY, JSON.stringify({ version: 1, profiles: [[['usb', mapping]], []] })],
  ])
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { getItem: (key: string) => entries.get(key) ?? null },
  })
  try {
    const migrated = legacySave()
    assert.equal(migrated.legacyRound?.players[0]?.mana, 35)
    assert.deepEqual(migrated.calibrations[0][0]?.[1].attacks, mapping.attacks)
    assert.equal(parseSave(migrated)?.version, SAVE_VERSION)
    assert.equal(entries.size, 2)
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})

test('valida versiones, referencias, tamaños de equipo y duplicados al importar', () => {
  const data = recordRound({ ...legacySave(), profiles: roster }, ['bruma'], freshRound(1))
  assert.equal(parseImport(JSON.stringify(data), data).data.arenas[0]?.characters[0], 'bruma')
  assert.throws(() => parseImport(JSON.stringify({ format: FORMAT, version: SAVE_VERSION + 1 }), data), /versión/)
  assert.throws(() => parseImport('{', data), /JSON/)
  assert.equal(parseImport(JSON.stringify(freshRound()), data).data.profiles, roster)
  assert.equal(parseSave({ ...data, arenas: [{ characters: ['desconocido'], round: freshRound(1) }] }), undefined)
  assert.equal(parseSave({ ...data, arenas: [{ characters: ['bruma'], round: freshRound(3) }] }), undefined)
  assert.equal(parseSave({ ...data, arenas: [...data.arenas, ...data.arenas] }), undefined)
  const duplicate: PlayerProfile[] = [...roster, { ...roster[0]!, id: 'other' }]
  assert.equal(parseSave({ ...data, profiles: duplicate }), undefined)
})

test('conserva los puntos de guardado de otros equipos al actualizar o reordenar una ronda', () => {
  const profiles = addCharacter(roster, 'alba', appearance, 'luz')
  const first = recordRound({ ...legacySave(), profiles }, ['bruma'], freshRound(1))
  const second = recordRound(first, ['luz', 'bruma'], freshRound(2))
  const next = recordRound(second, ['bruma'], freshRound(1))
  assert.deepEqual(next.arenas.map(entry => entry.characters), [['bruma'], ['luz', 'bruma']])
  assert.equal(parseSave(next)?.arenas.length, 2)
})

test('actualiza las especies de v0.2 temprana al cargar o importar sin perder los datos del equipo', () => {
  const profiles = addCharacter(roster, 'alba', { ...appearance, species: 'monkey' }, 'rio')
  const round = freshRound(2)
  round.players[0]!.mana = 44
  const data = recordRound({ ...legacySave(), profiles }, ['bruma', 'rio'], round)
  const legacy = JSON.parse(JSON.stringify(data))
  legacy.profiles[0].characters[0].species = 'wolf'
  legacy.profiles[0].characters[1].species = 'fox'
  assert.deepEqual(parseSave(legacy), parseSave(data))
  assert.deepEqual(parseImport(JSON.stringify(legacy), data).data, parseSave(data))
  assert.equal(legacy.profiles[0].characters[0].species, 'wolf')
  legacy.profiles[0].characters[1].species = 'unknown'
  assert.equal(parseSave(legacy), undefined)
})

test('rechaza huecos de IndexedDB en victorias y estrellas de los tres mundos sin conceder maestría', () => {
  const forestVictories = FOREST_PHASES.map(phase => phase.id)
  const waterVictories = WATER_PHASES.map(phase => phase.id)
  const desertVictories = DESERT_PHASES.map(phase => phase.id)
  const victories = { forestVictories, waterVictories, desertVictories }
  const stars = {
    forestStars: FOREST_STARS.map(star => star.id),
    waterStars: WATER_STARS.map(star => star.id),
    desertStars: DESERT_STARS.map(star => star.id),
  }
  const complete = { ...roster[0]!, ...victories, ...stars }
  const base = legacySave()
  const valid = parseSave({ ...base, profiles: [complete] })
  assert.ok(valid)
  const hero = valid.profiles[0]!.characters[0]!
  assert.ok(hero.forestMastery && hero.waterMastery && hero.desertMastery)
  for (const [field, entries] of Object.entries(stars)) {
    const sparse = [...entries]
    delete sparse[sparse.length - 1]
    assert.equal(parseSave({ ...base, profiles: [{ ...complete, [field]: sparse }] }), undefined, field)
  }
  const stages = [
    { field: 'forestVictories', entries: forestVictories, prerequisites: {} },
    { field: 'waterVictories', entries: waterVictories, prerequisites: { forestVictories } },
    { field: 'desertVictories', entries: desertVictories, prerequisites: { forestVictories, waterVictories } },
  ]
  for (const { field, entries, prerequisites } of stages) {
    const sparse = [...entries]
    delete sparse[sparse.length - 1]
    assert.ok(parseSave({ ...base, profiles: [{ ...roster[0]!, ...prerequisites, [field]: entries }] }))
    assert.equal(parseSave({ ...base, profiles: [{ ...roster[0]!, ...prerequisites, [field]: sparse }] }), undefined, field)
  }
})


test('la importación aplica su límite por bytes, no por caracteres', () => {
  assert.doesNotThrow(() => checkImportSize(MAX_IMPORT_BYTES))
  assert.throws(() => checkImportSize(MAX_IMPORT_BYTES + 1), /64 MiB/)
  assert.equal(exceedsTextLimit('aé🦊', 7), false)
  assert.equal(exceedsTextLimit('aé🦊', 6), true)
})
