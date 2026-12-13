import { challengePassed } from '../src/domain/campaign.ts'
import { strict as assert } from 'node:assert'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { FOREST_PHASES } from '../src/content/forest-campaign.ts'
import { dungeonMap } from '../src/content/maps/index.ts'
import { FOREST_DUNGEON } from '../src/content/maps/forest.ts'
import { dungeonParty, packArchetypes, startDungeon } from '../src/domain/dungeon.ts'
import { FOREST_BOSSES, FOREST_ENCOUNTERS } from '../src/content/forest.ts'
import { forestRound, forestXp, startForest } from '../src/domain/forest.ts'
import { rollLoot } from '../src/domain/loot.ts'
import { grantXp } from '../src/domain/progression.ts'
import { combatRound, freshRound } from '../src/game/save.ts'

let server
let browser
let url
before(async () => {
  server = await preview({
    configFile: false, base: '/family-arpg/', preview: { host: '127.0.0.1', port: 0 },
  })
  url = `http://127.0.0.1:${server.httpServer.address().port}/family-arpg/`
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
    args: ['--enable-unsafe-swiftshader'],
  })
})
after(async () => {
  await browser?.close()
  await server?.close()
})

async function scenario(callback, legacy, internal = true) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
  })
  await page.addInitScript(legacy => {
    const make = (index, id, mapping) => ({
      index, id, mapping, connected: true, timestamp: 0,
      axes: [0, 0, mapping ? 0 : 3.2857, 0],
      buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false, touched: false })),
    })
    window.devices = [make(0, 'USB estándar simulado', 'standard'), make(1, legacy ? 'USB sin mapeo simulado' : 'Segundo USB estándar simulado', legacy ? '' : 'standard')]
    Object.defineProperty(navigator, 'getGamepads', { value: () => window.devices })
    if (legacy && !localStorage.getItem('fixture-installed')) {
      localStorage.setItem('fixture-installed', 'true')
      localStorage.setItem('family-arpg.round.v1', JSON.stringify(legacy))
      const fingerprint = JSON.stringify([window.devices[1].id, '', 17, 4])
      localStorage.setItem('family-arpg.controls.v1', JSON.stringify({
        version: 1, profiles: [[], [[fingerprint, { attacks: { basic: { kind: 'button', index: 4 },
          special: { kind: 'button', index: 5 } } }]]],
      }))
    }
  }, legacy)
  try {
    await page.goto(internal ? `${url}?diagnostico=1` : url)
    await page.waitForFunction(() => document.activeElement?.id === 'open-party')
    await callback(page)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
}

async function pressPad(page, index, button) {
  await setButton(page, index, button, true)
  await page.waitForTimeout(100)
  await setButton(page, index, button, false)
  await page.waitForTimeout(100)
}

async function setButton(page, index, button, down) {
  await page.evaluate(({ index, button, down }) => {
    window.devices[index].buttons[button] = { pressed: down, value: Number(down) }
  }, { index, button, down })
}

async function saved(page, key = 'current') {
  return page.evaluate(key => new Promise((resolve, reject) => {
    const request = indexedDB.open('wildverse', 1)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('saves', 'readonly')
      const store = tx.objectStore('saves')
      const head = store.get(key)
      let document
      head.onsuccess = () => {
        document = head.result?.data
        if (!head.result?.parts) return
        for (const [group, refs] of Object.entries(head.result.parts)) {
          if (group === 'dungeons' && refs.length === 0) continue
          document[group] = []
          for (const [index, ref] of refs.entries()) {
            const row = store.get(ref)
            row.onsuccess = () => { document[group][index] = row.result }
          }
        }
      }
      tx.oncomplete = () => { db.close(); resolve(document) }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  }), key)
}

async function overwriteSave(page, data) {
  await page.evaluate(data => new Promise((resolve, reject) => {
    const open = indexedDB.open('wildverse', 1)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('saves', 'readwrite')
      tx.objectStore('saves').put({ revision: crypto.randomUUID(), data }, 'current')
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  }), data)
}

async function createProfile(page, name) {
  await page.getByLabel('Nombre del perfil', { exact: true }).fill(name)
  await page.getByRole('button', { name: 'Crear perfil', exact: true }).click()
  await page.locator('#menu-notice').filter({ hasText: 'Perfil creado.' }).waitFor()
}

async function createCharacter(page, name, species, role, color) {
  await page.getByLabel('Nombre del personaje', { exact: true }).fill(name)
  await page.getByLabel('Especie', { exact: true }).selectOption(species)
  await page.getByLabel('Clase', { exact: true }).selectOption(role)
  if (color) await page.getByLabel('Color', { exact: true }).selectOption(color)
  await page.getByRole('button', { name: 'Crear personaje', exact: true }).click()
  await page.locator('#character-list').getByText(name, { exact: true }).waitFor()
}

async function ready(page) {
  await page.locator('#game canvas').waitFor()
  await page.locator('#phase-title').getByText('Listos para jugar').waitFor()
}

test('menú en español con teclado y mando, perfiles, tres dispositivos y regreso a la arena', async () => {
  await scenario(async page => {
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.getByRole('heading', { name: 'Perfiles y personajes' }).waitFor()
    await pressPad(page, 0, 0)
    await page.getByRole('heading', { name: 'Teclado en pantalla' }).waitFor()
    await pressPad(page, 0, 0)
    await pressPad(page, 0, 1)
    assert.equal(await page.locator('#profile-name').inputValue(), 'A')
    await createProfile(page, 'Familia A')
    await createCharacter(page, 'Bruma', 'tiger', 'mage', '#c4a4fd')
    await createCharacter(page, 'Río', 'monkey', 'warrior')
    await createProfile(page, 'Familia B')
    await createCharacter(page, 'Nube', 'panda', 'archer')
    await page.keyboard.press('Escape')

    await pressPad(page, 0, 0)
    await page.getByRole('heading', { name: 'Formar equipo' }).waitFor()
    await pressPad(page, 0, 15)
    await page.waitForFunction(() => document.querySelector('#party-size').value === '2')
    const slots = page.locator('#party-selectors fieldset')
    await slots.nth(1).getByLabel('Perfil').selectOption({ label: 'Familia B' })
    await slots.nth(0).getByLabel('Dispositivo').selectOption('pad-0')
    assert.ok(await page.locator('#enter-arena').isDisabled())
    await slots.nth(1).getByLabel('Dispositivo').selectOption('keyboard')
    await page.locator('#party-size').selectOption('3')
    await slots.nth(2).getByLabel('Perfil').selectOption({ label: 'Familia A' })
    await slots.nth(2).getByLabel('Personaje').selectOption({ label: 'Río · Guerrero' })
    await slots.nth(2).getByLabel('Dispositivo').selectOption('pad-1')
    await page.locator('#enter-arena').click()
    await ready(page)
    assert.deepEqual(await page.locator('#party h3').allTextContents(), ['Bruma', 'Nube', 'Río'])
    await page.keyboard.down('ArrowDown')
    await setButton(page, 0, 15, true)
    await setButton(page, 1, 12, true)
    await page.waitForTimeout(330)
    await page.keyboard.up('ArrowDown')
    await setButton(page, 0, 15, false)
    await setButton(page, 1, 12, false)
    await pressPad(page, 0, 1)
    await page.waitForFunction(() => document.querySelector('#player-1-mana').value < 95)
    await pressPad(page, 0, 9)
    await page.getByRole('heading', { name: 'Partida en pausa' }).waitFor()
    await page.getByRole('button', { name: 'Volver al inicio' }).last().click()
    await page.getByRole('button', { name: 'Continuar partida' }).waitFor()
    const checkpoint = (await saved(page)).arenas[0]
    assert.equal(checkpoint.round.players.length, 3)
    assert.ok(checkpoint.round.players[0].x > 430)
    assert.ok(checkpoint.round.players[1].y > 250)
    assert.ok(checkpoint.round.players[2].y < 230)
    assert.ok(checkpoint.round.players[0].mana < 99)

    await page.reload()
    await page.getByRole('button', { name: 'Continuar partida' }).click()
    await page.locator('#enter-arena').click()
    await page.getByText('Partida recuperada', { exact: true }).waitFor()
    assert.deepEqual(await page.locator('#party h3').allTextContents(), ['Bruma', 'Nube', 'Río'])
    await page.setViewportSize({ width: 390, height: 844 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await page.keyboard.press('Escape')
    await page.locator('#pause-fullscreen').click()
    await page.locator('#pause-fullscreen').getByText('Salir de pantalla completa').click()
    await page.locator('#pause-fullscreen').getByText('Pantalla completa', { exact: true }).waitFor()
    await page.locator('#change-team').click()
    for (const count of [1, 2]) {
      await page.locator('#party-size').selectOption(String(count))
      await page.locator('#enter-arena').click()
      await ready(page)
      assert.equal(await page.locator('#party article').count(), count)
      await page.keyboard.press('Escape')
      await page.locator('#change-team').click()
    }
    await page.getByRole('heading', { name: 'Formar equipo' }).waitFor()
  })
})

test('migra la arena y la calibración v0.1 y conserva el combate del prototipo', async () => {
  const legacy = freshRound()
  legacy.players[0].mana = 55
  legacy.enemies.forEach((enemy, index) => {
    if (index > 0) enemy.life = 0
  })
  Object.assign(legacy.enemies[0], { x: 420, y: 193 })
  await scenario(async page => {
    await page.getByRole('button', { name: 'Configuración de mandos' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByText(/2 mandos detectados/).waitFor()
    const raw = dialog.locator('.diagnostic-card').nth(1)
    await raw.getByText(/Mapeo no estándar/).waitFor()
    await raw.getByRole('button', { name: 'Configurar pausa' }).click()
    await raw.getByText(/Pulsa el control para pausa/).waitFor()
    await setButton(page, 1, 7, true)
    try {
      await raw.locator('.calibration-status').filter({ hasText: /B7.*Guardado/ }).waitFor()
    } catch (error) {
      throw new Error(await raw.locator('.calibration-status').textContent(), { cause: error })
    } finally {
      await setButton(page, 1, 7, false)
    }
    await dialog.getByRole('button', { name: 'Cerrar' }).click()
    await page.getByRole('button', { name: 'Arena del prototipo v0.1' }).click()
    await page.getByText('Partida recuperada', { exact: true }).waitFor()
    assert.equal(await page.locator('#player-1-mana').evaluate(meter => meter.value), 55)
    await page.keyboard.down('j')
    await page.waitForFunction(() => document.querySelector('#player-1-mana').value > 55)
    await page.keyboard.up('j')
    await pressPad(page, 1, 7)
    await page.getByRole('heading', { name: 'Partida en pausa' }).waitFor()
    assert.equal((await saved(page)).legacyRound.enemies[0].life, 22)
    const state = await saved(page)
    assert.equal(state.calibrations[1][0][1].attacks.basic.index, 4)
    assert.equal(state.calibrations[1][0][1].menu.pause.index, 7)
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('family-arpg.round.v1')).players[0].mana), 55)

    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.waitForFunction(() => document.activeElement?.id === 'game')
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await page.keyboard.down('k')
    await page.getByText('¡Arena despejada!').waitFor()
    await page.keyboard.up('k')
    await page.locator('#arena-message[data-input=ready]').waitFor()
    await pressPad(page, 0, 13)
    await pressPad(page, 0, 9)
    await ready(page)
    assert.equal(await page.locator('#enemies').textContent(), '8')
  }, legacy)
})

test('exporta JSON, valida y restaura una copia y recupera la versión anterior tras corrupción', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Copia A')
    await createCharacter(page, 'Luz', 'dragon', 'summoner')
    await page.locator('#profiles-screen').getByRole('button', { name: 'Volver al inicio' }).click()
    await page.locator('#open-saves').click()
    const downloadEvent = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Exportar partida', exact: true }).click()
    const download = await downloadEvent
    assert.equal(download.suggestedFilename(), 'wildverse-partida.json')
    const { readFile } = await import('node:fs/promises')
    const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
    assert.equal(exported.profiles[0].characters[0].name, 'Luz')
    assert.equal(exported.version, 16)
    assert.equal(exported.profiles[0].characters[0].species, 'dragon')

    await page.locator('#import-save').click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Contenido JSON').fill('{')
    await dialog.getByRole('button', { name: 'Revisar copia' }).click()
    await dialog.getByText('El archivo no contiene JSON válido.').waitFor()
    assert.equal((await saved(page)).profiles[0].name, 'Copia A')
    exported.profiles[0].name = 'Copia B'
    exported.profiles[0].characters[0].species = 'wolf'
    await dialog.getByLabel('Archivo de partida').setInputFiles({
      name: 'partida.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(exported)),
    })
    await dialog.getByRole('button', { name: 'Revisar copia' }).click()
    await dialog.getByRole('button', { name: 'Restaurar esta copia' }).click()
    await page.getByText('Copia restaurada.', { exact: true }).waitFor()
    const restored = await saved(page)
    assert.equal(restored.profiles[0].name, 'Copia B')
    assert.equal(restored.profiles[0].characters[0].species, 'tiger')
    assert.equal((await saved(page, 'before-import')).profiles[0].name, 'Copia A')

    await page.addInitScript(() => {
      window.startupReads = []
      const get = IDBObjectStore.prototype.get
      IDBObjectStore.prototype.get = function (key) {
        if (this.name === 'saves') window.startupReads.push(key)
        return get.call(this, key)
      }
    })
    await page.reload()
    await page.waitForFunction(() => document.activeElement?.id === 'open-party')
    assert.deepEqual(await page.evaluate(() => window.startupReads.filter(key => !key.startsWith('part-'))), ['current', 'before-import'])

    await page.evaluate(() => new Promise((resolve, reject) => {
      const open = indexedDB.open('wildverse', 1)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction('saves', 'readwrite')
        const store = tx.objectStore('saves')
        const head = store.get('current')
        head.onsuccess = () => store.delete(head.result.parts.profiles[0])
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    }))
    await page.reload()
    await page.getByText('Se recuperó el último guardado válido.').waitFor()
    assert.ok((await page.evaluate(() => window.startupReads)).includes('previous'))
    assert.equal((await saved(page)).profiles[0].name, 'Copia A')

    await page.evaluate(() => new Promise((resolve, reject) => {
      const open = indexedDB.open('wildverse', 1)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction('saves', 'readwrite')
        for (const key of ['current', 'previous']) tx.objectStore('saves').put({ revision: key, data: null }, key)
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    }))
    await page.reload()
    await page.getByText('Se recuperó el último guardado válido.').waitFor()
    assert.equal((await saved(page)).profiles[0].name, 'Copia A')

    await overwriteSave(page, { ...restored, version: 99 })
    await page.reload()
    await page.getByText('Hay una partida de una versión posterior. No se sobrescribirá.').waitFor()
    assert.deepEqual(await page.evaluate(() => window.startupReads), ['current'])
    assert.deepEqual(await saved(page), { ...restored, version: 99 })
  })
})

test('el laboratorio ejecuta Conjuro espiritual y una invocación crítica sin guardar la ronda', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Pruebas de combate')
    await createCharacter(page, 'Ascua', 'dragon', 'summoner')
    await page.keyboard.press('Escape')
    await page.locator('#open-party').click()
    await page.locator('#enter-laboratory').click()
    await ready(page)
    await page.getByText('Práctica sin guardado').waitFor()
    await page.locator('.skill-status').getByText(/Conjuro espiritual/).waitFor()
    await page.keyboard.press('Escape')
    await page.getByLabel('Escenario de prueba').selectOption('tank')
    await page.locator('#laboratory-critical').click()
    await page.locator('#laboratory-apply').click()
    await ready(page)
    await page.waitForFunction(() => document.querySelector('#enemies').textContent === '1')
    await page.keyboard.down('j')
    await page.locator('#combat-log').getByText(/Conjuro espiritual: .* daño crítico/).first().waitFor()
    await page.keyboard.up('j')
    await page.keyboard.down('k')
    try {
      await page.locator('#combat-log').getByText(/Invocación de criaturas aliadas: .* daño crítico.*Furia ancestral/).first().waitFor()
    } catch (error) {
      throw new Error(await page.locator('#laboratory-state, #combat-log, #phase-title').allTextContents(), { cause: error })
    } finally { await page.keyboard.up('k') }
    assert.match(await page.locator('#laboratory-state').textContent(), /Aliados invocados: 2/)
    assert.equal((await saved(page)).arenas.length, 0)
  })
})

test('migra una ronda cooperativa v0.2 y revive con interacción continua', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Equipo')
    await createCharacter(page, 'Guardia', 'panda', 'warrior')
    await createCharacter(page, 'Brisa', 'tiger', 'archer')
    const data = await saved(page)
    data.version = 2
    const characters = data.profiles[0].characters.map(character => character.id)
    const round = freshRound(2)
    Object.assign(round.players[0], { x: 70, y: 420 })
    Object.assign(round.players[1], { x: 100, y: 420, life: 0 })
    // Keep the rescue away from the living tank and the two spawns added by migration.
    const { ENEMY_ORDER } = await import('../src/content/combat.ts')
    const tank = ENEMY_ORDER.indexOf('tank')
    round.enemies.forEach((enemy, index) => {
      if (index !== tank) enemy.life = 0
    })
    Object.assign(round.enemies[tank], { x: 915, y: 45 })
    data.arenas = [{ characters, round }]
    await overwriteSave(page, data)
    await page.reload()
    await page.locator('#resume-party').click()
    await page.locator('#enter-arena').click()
    await page.getByText('Partida recuperada', { exact: true }).waitFor()
    assert.equal(await page.locator('#player-2-life').evaluate(meter => meter.value), 0)
    await page.keyboard.down('e')
    await page.locator('#party article').nth(1).getByText(/Resurrección/).waitFor()
    await page.keyboard.up('e')
    await page.locator('#party article').nth(1).getByText(/Resurrección/).waitFor({ state: 'hidden' })
    assert.equal(await page.locator('#player-2-life').evaluate(meter => meter.value), 0)

    await page.keyboard.down('e')
    await page.waitForFunction(() => document.querySelector('#player-2-life').value > 0, undefined, { timeout: 35000 })
    await page.keyboard.up('e')
    await page.keyboard.press('Escape')
    await page.getByRole('heading', { name: 'Partida en pausa' }).waitFor()
    const migrated = await saved(page)
    const checkpoint = migrated.arenas[0]
    assert.equal(checkpoint.round.version, 2)
    assert.equal(checkpoint.round.enemies.length, 10)
    assert.ok(checkpoint.round.players[1].life > 0)

    checkpoint.round.players.forEach(player => { player.life = 0 })
    await overwriteSave(page, migrated)
    await page.reload()
    await page.locator('#resume-party').click()
    await page.locator('#enter-arena').click()
    await page.getByRole('button', { name: 'Volver al punto de control' }).click()
    await ready(page)
    assert.equal(await page.locator('#player-1-life').evaluate(meter => meter.value), 145)
    assert.equal(await page.locator('#enemies').textContent(), '10')
  })
})

test('reparte la XP íntegra al caer un enemigo y al completar la arena, reanuda y equipa un desbloqueo', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Progreso')
    await createCharacter(page, 'Forja', 'panda', 'warrior')
    await createCharacter(page, 'Pista', 'tiger', 'archer')
    const data = await saved(page)
    data.version = 3
    const [forja, pista] = data.profiles[0].characters
    forja.progression = { level: 4, xp: 280 }
    pista.progression = { level: 1, xp: 0 }
    const round = combatRound(2)
    round.players[1].life = 0
    round.enemies.forEach((enemy, index) => { if (index !== 0) enemy.life = 0 })
    Object.assign(round.enemies[0], { x: 420, y: 180, life: 3 })
    data.arenas = [{ characters: [forja.id, pista.id], round }]
    await overwriteSave(page, data)
    await page.reload()
    await page.locator('#resume-party').click()
    let releaseArt
    const artReady = new Promise(resolve => { releaseArt = resolve })
    await page.route('**/art/characters/manifest.json', async route => {
      await artReady
      await route.continue()
    })
    await page.locator('#enter-arena').click()
    try {
      await page.locator('#phase-title').getByText('Cargando escenario…').waitFor()
    } finally {
      releaseArt()
    }
    await ready(page)
    await page.keyboard.down('j')
    await page.getByText('¡Arena despejada!').waitFor()
    await page.keyboard.up('j')
    await page.locator('#save-label').getByText('Guardado local activo').waitFor()
    const progress = (await saved(page)).profiles[0].characters.map(character => character.progression)
    assert.deepEqual(progress, [{ level: 5, xp: 62, points: 8 }, { level: 2, xp: 7, points: 2 }])
    await page.reload()
    await page.locator('#resume-party').click()
    await page.locator('#enter-arena').click()
    await page.getByText('¡Arena despejada!').waitFor()
    await page.locator('#arena-message[data-input=ready]').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('#leave-arena').click()
    await page.locator('#open-profiles').click()
    await page.getByRole('button', { name: 'Progresión de Forja' }).click()
    const editor = page.getByRole('dialog')
    await editor.getByText(/Nivel 5 · 62\/400 XP · 8 puntos/).waitFor()
    assert.equal(await editor.getByRole('option', { name: 'Estocada perforante · Nivel 20' }).isDisabled(), true)
    await editor.getByRole('button', { name: 'Asignar punto a Vitalidad' }).click()
    await editor.getByText(/7 puntos disponibles/).waitFor()
    await editor.getByRole('button', { name: 'Redistribuir puntos' }).click()
    await editor.getByText(/8 puntos disponibles/).waitFor()
    const basic = editor.getByLabel('Ataque básico activo')
    await basic.focus()
    await pressPad(page, 0, 15)
    assert.equal(await basic.inputValue(), 'double-strike')
    await editor.getByRole('button', { name: 'Cerrar progresión' }).click()
    await page.getByRole('button', { name: 'Volver al inicio' }).first().click()
    await page.locator('#resume-party').click()
    await page.locator('#enter-arena').click()
    await page.getByRole('button', { name: 'Volver a jugar' }).click()
    await ready(page)
    await page.keyboard.press('Escape')
    await page.locator('#pause-party-info summary').click()
    await page.locator('#pause-party-details').getByText(/Golpe doble/).waitFor()
    assert.deepEqual((await saved(page)).profiles[0].characters.map(character => character.progression), progress)
  })
})

test('el laboratorio prueba un desbloqueo de nivel 40 con atributos y especie simulados', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Pruebas avanzadas')
    await createCharacter(page, 'Nube', 'monkey', 'summoner')
    await page.keyboard.press('Escape')
    await page.locator('#open-party').click()
    await page.locator('#enter-laboratory').click()
    await ready(page)
    await page.keyboard.press('Escape')
    await page.getByText('Progresión de prueba', { exact: true }).click()
    await page.getByLabel('Clase simulada').selectOption('mage')
    await page.getByLabel('Especie simulada').selectOption('dragon')
    await page.getByLabel('Nivel simulado').selectOption('40')
    await page.getByRole('button', { name: 'Asignar punto a Poder' }).click()
    await page.getByLabel('Ataque especial activo').selectOption('meteor-shower')
    await page.getByLabel('Escenario de prueba').selectOption('tank')
    await page.locator('#laboratory-apply').click()
    await ready(page)
    await page.locator('.xp-resource output').first().getByText(/Nv. 40/).waitFor()
    await page.keyboard.down('k')
    await page.locator('#combat-log').getByText(/Lluvia de meteoritos: .* daño.*Furia ancestral/).first().waitFor()
    await page.keyboard.up('k')
    // The meteor can end the round before the result overlay accepts keyboard shortcuts.
    await page.locator('#pause-arena').click()
    await page.getByLabel('Clase simulada').selectOption('summoner')
    await page.getByLabel('Ataque especial activo').selectOption('summon-wolves')
    await page.locator('#laboratory-apply').click()
    await ready(page)
    await page.keyboard.down('k')
    await page.locator('#combat-log').getByText(/Invocación de lobos: .* daño.*Furia ancestral/).first().waitFor()
    await page.keyboard.up('k')
    const save = await saved(page)
    assert.equal(save.arenas.length, 0)
    const real = save.profiles[0].characters[0]
    assert.equal(real.role, 'summoner')
    assert.equal(real.species, 'monkey')
    assert.deepEqual(real.progression, { level: 1, xp: 0, points: 0 })
    assert.deepEqual(real.attributes, {})
    assert.deepEqual(real.skills, {})
  })
})

test('dos pestañas conservan la revisión ganadora y permiten exportar el trabajo de la pestaña obsoleta', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Compartido')
    const other = await page.context().newPage()
    await other.goto(url)
    await other.waitForFunction(() => document.activeElement?.id === 'open-party')
    await other.locator('#open-profiles').click()

    await createProfile(page, 'Primera pestaña')
    await other.getByLabel('Nombre del perfil', { exact: true }).fill('Segunda pestaña')
    await other.getByRole('button', { name: 'Crear perfil', exact: true }).click()
    await other.locator('#menu-notice').filter({ hasText: 'Guarda una copia JSON' }).waitFor()
    assert.deepEqual((await saved(page)).profiles.map(profile => profile.name), ['Compartido', 'Primera pestaña'])

    await other.keyboard.press('Escape')
    await other.locator('#open-saves').click()
    const download = other.waitForEvent('download')
    await other.locator('#export-save').click()
    const stream = await (await download).createReadStream()
    const chunks = []
    for await (const chunk of stream) chunks.push(chunk)
    assert.deepEqual(JSON.parse(Buffer.concat(chunks).toString()).profiles.map(profile => profile.name),
      ['Compartido', 'Segunda pestaña'])
    await other.close()
  })
})

test('un fallo de escritura no rota copias ni altera el documento existente', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Original')
    const before = await Promise.all(['current', 'previous', 'before-import'].map(key => saved(page, key)))
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (value, key) {
        if (key === 'current') throw new DOMException('Cuota simulada', 'QuotaExceededError')
        return put.call(this, value, key)
      }
    })
    await page.getByLabel('Nombre del perfil', { exact: true }).fill('Trabajo en memoria')
    await page.getByRole('button', { name: 'Crear perfil', exact: true }).click()
    await page.locator('#menu-notice').filter({ hasText: 'Guarda una copia JSON' }).waitFor()
    assert.deepEqual(await Promise.all(['current', 'previous', 'before-import'].map(key => saved(page, key))), before)
    await page.reload()
    await page.waitForFunction(() => document.activeElement?.id === 'open-party')
    assert.deepEqual(await saved(page), before[0])
  })
})

test('una copia por encima del límite se rechaza antes de leerla y deja el guardado intacto', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Copia conservada')
    await page.locator('#profiles-screen').getByRole('button', { name: 'Volver al inicio' }).click()
    const before = await saved(page)
    await page.locator('#open-saves').click()
    await page.locator('#import-save').click()
    await page.locator('#import-file').evaluate(input => {
      const file = new File(['{}'], 'copia-grande.json', { type: 'application/json' })
      // Model file-picker metadata without allocating 64 MiB in the test.
      Object.defineProperty(file, 'size', { value: 64 * 1024 * 1024 + 1 })
      Object.defineProperty(input, 'files', { configurable: true, value: [file] })
      file.text = () => { throw new Error('El archivo no debería leerse') }
    })
    await page.locator('#validate-import').click()
    await page.locator('#import-status').getByText(/64 MiB/).waitFor()
    assert.ok(await page.locator('#apply-import').isHidden())
    assert.deepEqual(await saved(page), before)
  })
})

test('una copia propia superior a 4 MiB se revisa y restaura por archivo', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Copia grande')
    const fixture = await saved(page)
    const ids = Array.from({ length: 18 }, (_, index) => 'personaje-' + index)
    fixture.profiles = Array.from({ length: 3 }, (_, index) => ({
      id: 'perfil-' + index, name: 'Perfil ' + index,
      characters: ids.slice(index * 6, index * 6 + 6).map(id => ({
        id, name: id, species: 'panda', role: 'mage', color: '#67edbc',
        progression: { level: 1, xp: 0, points: 0 }, equipment: {}, skills: {}, attributes: {},
      })),
    }))
    const round = combatRound(3)
    fixture.arenas = ids.flatMap(first => ids.filter(second => second !== first).flatMap(second =>
      ids.filter(third => third !== first && third !== second).map(third => ({ characters: [first, second, third], round }))))
    await overwriteSave(page, fixture)
    await page.reload()
    await page.waitForFunction(() => document.activeElement?.id === 'open-party')
    await page.locator('#open-saves').click()
    const download = page.waitForEvent('download')
    await page.locator('#export-save').click()
    const stream = await (await download).createReadStream()
    const chunks = []
    for await (const chunk of stream) chunks.push(chunk)
    const file = Buffer.concat(chunks)
    assert.ok(file.byteLength > 4 * 1024 * 1024)
    await page.locator('#import-save').click()
    await page.locator('#import-file').setInputFiles({ name: 'copia-propia.json', mimeType: 'application/json', buffer: file })
    await page.locator('#validate-import').click()
    await page.locator('#import-status').filter({ hasText: 'Copia válida · 3 perfiles' }).waitFor()

    // Keep the write transaction open while exercising keyboard cancellation.
    await page.evaluate(() => {
      const open = indexedDB.open('wildverse', 1)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction('saves', 'readwrite')
        const store = tx.objectStore('saves')
        const keepOpen = () => {
          if (!window.releaseWrite) store.count().onsuccess = keepOpen
        }
        tx.oncomplete = () => db.close()
        keepOpen()
      }
    })
    try {
      await page.locator('#apply-import').click()
      await page.locator('#import-dialog[data-capturing="true"]').waitFor()
      await page.keyboard.press('Escape')
      assert.equal(await page.locator('#import-dialog').evaluate(dialog => dialog.open), true)
      assert.ok(await page.getByRole('button', { name: 'Cancelar', exact: true }).isDisabled())
    } finally {
      await page.evaluate(() => { window.releaseWrite = true })
    }
    await page.locator('#menu-notice').filter({ hasText: 'Copia restaurada.' }).waitFor()
    assert.equal((await saved(page)).arenas.length, 18 * 17 * 16)
  })
})

test('las 32 habilidades ejecutan su efecto con Phaser y respetan recursos y recarga', async () => {
  const { createServer } = await import('vite')
  const { SKILLS } = await import('../src/content/skills.ts')
  const { COMBAT } = await import('../src/content/combat.ts')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'skill-probe.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const actual = await page.evaluate(async () => (await import('/tests/fixtures/skills-probe.mjs')).exerciseSkills())
    assert.equal(actual.length, 32)
    const expected = Object.values(SKILLS).flat()
    for (const result of actual) {
      const skill = expected.find(skill => skill.id === result.id)
      assert.ok(skill && result.cast, result.id)
      const delayed = ['rain', 'burst', 'leap', 'bolt', 'summon'].includes(skill.shape)
      assert.equal(result.cooldown, false, result.id)
      assert.equal(result.cost, delayed ? skill.cost : Math.max(0, skill.cost - 4), result.id)
      assert.equal(result.immediate > 0, !delayed, result.id)
      assert.ok(result.firstDamage > 0, result.id)
      assert.equal(result.companionCount, skill.shape === 'summon' ? (skill.summon ?? COMBAT.ally).count : 0, result.id)
      assert.equal(result.remainingCompanions, 0, result.id)
      if (result.companionCount) {
        assert.equal(result.rabbitTexture, 'woodland-rabbit', result.id)
        assert.ok(['1', '2'].includes(result.hopFrame), result.id)
        assert.ok(result.strikeFrames.includes('3') && result.strikeFrames.includes('4'), result.id)
      }
      assert.equal(result.moved, skill.shape === 'leap', result.id)
      assert.equal(result.buff, skill.shape === 'buff', result.id)
      if (skill.slow) assert.ok(result.slowed, result.id)
      if (skill.shape === 'chain' || skill.pierce) assert.ok(result.hitTargets > 1, result.id)
      const impacts = skill.repeats?.count ?? 1
      if (impacts > 1) assert.ok(result.distinctLifeValues >= impacts, result.id)
    }
  } finally {
    await page?.close()
    await fixture.close()
  }
})

test('un cierre abrupto del renderizador conserva el último guardado confirmado', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Confirmado')
    await page.evaluate(() => new Promise((resolve, reject) => {
      const open = indexedDB.open('wildverse', 1)
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction('saves', 'readwrite')
        const store = tx.objectStore('saves')
        const request = store.get('current')
        request.onsuccess = () => {
          const entry = request.result
          const profile = store.get(entry.parts.profiles[0])
          profile.onsuccess = () => {
            entry.parts.profiles[0] = 'part-uncommitted'
            store.put({ ...profile.result, name: 'Sin confirmar' }, 'part-uncommitted')
            const write = store.put(entry, 'current')
            write.onsuccess = () => {
              const keepOpen = () => { store.count().onsuccess = keepOpen }
              keepOpen()
              resolve()
            }
          }
        }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    }))
    const context = page.context()
    const cdp = await context.newCDPSession(page)
    const crashed = page.waitForEvent('crash')
    void cdp.send('Page.crash').catch(() => undefined)
    await crashed
    const replacement = await context.newPage()
    await replacement.goto(url)
    await replacement.waitForFunction(() => document.activeElement?.id === 'open-party')
    assert.equal((await saved(replacement)).profiles[0].name, 'Confirmado')
    await replacement.close()
  })
})

test('el monitor y las cuatro cargas de estrés se limitan al laboratorio', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Pruebas de rendimiento')
    await createCharacter(page, 'Bruma', 'tiger', 'mage')
    await createCharacter(page, 'Río', 'monkey', 'archer')
    await createCharacter(page, 'Ascua', 'dragon', 'summoner')
    const before = await saved(page)
    await page.keyboard.press('Escape')
    await page.locator('#open-party').click()
    await page.locator('#party-size').selectOption('3')
    await page.locator('#enter-laboratory').click()
    await ready(page)
    const monitor = page.locator('#laboratory-monitor')
    const output = page.locator('#laboratory-performance')
    assert.ok(await output.isHidden())
    for (const count of [12, 30, 60, 100]) {
      await page.keyboard.press('Escape')
      await page.getByLabel('Escenario de prueba').selectOption('stress-' + count)
      if (count === 100) {
        assert.equal(await monitor.getAttribute('aria-pressed'), 'false')
        await monitor.click()
        assert.equal(await monitor.getAttribute('aria-pressed'), 'true')
      }
      await page.locator('#laboratory-apply').click()
      await page.waitForFunction(count => document.querySelector('#enemies').textContent === String(count), count)
      await page.locator('#laboratory-scale').filter({ hasText: count + ' enemigos iniciales' }).waitFor()
    }
    await output.filter({ hasText: /[\d,]+ FPS medios · [\d,]+ ms\/fotograma · 103 entidades activas/ }).waitFor()
    const sample = await output.textContent()
    for (const value of sample.matchAll(/([\d,]+) (?:FPS|ms)/g)) assert.ok(Number(value[1].replace(',', '.')) > 0)
    await page.keyboard.down('j')
    try {
      await page.locator('#arena-message').waitFor({ state: 'hidden' })
    } finally {
      await page.keyboard.up('j')
    }

    const comparison = page.locator('#graphics-comparison')
    await comparison.filter({ hasText: /Definitivos solicitados: [\d,]+ FPS/ }).waitFor()
    await page.keyboard.press('Escape')
    await page.getByText('Laboratorio gráfico', { exact: true }).click()
    await page.locator('#graphics-mode').selectOption('provisional')
    await page.locator('#laboratory-apply').click()
    await ready(page)
    await page.keyboard.down('j')
    try {
      await comparison.filter({ hasText: /Provisionales: [\d,]+ FPS .* Definitivos solicitados: [\d,]+ FPS/ }).waitFor()
    } finally {
      await page.keyboard.up('j')
    }

    await page.keyboard.press('Escape')
    await monitor.click()
    assert.ok(await output.isHidden())
    await monitor.click()
    await page.locator('#leave-arena').click()
    await page.locator('#open-party').waitFor()
    assert.deepEqual(await saved(page), before)

    await page.locator('#open-party').click()
    await page.locator('#enter-arena').click()
    await ready(page)
    await page.waitForFunction(() => document.querySelector('#enemies').textContent === '12')
    await page.keyboard.press('Escape')
    assert.ok(await monitor.isHidden())
    assert.ok(await output.isHidden())
    assert.equal(await monitor.getAttribute('aria-pressed'), 'false')
  })
})

test('el laboratorio gráfico carga hojas y atlas, sostiene la caída y ofrece respaldo por fotograma', async () => {
  await scenario(async page => {
    const png = Buffer.from(await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 4
      canvas.height = 2
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#ff00ff'
      ctx.fillRect(0, 0, 2, 2)
      ctx.fillStyle = '#008800'
      ctx.fillRect(2, 0, 2, 2)
      return canvas.toDataURL().split(',')[1]
    }), 'base64')
    const requests = []
    const clip = (texture, ids, fps = 10) => ({
      texture, fps, frames: ids.map(id => ({ id, pivot: [1, 1], anchors: { weapon: [2, 1] } })),
    })
    await page.route('**/art/characters/**', async route => {
      const file = new URL(route.request().url()).pathname.split('/').at(-1)
      requests.push(file)
      if (file === 'manifest.json') return route.fulfill({ json: {
        version: 1,
        textures: {
          body: { kind: 'sheet', image: 'body.png', width: 2, height: 2 },
          atlas: { kind: 'atlas', image: 'equipment.png', data: 'equipment.json' },
          missing: { kind: 'sheet', image: 'missing.png', width: 2, height: 2 },
        },
        bodies: { tiger: {
          idle: { all: clip('body', [0]), north: clip('missing', [0]) },
          fall: { all: clip('body', [0, 1], 5) },
          revive: { all: clip('body', [999]) },
          special: { all: clip('atlas', ['staff']) },
        } },
        weapons: { spellbook: { idle: { all: clip('atlas', ['staff']) } } },
      } })
      if (file === 'equipment.json') return route.fulfill({ json: { frames: {
        staff: { frame: { x: 2, y: 0, w: 2, h: 2 } }, ignored: {},
      } } })
      if (file === 'missing.png' && requests.filter(request => request === file).length === 1) return route.abort()
      return route.fulfill({ contentType: 'image/png', body: png })
    })
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Arte de prueba')
    await createCharacter(page, 'Guía', 'tiger', 'warrior')
    const original = await saved(page)
    await page.keyboard.press('Escape')
    await page.locator('#open-party').click()
    await page.locator('#enter-laboratory').click()
    await ready(page)

    const panel = page.getByText('Laboratorio gráfico', { exact: true })
    const status = page.locator('#graphics-preview-status')
    async function openEditor() {
      await page.keyboard.press('Escape')
      await panel.waitFor()
      if (!await panel.evaluate(el => el.parentElement.open)) await panel.click()
    }
    await openEditor()
    assert.equal(await page.locator('#graphics-species option').count(), 4)
    assert.equal(await page.locator('#graphics-class option').count(), 4)
    assert.equal(await page.locator('#graphics-pose option').count(), 9)
    await page.locator('#graphics-class').selectOption('mage')
    await page.locator('#graphics-direction').selectOption('north')
    await page.locator('#graphics-overlay').click()
    await page.locator('#graphics-play').click()
    await status.filter({ hasText: 'Reposo y respiración · Fotograma 0 · Modelo chibi' }).waitFor()

    await openEditor()
    await page.locator('#graphics-pose').selectOption('special')
    await page.locator('#graphics-speed').selectOption('0.25')
    await page.locator('#graphics-play').click()
    await status.filter({ hasText: 'Ataque especial · Fotograma staff · Modelo chibi' }).waitFor()

    await openEditor()
    await page.locator('#graphics-pose').selectOption('fall')
    await page.locator('#graphics-speed').selectOption('2')
    await page.locator('#graphics-play').click()
    await status.filter({ hasText: 'Derribado · Fotograma 1 · Modelo chibi' }).waitFor()
    await page.waitForTimeout(500)
    assert.equal(await status.textContent(), 'Derribado · Fotograma 1 · Modelo chibi')

    await openEditor()
    await page.locator('#graphics-pose').selectOption('revive')
    await page.locator('#graphics-speed').selectOption('0.25')
    await page.locator('#graphics-play').click()
    await status.filter({ hasText: /Resurrección .* Reposo chibi de respaldo/ }).waitFor()

    await openEditor()
    await page.locator('#graphics-mode').selectOption('provisional')
    await page.locator('#graphics-pose').selectOption('idle')
    await page.locator('#graphics-play').click()
    await status.filter({ hasText: /Reposo y respiración .* Provisional/ }).waitFor()
    for (const file of ['manifest.json', 'body.png', 'equipment.png', 'equipment.json']) {
      assert.equal(requests.filter(request => request === file).length, 1, file)
    }
    assert.equal(requests.filter(request => request === 'missing.png').length, 2)
    assert.deepEqual(await saved(page), original)

    await openEditor()
    await page.locator('#laboratory-apply').click()
    await ready(page)
    assert.ok(await status.isHidden())
  })
})

test('el bestiario gráfico carga un enemigo, orienta el sprite, sostiene la derrota y admite respaldo', async () => {
  await scenario(async page => {
    const requests = []
    await page.route('**/art/enemies/forest/**', route => {
      const path = new URL(route.request().url()).pathname
      assert.ok(path.startsWith('/family-arpg/art/enemies/forest/'))
      const file = path.split('/').at(-1)
      requests.push(file)
      return file === 'wolf.png' ? route.abort() : route.continue()
    })
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Bestiario')
    await createCharacter(page, 'Vigía', 'tiger', 'warrior')
    const original = await saved(page)
    await page.keyboard.press('Escape')
    await page.locator('#open-party').click()
    await page.locator('#enter-laboratory').click()
    await ready(page)
    assert.deepEqual(requests, [])

    const panel = page.getByText('Bestiario gráfico del Bosque', { exact: true })
    const status = page.locator('#graphics-preview-status')
    async function openBestiary() {
      await page.keyboard.press('Escape')
      await panel.waitFor()
      if (!await panel.evaluate(el => el.parentElement.open)) await panel.click()
    }
    await openBestiary()
    assert.equal(await page.locator('#enemy-graphics-species option').count(), 6)
    await page.locator('#enemy-graphics-species').selectOption('spider')
    await page.locator('#enemy-graphics-pose').selectOption('death')
    await page.locator('#enemy-graphics-direction').selectOption('west')
    await page.locator('#enemy-graphics-effect').selectOption('spider-web')
    await page.locator('#enemy-graphics-play').click()
    await status.getByText('Derrota · Fotograma 23 · Lateral oeste').waitFor()
    await page.waitForTimeout(300)
    assert.equal(await status.textContent(), 'Derrota · Fotograma 23 · Lateral oeste')
    assert.deepEqual(new Set(requests), new Set(['manifest.json', 'spider.png', 'spider-impact.png', 'spider-web.png']))

    await openBestiary()
    await page.locator('#enemy-graphics-species').selectOption('wolf')
    await page.locator('#enemy-graphics-play').click()
    await status.getByText(/Derrota .* Provisional/).waitFor()
    assert.equal(requests.filter(file => file === 'manifest.json').length, 1)
    assert.equal(requests.filter(file => file === 'wolf.png').length, 1)
    assert.deepEqual(await saved(page), original)
    await openBestiary()
    await page.locator('#laboratory-apply').click()
    await ready(page)
    assert.ok(await status.isHidden())
  })
})

test('Bosque en solitario: entrada, recompensa atómica, punto de control, oleada y reintento', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Exploradores')
    await createCharacter(page, 'Forja', 'panda', 'warrior')
    const alpha = await saved(page)
    alpha.version = 5
    const forest = startForest(1, 'alpha-antigua')
    alpha.arenas = [{ characters: [alpha.profiles[0].characters[0].id], forest, round: forestRound(forest) }]
    await overwriteSave(page, alpha)
    await page.reload()
    await page.locator('#open-party').click()
    await page.locator('#enter-forest').focus()
    await page.keyboard.press('Enter')
    await ready(page)
    await page.locator('#forest-objective').getByText(/Encuentro 1\/5 · Entrada al bosque · Oleada 1\/4/).waitFor()
    await page.locator('#save-label').getByText('Partida recuperada').waitFor()
    const base = await saved(page)
    assert.equal(base.arenas[0].round.enemies.length, 5)
    assert.equal(base.arenas[0].forest.encounter, 0)
    const fixture = structuredClone(base)
    const [checkpoint] = fixture.arenas
    fixture.arenas.push({ characters: checkpoint.characters, round: combatRound(1) })
    checkpoint.forest.wave = FOREST_ENCOUNTERS[0].waves.length - 1
    checkpoint.round = forestRound(checkpoint.forest)
    checkpoint.round.enemies.forEach(enemy => { enemy.life = 0 })
    Object.assign(checkpoint.round.enemies[0], { x: 480, y: 284, life: 0.1 })
    await overwriteSave(page, fixture)
    await page.reload()
    await page.getByRole('button', { name: 'Continuar Bosque encantado' }).click()
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'enter-forest')
    await page.keyboard.press('Enter')
    await ready(page)
    await page.evaluate(() => {
      window.originalForestPut = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (value, key) {
        if (key === 'current') throw new DOMException('Cuota simulada', 'QuotaExceededError')
        return window.originalForestPut.call(this, value, key)
      }
    })
    await page.keyboard.down('j')
    await page.locator('#phase-title').getByText('Punto de control alcanzado').waitFor()
    await page.keyboard.up('j')
    await page.locator('#save-label').getByText('Guardado local no disponible').waitFor()
    const rejected = await saved(page)
    assert.equal(rejected.arenas[0].forest.cleared, false)
    assert.equal(rejected.profiles[0].characters[0].progression.level, 1)
    await page.evaluate(() => { IDBObjectStore.prototype.put = window.originalForestPut })
    await page.keyboard.press('Escape')
    await page.locator('#save-label').getByText('Guardado local activo').waitFor()
    const committed = await saved(page)
    assert.equal(committed.arenas[0].forest.cleared, true)
    assert.deepEqual(committed.profiles[0].characters[0].progression, { level: 2, xp: 10, points: 2 })
    assert.deepEqual(committed.arenas[1].round, fixture.arenas[1].round)

    await page.reload()
    await page.locator('#resume-party').click()
    await page.keyboard.press('Enter')
    await page.locator('#phase-title').getByText('Punto de control alcanzado').waitFor()
    await page.waitForFunction(() => document.activeElement?.id === 'arena-message')
    await pressPad(page, 0, 13)
    await pressPad(page, 0, 9)
    await ready(page)
    await page.locator('#forest-objective').getByText(/Encuentro 2\/5 · Sendero de las criaturas · Oleada 1\/5/).waitFor()
    await page.locator('#save-label').getByText('Guardado local activo').waitFor()
    const advanced = await saved(page)
    const next = advanced.arenas[0]
    assert.equal(next.forest.run, base.arenas[0].forest.run)
    assert.deepEqual(advanced.profiles, committed.profiles)
    const respite = structuredClone(advanced)
    respite.arenas[0].round.enemies.forEach(enemy => { enemy.life = 0 })
    await overwriteSave(page, respite)
    await page.reload()
    await page.locator('#resume-party').click()
    await page.keyboard.press('Enter')
    await page.locator('#phase-title').getByText('Oleada despejada').waitFor()
    await page.locator('#forest-objective').getByText(/Encuentro 2\/5 · Sendero de las criaturas · Oleada 2\/5/).waitFor()
    await page.locator('#save-label').getByText('Guardado local activo').waitFor()
    assert.equal((await saved(page)).arenas[0].forest.wave, 1)
    const defeated = structuredClone(advanced)
    const lost = defeated.arenas[0]
    lost.forest.wave = 1
    lost.round = forestRound(lost.forest)
    lost.round.players[0].life = 0
    await overwriteSave(page, defeated)
    await page.reload()
    await page.locator('#resume-party').click()
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: 'Volver al punto de control' }).click()
    await ready(page)
    await page.locator('#save-label').getByText('Guardado local activo').waitFor()
    const retried = await saved(page)
    assert.equal(retried.arenas[0].forest.encounter, 1)
    assert.equal(retried.arenas[0].forest.wave, 0)
    assert.equal(retried.arenas[0].round.players[0].life, 100)
    assert.deepEqual(retried.profiles, committed.profiles)
  })
})

test('Bosque con tres dispositivos: Guardián, victoria, estadísticas, copia propia y repetición', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Equipo del bosque')
    await createCharacter(page, 'Pista', 'panda', 'warrior')
    await createCharacter(page, 'Río', 'tiger', 'archer')
    await createCharacter(page, 'Nube', 'dragon', 'mage')
    const data = await saved(page)
    const characters = data.profiles[0].characters.map(character => character.id)
    const encounter = FOREST_ENCOUNTERS.length - 1
    const forest = { ...startForest(3, 'forest-trio'), encounter, wave: FOREST_ENCOUNTERS[encounter].waves.length - 1 }
    forest.players[0].damage = 310
    forest.players[1].revives = 1
    const round = forestRound(forest)
    for (const character of data.profiles[0].characters) {
      character.progression = grantXp(character.progression, forestXp(forest))
    }
    round.players[0] = { ...round.players[0], x: 480, y: 240 }
    round.enemies[0].life = 22.04
    data.arenas = [{ characters, round, forest }]
    await overwriteSave(page, data)
    await page.reload()
    await page.locator('#resume-party').click()
    await page.waitForFunction(() => document.activeElement?.id === 'enter-forest')
    await setButton(page, 0, 0, true)
    try { await page.locator('#arena-screen').waitFor() }
    finally { await setButton(page, 0, 0, false) }
    await ready(page)
    assert.equal(await page.locator('#party article').count(), 3)
    await page.getByText('Guardián del bosque · Fase 1/2', { exact: true }).waitFor()
    const restoredBar = page.getByLabel('Guardián del bosque · Fase 1/2')
    assert.equal(Number(await restoredBar.getAttribute('aria-valuemax')), FOREST_BOSSES.guardian.life * 2.64)
    assert.ok(Math.abs(Number(await restoredBar.evaluate(bar => bar.style.getPropertyValue('--boss-health'))) - 22.04 / 44) < 1e-8)
    await page.keyboard.down('j')
    await page.getByText('Guardián del bosque · Fase 2/2', { exact: true }).waitFor()
    await page.keyboard.up('j')
    await page.locator('#forest-boss-tell').getByText(/Pisotón/).waitFor()

    const finishing = structuredClone(data)
    finishing.arenas[0].round.enemies[0].life = 0.05
    await overwriteSave(page, finishing)
    await page.reload()
    await page.locator('#resume-party').click()
    await page.keyboard.press('Enter')
    await ready(page)
    await page.keyboard.down('j')
    await page.getByText('¡Bosque encantado liberado!').waitFor()
    await page.keyboard.up('j')
    await page.locator('#save-label').getByText('Guardado local activo').waitFor()
    await page.getByRole('heading', { name: 'Estadísticas de la aventura' }).waitFor()
    assert.equal(await page.locator('#forest-results-players tr').count(), 3)
    assert.equal(await page.locator('#forest-results-party tr').first().getByRole('rowheader').textContent(), 'Equipo')
    const won = await saved(page)
    assert.ok(won.arenas[0].forest.players[0].damage > 310)
    assert.ok(won.profiles[0].characters.every(character => character.progression.level === 6))

    await page.locator('#arena-message[data-input=ready]').waitFor()
    await pressPad(page, 1, 13)
    await pressPad(page, 1, 9)
    await ready(page)
    await page.locator('#forest-objective').getByText(/Encuentro 1\/5/).waitFor()
    await page.locator('#save-label').getByText('Guardado local activo').waitFor()
    const replay = await saved(page)
    assert.notEqual(replay.arenas[0].forest.run, won.arenas[0].forest.run)
    assert.equal(replay.arenas[0].round.enemies.length, 7)
    assert.deepEqual(replay.profiles, won.profiles)

    await page.keyboard.press('Escape')
    await page.locator('#leave-arena').click()
    await page.locator('#open-saves').click()
    const download = page.waitForEvent('download')
    await page.locator('#export-save').click()
    const chunks = []
    for await (const chunk of await (await download).createReadStream()) chunks.push(chunk)
    const copy = Buffer.concat(chunks)
    assert.deepEqual(JSON.parse(copy.toString()), JSON.parse(JSON.stringify(replay)))
    await page.locator('#import-save').click()
    await page.locator('#import-file').setInputFiles({ name: 'bosque.json', mimeType: 'application/json', buffer: copy })
    await page.locator('#validate-import').click()
    await page.locator('#import-status').getByText(/Copia válida/).waitFor()
    await page.locator('#apply-import').click()
    await page.locator('#menu-notice').getByText('Copia restaurada.').waitFor()
    assert.deepEqual(await saved(page), replay)
  })
})

test('un dúo supera todas las oleadas del Bosque y completa la aventura con ataques de Phaser', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'forest-probe.html'
    page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () => (await import('/tests/fixtures/forest-probe.mjs')).exerciseForest())
    assert.equal(result.phase, 'victory')
    assert.deepEqual(result.waves, FOREST_ENCOUNTERS.flatMap(({ waves }, encounter) => waves.map((_, wave) => `${encounter}/${wave}`)))
    assert.equal(result.invalid, 0)
    assert.deepEqual(result.levels, [6, 6])
    assert.equal(result.xp, 1385)
    assert.deepEqual(errors, [])
  } finally {
    await page?.close()
    await fixture.close()
  }
})

test('la mazmorra desplaza cámara y minimapa, activa al explorar y restaura un cofre y su XP', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Exploración')
    await createCharacter(page, 'Forja', 'panda', 'warrior')
    await page.keyboard.press('Escape')
    await page.locator('#open-party').click()
    assert.ok(await page.locator('#enter-forest').isHidden())
    await page.locator('#enter-village').focus()
    await page.keyboard.press('Enter')
    await page.locator('#village-screen').waitFor()
    await page.locator('#forest-phase').selectOption(FOREST_DUNGEON.id)
    await page.locator('#enter-dungeon').focus()
    await page.keyboard.press('Enter')
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    await page.locator('#save-label').getByText('Guardado local activo').waitFor()
    const before = await saved(page)
    const start = before.dungeons[0].dungeon
    const seen = Number(await page.locator('#dungeon-minimap').getAttribute('data-explored'))
    assert.ok(seen > 0)
    assert.equal(start.active.length, 0)
    await page.keyboard.down('d')
    await page.waitForFunction(() => Number(document.querySelector('#enemies').textContent) > 0)
    await page.waitForFunction(initial => Number(document.querySelector('#dungeon-minimap').dataset.explored) > initial, seen)
    await page.keyboard.up('d')
    await page.keyboard.press('Escape')
    await page.locator('#arena-menu[open]').waitFor()
    const explored = await saved(page)
    assert.ok(explored.dungeons[0].dungeon.players[0].x > start.players[0].x + 130)

    const [character] = explored.profiles[0].characters
    const [chest] = FOREST_DUNGEON.chests
    const fixture = startDungeon(FOREST_DUNGEON, 1, start.run)
    fixture.checkpoint = 1
    fixture.cleared = [...FOREST_DUNGEON.zones[0].required]
    fixture.players = dungeonParty(chest.position, 1)
    character.progression = grantXp(character.progression, FOREST_DUNGEON.zones[0].xp)
    explored.dungeons[0].dungeon = fixture
    await overwriteSave(page, explored)
    await page.reload()
    await page.locator('#resume-dungeon').click()
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'resume-expedition')
    await page.locator('#enter-village').focus()
    await page.keyboard.press('Enter')
    await page.locator('#village-screen').waitFor()
    await page.keyboard.press('Enter')
    await page.getByText('Listos para explorar', { exact: true }).waitFor()

    await page.evaluate(() => {
      window.originalDungeonPut = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (value, key) {
        if (key === 'current') throw new DOMException('Cuota simulada', 'QuotaExceededError')
        return window.originalDungeonPut.call(this, value, key)
      }
    })
    await page.keyboard.down('e')
    await page.locator('#dungeon-prompt').getByText(/Cofre entre los helechos · \+75 XP/).waitFor()
    await page.keyboard.up('e')
    await page.locator('#save-label').getByText('Guardado local no disponible').waitFor()
    const rejected = await saved(page)
    assert.deepEqual(rejected.dungeons[0].dungeon.chests, [])
    assert.equal(rejected.profiles[0].characters[0].gold ?? 0, character.gold ?? 0)
    assert.deepEqual(rejected.profiles[0].characters[0].progression, { level: 2, xp: 10, points: 2 })

    await page.keyboard.press('Escape')
    await page.locator('#pause-village').click()
    await page.locator('#confirm-village-return').click()
    await page.locator('#village-return-status').getByText(/No se pudo guardar la expedición/).waitFor()
    assert.ok(await page.locator('#village-screen').isHidden())
    await page.evaluate(() => { IDBObjectStore.prototype.put = window.originalDungeonPut })
    await page.locator('#arena-menu').getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.keyboard.press('Escape')
    await page.locator('#save-label').getByText('Guardado local activo').waitFor()
    const restored = await saved(page)
    assert.deepEqual(restored.dungeons[0].dungeon.chests, ['helechos'])
    assert.equal(restored.profiles[0].characters[0].gold, (character.gold ?? 0) + 10)
    assert.deepEqual(restored.profiles[0].characters[0].progression, { level: 2, xp: 85, points: 2 })
    assert.ok(restored.dungeons[0].dungeon.seen.length > 0)

    restored.dungeons[0].dungeon.players[0].life = 0
    await overwriteSave(page, restored)
    await page.reload()
    await page.locator('#resume-dungeon').click()
    await page.locator('#enter-village').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.down('j')
    await page.locator('#enter-dungeon').click()
    await page.locator('#arena-message[data-phase=defeat][data-input=release]').waitFor()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    assert.ok(await page.locator('#play-again').isVisible())
    await page.keyboard.up('j')
    await page.locator('#arena-message[data-input=ready]').waitFor()
    await page.keyboard.press('Enter')
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'arena-message')
    await page.keyboard.press('Shift+Tab')
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'play-again')
    await page.keyboard.press('Enter')
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    await page.locator('#save-label').getByText('Guardado local activo').waitFor()
    const retried = await saved(page)
    assert.deepEqual(retried.dungeons[0].dungeon.chests, ['helechos'])
    assert.ok(restored.dungeons[0].dungeon.seen.every(tile => retried.dungeons[0].dungeon.seen.includes(tile)))
    assert.equal(retried.dungeons[0].dungeon.players[0].x, FOREST_DUNGEON.zones[1].checkpoint.x)
    assert.deepEqual(retried.profiles, restored.profiles)

    await page.keyboard.press('Escape')
    await page.locator('#leave-arena').click()
    await page.locator('#open-saves').click()
    const download = page.waitForEvent('download')
    await page.locator('#export-save').click()
    const chunks = []
    for await (const chunk of await (await download).createReadStream()) chunks.push(chunk)
    await page.locator('#import-save').click()
    await page.locator('#import-file').setInputFiles({ name: 'mazmorra.json', mimeType: 'application/json', buffer: Buffer.concat(chunks) })
    await page.locator('#validate-import').click()
    await page.locator('#import-status').getByText(/Copia válida/).waitFor()
    await page.locator('#apply-import').click()
    await page.locator('#menu-notice').getByText('Copia restaurada.').waitFor()
    assert.deepEqual((await saved(page)).dungeons, retried.dungeons)
  })
})

test('las hojas y efectos del Bosque se sincronizan con los ataques y conservan sus colisiones', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'bestiary-probe.html'
    page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () => (await import('/tests/fixtures/bestiary-probe.mjs')).exerciseBestiary())
    const detail = JSON.stringify(result)
    assert.equal(result.frames.length, 14, detail)
    assert.equal(result.frames.reduce((sum, count) => sum + count, 0), 240)
    assert.equal(result.declaredEffects, 8)
    assert.ok(result.shot.shotTell && result.shot.visibleShot, detail)
    assert.equal(result.shot.beforeFlight, 100)
    assert.ok(result.shot.hit < 100 && result.shot.behind === 100, detail)
    assert.ok(result.blockedProjectile, detail)
    assert.ok(result.healing && result.healedLife > 15, detail)
    assert.equal(result.maxByOwner, 2, detail)
    assert.equal(result.maxSummons, 4, detail)
    assert.ok(result.chargeWarned && result.chargeEffect && result.tankHit && result.tankMelee, detail)
    assert.ok(result.spiderImpact && result.bossWarning && result.pulseResolved, detail)
    assert.equal(result.phase, 2)
    assert.deepEqual(result.effects, ['ent-charge', 'guardian-beam', 'guardian-pulse', 'guardian-roots',
      'shaman-heal', 'shaman-summon', 'spider-impact'])
    assert.deepEqual(result.rawMetadata, [])
    assert.ok(result.pool > 0 && result.pool <= 12 && result.activeEffects === 0, detail)
    assert.deepEqual(result.strike, { frame: 15, west: true, radius: result.collisionRadius })
    assert.deepEqual(result.death, { last: 23, bodyEnabled: false, finished: true })
    assert.deepEqual(errors, [])
  } finally {
    await page?.close()
    await fixture.close()
  }
})

test('un dúo y un trío recorren las cinco zonas, vencen al Guardián y liberan el terreno al salir', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'dungeon-probe.html'
    page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    for (const party of [['warrior', 'archer'], ['warrior', 'mage', 'archer']]) {
      const result = await page.evaluate(async party => (await import('/tests/fixtures/dungeon-probe.mjs')).exerciseDungeon(party), party)
      assert.equal(result.phase, 'victory', JSON.stringify(result))
      assert.deepEqual(result.checkpoints, [0, 1, 2, 3, 4])
      assert.equal(result.invalid, 0)
      assert.ok(result.visited > 100)
      assert.ok(result.finalPosition.x > 8800 && result.maxScroll > 8000)
      assert.ok(result.xp >= 1385)
      assert.ok(result.packs.includes('nido-4') && result.packs.includes('santuario-4'))
      assert.ok(result.initialTerrain.length > 0 && result.maxTerrain < 24)
      assert.ok(result.finalTerrain.length > 0 && result.finalTerrain.every(key => !result.initialTerrain.includes(key)))
      assert.equal(result.terrainPainted, true)
      assert.deepEqual(result.terrainAfterShutdown, [])
      assert.equal(result.initialBestiary.length, 7)
      assert.ok(result.finalBestiary.includes('forest-enemy-spider'))
      assert.ok(result.finalBestiary.includes('forest-enemy-guardian'))
      assert.ok(!result.finalBestiary.includes('forest-enemy-spider-web'))
      assert.deepEqual(result.bestiaryAfterDestroy, [])
      assert.deepEqual(result.rawArtMetadata, [])
      assert.equal(result.party.length, party.length)
      assert.ok(result.party.every(player => player.x > 8500 && player.level > 1), JSON.stringify(result.party))
    }
    assert.deepEqual(errors, [])
  } finally {
    await page?.close()
    await fixture.close()
  }
})

async function takeFirstRealLoot(page) {
  for (const key of ['d', 'j', 'k']) await page.keyboard.down(key)
  let drop
  let collected
  for (let attempt = 0; attempt < 110 && !drop && !collected; attempt++) {
    const current = await saved(page)
    drop = current.dungeons[0]?.loot?.[0]
    collected = current.profiles[0].characters[0].items?.[0]
    if (!drop && !collected) await page.waitForTimeout(140)
  }
  for (const key of ['d', 'j', 'k']) await page.keyboard.up(key)
  assert.ok(drop || collected, 'El primer enemigo derrotado debe conceder botín.')
  for (let attempt = 0; attempt < 6 && !collected; attempt++) {
    await page.keyboard.press('Escape')
    await page.locator('#arena-menu[open]').waitFor()
    await page.waitForTimeout(150)
    const current = await saved(page)
    collected = current.profiles[0].characters[0].items?.[0]
    const state = current.dungeons[0].dungeon.players[0]
    await page.locator('#arena-menu').getByRole('button', { name: 'Continuar' }).click()
    if (collected) break
    const dx = drop.position.x - state.x, dy = drop.position.y - state.y
    const key = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'd' : 'a') : (dy > 0 ? 's' : 'w')
    await page.keyboard.press(key, { delay: Math.min(750, Math.max(100, Math.max(Math.abs(dx), Math.abs(dy)) * 4)) })
    collected = (await saved(page)).profiles[0].characters[0].items?.[0]
  }
  let item = collected
  for (let attempt = 0; attempt < 30 && !item; attempt++) {
    item = (await saved(page)).profiles[0].characters[0].items?.[0]
    if (!item) await page.waitForTimeout(100)
  }
  assert.ok(item, 'La primera pieza debe recogerse automáticamente.')
  return item
}

test('una aventura de nivel 1 da botín real y permite comparar, equipar, combatir y recargar', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Exploradores')
    await createCharacter(page, 'Forja', 'panda', 'warrior')
    const old = await saved(page)
    old.version = 6
    old.profiles[0].characters[0].equipment.helmet = 'referencia-v06'
    await page.keyboard.press('Escape')
    await page.locator('#open-saves').click()
    await page.locator('#import-save').click()
    await page.locator('#import-file').setInputFiles({ name: 'v6.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(old)) })
    await page.locator('#validate-import').click()
    await page.locator('#import-status').getByText(/Copia válida/).waitFor()
    await page.locator('#apply-import').click()
    await page.locator('#menu-notice').getByText('Copia restaurada.').waitFor()
    const migrated = await saved(page)
    assert.equal(migrated.version, 16)
    assert.equal(migrated.profiles[0].characters[0].legacyEquipment.helmet, 'referencia-v06')
    await page.keyboard.press('Escape')
    await page.locator('#open-party').click()
    const selection = page.locator('#party-selectors').getByRole('button', { name: 'Inventario' })
    await selection.click()
    await page.locator('#inventory-capacity').getByText('Mochila · 0/30').waitFor()
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => document.activeElement?.textContent === 'Inventario')
    await page.locator('#enter-village').click()
    await page.locator('#forest-phase').selectOption(FOREST_DUNGEON.id)
    await page.locator('#enter-dungeon').click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()

    const item = await takeFirstRealLoot(page)
    assert.equal(item.level, 1)
    assert.match(item.id, /-enemy-/)
    assert.ok(!(await saved(page)).dungeons[0].loot?.some(drop => drop.item.id === item.id))
    await page.keyboard.press('Escape')
    await page.locator('#pause-inventory').click()
    const inventory = page.locator('#inventory-dialog')
    await inventory.locator(`[data-item=${JSON.stringify(item.id)}]`).click()
    await inventory.getByRole('heading', { name: 'Comparación' }).waitFor()
    await inventory.getByText('Ranura vacía').waitFor()
    const output = process.env.WILDVERSE_VISUAL_OUT
    if (output) {
      await mkdir(output, { recursive: true })
      await inventory.screenshot({ path: join(output, 'inventario-real.png'), animations: 'disabled' })
    }
    await inventory.getByRole('button', { name: 'Marcar favorito' }).click()
    await inventory.getByText('Favoritos guardados.').waitFor()
    await page.evaluate(() => {
      window.inventoryPut = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (value, key) {
        if (key === 'current') throw new DOMException('Cuota simulada', 'QuotaExceededError')
        return window.inventoryPut.call(this, value, key)
      }
    })
    await inventory.getByRole('button', { name: 'Equipar', exact: true }).click()
    await inventory.getByText(/El cambio no se guardó/).waitFor()
    assert.deepEqual((await saved(page)).profiles[0].characters[0].equipment, {})
    assert.equal(await inventory.locator('#inventory-appearance img').count(), 0)
    await page.evaluate(() => { IDBObjectStore.prototype.put = window.inventoryPut })
    await inventory.getByRole('button', { name: 'Equipar', exact: true }).click()
    await inventory.getByText('Pieza equipada.').waitFor()
    assert.equal(await inventory.locator('#inventory-appearance img').count(), 1)
    const equipped = (await saved(page)).profiles[0].characters[0]
    assert.ok(Object.values(equipped.equipment).includes(item.id))
    assert.equal(equipped.items.find(piece => piece.id === item.id)?.favorite, true)
    await page.keyboard.press('Escape')
    await page.locator('#arena-menu[open]').waitFor()
    await page.waitForFunction(() => document.activeElement?.id === 'pause-inventory')
    await page.locator('#arena-menu').getByRole('button', { name: 'Continuar' }).click()
    await page.keyboard.down('j')
    await page.waitForTimeout(600)
    await page.keyboard.up('j')
    await page.reload()
    await page.locator('#resume-dungeon').click()
    await page.locator('#enter-village').click()
    await page.locator('#forest-phase').selectOption(FOREST_DUNGEON.id)
    await page.locator('#enter-dungeon').click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    assert.deepEqual((await saved(page)).profiles[0].characters[0].equipment, equipped.equipment)
  })
})

for (const size of [2, 3]) test(`${size} participantes reciben botín de cofre individual y el mando conserva lo que no cabe`, async () => {
  await scenario(async page => {
    await page.evaluate(() => localStorage.setItem('wildverse.loot.automatic.v1', 'false'))
    await page.reload()
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Familia')
    await createCharacter(page, 'Forja', 'panda', 'warrior')
    await createCharacter(page, 'Viento', 'monkey', 'archer')
    if (size === 3) await createCharacter(page, 'Luz', 'tiger', 'mage')
    const data = await saved(page)
    const members = data.profiles[0].characters
    const [chest] = FOREST_DUNGEON.chests
    members[0].items = Array.from({ length: 30 }, (_, index) => ({ id: 'existing-' + index,
      kind: 'helmet', rarity: 'common', level: 1, affixes: {} }))
    let run = `equipo-${size}`
    if (size === 3) {
      run = Array.from({ length: 3000 }, (_, index) => `cofre-${index}`).find(candidate =>
        rollLoot(`loot-${candidate}-chest-${chest.id}-${members[1].id}`, members[1], 1, 1, 'chest')?.rarity === 'legendary')
      assert.ok(run)
    }
    const dungeon = startDungeon(FOREST_DUNGEON, size, run)
    dungeon.cleared = [...FOREST_DUNGEON.zones[0].required]
    dungeon.checkpoint = 1
    dungeon.players = dungeonParty(chest.position, size)
    data.dungeons = [{ characters: members.map(member => member.id), dungeon }]
    await overwriteSave(page, data)
    await page.reload()
    await page.locator('#resume-dungeon').click()
    await page.locator('#enter-village').click()
    await page.locator('#forest-phase').selectOption(FOREST_DUNGEON.id)
    await page.locator('#enter-dungeon').click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    await page.keyboard.press('e', { delay: 120 })
    const prompt = page.locator('#dungeon-prompt')
    await prompt.getByText(/para recoger/).waitFor({ timeout: 7000 }).catch(async error => {
      const current = (await saved(page)).dungeons[0]
      throw new Error(`${error.message}\n${JSON.stringify({ prompt: await prompt.textContent(), players: current.dungeon.players, chests: current.dungeon.chests, loot: current.loot })}`)
    })
    const initial = await saved(page)
    assert.equal(initial.dungeons[0].loot.length, size)
    await page.keyboard.press('e', { delay: 120 })
    await prompt.getByText(/Mochila llena/).waitFor()
    assert.equal((await saved(page)).dungeons[0].loot.length, size)
    await pressPad(page, 0, 3)
    await prompt.getByText(/J2 · Recogido/).waitFor()
    const pickup = await saved(page)
    assert.equal(pickup.profiles[0].characters[0].items.length, 30)
    assert.equal(pickup.profiles[0].characters[1].items.length, 1)
    assert.ok(!pickup.profiles[0].characters[2]?.items)
    assert.equal(pickup.dungeons[0].loot.length, size - 1)

    const pad = size - 2
    await pressPad(page, pad, 9)
    await page.locator('#arena-menu[open]').waitFor()
    await page.locator('#pause-inventory').focus()
    await pressPad(page, pad, 0)
    const inventory = page.locator('#inventory-dialog')
    await inventory.waitFor()
    assert.equal(await inventory.locator('#inventory-participant').inputValue(), members[0].id)
    await pressPad(page, pad, 15)
    assert.equal(await inventory.locator('#inventory-participant').inputValue(), members[1].id)
    await inventory.locator('[data-item]').first().focus()
    await pressPad(page, pad, 0)
    await inventory.getByRole('heading', { name: 'Comparación' }).waitFor()
    await inventory.getByRole('button', { name: 'Equipar', exact: true }).focus()
    await pressPad(page, pad, 0)
    await inventory.getByText('Pieza equipada.').waitFor()
    assert.equal(await inventory.locator('#inventory-trade').isVisible(), false)
    await inventory.getByRole('button', { name: 'Desequipar', exact: true }).click()
    await inventory.getByText('Pieza devuelta a la mochila.').waitFor()
    const item = pickup.profiles[0].characters[1].items[0]
    if (size === 3) assert.equal(item.rarity, 'legendary')
    await inventory.getByRole('button', { name: 'Marcar favorito' }).click()
    await inventory.getByText('Favoritos guardados.').waitFor()
    assert.equal(await inventory.locator('#inventory-send').isDisabled(), true)
    await inventory.getByRole('button', { name: 'Quitar favorito' }).click()
    await inventory.getByText('Favoritos guardados.').waitFor()
    const to = size === 2 ? members[0] : members[2]
    await inventory.locator('#inventory-recipient').selectOption(to.id)
    await inventory.locator('#inventory-send').click()
    await inventory.getByText(/¿Transferir/).waitFor()
    assert.deepEqual((await saved(page)).profiles[0].characters[1].items, [item])
    await inventory.locator('#inventory-send').focus()
    await pressPad(page, pad, 0)
    if (size === 2) {
      await inventory.getByText('La mochila del destinatario está llena.').waitFor()
      assert.deepEqual((await saved(page)).profiles[0].characters[1].items, [item])
    } else {
      await inventory.getByText('Pieza transferida.').waitFor()
      await page.reload()
      const shared = (await saved(page)).profiles[0].characters
      assert.equal(shared[1].items?.length ?? 0, 0)
      assert.deepEqual(shared[2].items, [item])
      return
    }
    await pressPad(page, pad, 1)
    await page.locator('#inventory-dialog').waitFor({ state: 'hidden' })
    await page.locator('#arena-menu[open]').waitFor()
  })
})

test('los doce legendarios de los tres mundos modifican el combate con límites, duración y línea de visión', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  const page = await browser.newPage()
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'legendary-probe.html'
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () => (await import('/tests/fixtures/legendary-probe.mjs')).exerciseLegendary())
    assert.equal(result.sword.length, 3)
    assert.ok(Math.abs(result.sword[1] - result.sword[0] * 0.45) <= 1)
    assert.equal(result.slow, 0.75)
    assert.equal(result.expiredSlow, 1)
    assert.equal(result.book.length, 2)
    assert.ok(Math.abs(result.book[1] - result.book[0] * 0.45) <= 1)
    assert.equal(result.blocked, 1)
    assert.equal(result.summoned, 3)
    assert.ok(result.replaced)
    assert.equal(result.expired, 0)
    assert.equal(result.higher, 4)
    assert.ok(Math.abs(result.higherHit - result.expectedSummonDamage) <= 1e-8)
    assert.equal(result.chain.length, 3)
    assert.ok(Math.abs(result.chain[1] - result.chain[0] * .65) <= 1)
    assert.ok(Math.abs(result.chain[2] - result.chain[0] * .45) <= 1)
    assert.equal(result.blockedChain, 2)
    for (const [hits, count, factor] of [[result.tideSword, 3, .40], [result.coralBow, 2, .45], [result.grimoire, 2, .35]]) {
      assert.equal(hits.length, count)
      assert.ok(Math.abs(hits[1] - hits[0] * factor) <= 1)
    }
    assert.equal(result.reefBlock, 1)
    assert.equal(result.abyssChain.length, 4)
    for (const hit of result.abyssChain.slice(1, 3)) assert.ok(Math.abs(hit - result.abyssChain[0] * .35) <= 1)
    assert.equal(result.solar.length, 2)
    assert.ok(Math.abs(result.solar[1] - result.solar[0] * .20) <= 1)
    assert.equal(result.horizon.length, 2)
    assert.ok(Math.abs(result.horizon[1] - result.horizon[0] * .45) <= 1)
    assert.equal(result.duneSlow, .85)
    assert.equal(result.duneExpired, 1)
    assert.equal(result.raHit, result.raExpected)
    assert.equal(result.waterSummon.count, 2)
    assert.equal(result.waterSummon.duration, 7200)
    assert.ok(Math.abs(result.waterSummon.speed - 137 * 1.15) < .01)
    assert.ok(Math.abs(result.waterSummon.interval - 850 * .88) < .01)
  } finally {
    await page.close()
    await fixture.close()
  }
})

test('la formación del grupo rechaza la transferencia desde una pestaña obsoleta', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Familia')
    await createCharacter(page, 'Forja', 'panda', 'warrior')
    await createCharacter(page, 'Viento', 'monkey', 'archer')
    const data = await saved(page)
    const members = data.profiles[0].characters
    const piece = { id: 'colmillo', kind: 'sword', rarity: 'legendary', level: 1, affixes: { vitality: 1, defense: 1, energy: 1 } }
    members[0].items = [piece]
    await overwriteSave(page, data)
    await page.reload()
    const other = await page.context().newPage()
    other.setDefaultTimeout(12000)
    try {
      await other.addInitScript(pads => {
        Object.defineProperty(navigator, 'getGamepads', { value: () => pads })
      }, await page.evaluate(() => window.devices))
      await other.goto(url)
      async function prepare(tab) {
        await tab.waitForFunction(() => document.activeElement?.id === 'open-party')
        await tab.locator('#open-party').click()
        await tab.locator('#party-size').selectOption('2')
        await tab.locator('#party-selectors').getByRole('button', { name: 'Inventario' }).first().click()
        await tab.locator('#inventory-grid [data-item="colmillo"]').click()
        await tab.locator('#inventory-recipient').selectOption(members[1].id)
        await tab.locator('#inventory-send').click()
      }
      await prepare(page)
      await prepare(other)
      await page.locator('#inventory-send').click()
      await page.locator('#inventory-status').getByText('Pieza transferida.').waitFor()
      await other.locator('#inventory-send').click()
      await other.locator('#inventory-status').getByText(/El cambio no se guardó/).waitFor()
      await other.reload()
      const shared = (await saved(other)).profiles[0].characters
      assert.equal(shared[0].items?.length ?? 0, 0)
      assert.deepEqual(shared[1].items, [piece])
    } finally { await other.close() }
  })
})

test('Aldea del Umbral: portal, botín, regreso, comercio, herrero y reanudación', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Familia')
    await createCharacter(page, 'Forja', 'panda', 'warrior')
    const initial = await saved(page)
    initial.profiles[0].characters[0].gold = 100
    await overwriteSave(page, initial)
    await page.reload()
    await page.locator('#open-party').click()
    await page.locator('#enter-village').focus()
    await pressPad(page, 0, 0)
    const hub = page.locator('#village-screen')
    await hub.waitFor()
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'enter-dungeon')
    await page.locator('#forest-phase').selectOption(FOREST_DUNGEON.id)
    await page.locator('#enter-dungeon').focus()
    await hub.getByText('100 oro').waitFor()
    const output = process.env.WILDVERSE_VISUAL_OUT
    if (output) {
      await mkdir(output, { recursive: true })
      await hub.screenshot({ path: join(output, 'aldea-real.png'), animations: 'disabled' })
    }
    await page.keyboard.press('Enter')
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    const obtained = await takeFirstRealLoot(page)
    await page.keyboard.press('Escape')
    await page.locator('#pause-village').click()
    await page.locator('#confirm-village-return').click()
    await hub.waitFor()
    const afterForest = await saved(page)
    const [hero] = afterForest.profiles[0].characters
    assert.ok(hero.gold >= 102)
    const item = hero.items.find(piece => piece.id === obtained.id)
    assert.ok(item)

    await hub.getByRole('button', { name: 'Mercader' }).click()
    const shop = page.locator('#village-shop')
    const balance = shop.locator('#shop-balance')
    const listing = shop.locator('#shop-item')
    await listing.locator('option').nth(5).waitFor({ state: 'attached' })
    if (output) await shop.screenshot({ path: join(output, 'mercader-real.png'), animations: 'disabled' })
    await shop.locator('#shop-mode').selectOption('sell')
    await listing.selectOption(item.id)
    await shop.locator('#shop-commit').click()
    if (['rare', 'epic', 'legendary'].includes(item.rarity)) await shop.getByRole('button', { name: 'Confirmar venta' }).click()
    await shop.getByText('Pieza vendida.').waitFor()
    await shop.locator('#shop-mode').selectOption('buy')
    const chosen = await listing.inputValue()
    assert.ok(chosen)
    await balance.getByText(/→/).waitFor()
    await shop.locator('#shop-commit').click()
    await shop.getByText('Pieza comprada.').waitFor()
    assert.equal(await listing.locator('option').count(), 5)
    assert.ok(!(await listing.locator('option').allTextContents()).some(text => text.includes('Espada ·')))
    await shop.locator('#close-village-shop').click()

    await hub.getByRole('button', { name: 'Inventario' }).click()
    await page.locator(`#inventory-grid [data-item="${chosen}"]`).click()
    await page.locator('#inventory-action').click()
    await page.locator('#inventory-status').getByText('Pieza equipada.').waitFor()
    await page.locator('#inventory-close').click()
    await hub.getByRole('button', { name: 'Herrero' }).click()
    await listing.selectOption(chosen)
    await shop.locator('#shop-commit').click()
    await shop.getByText('Pieza mejorada.').waitFor()
    await shop.locator('#close-village-shop').click()
    const villageSave = await saved(page)
    const upgraded = villageSave.profiles[0].characters[0]
    assert.equal(upgraded.equipment.weapon, chosen)
    assert.equal(upgraded.items.find(piece => piece.id === chosen)?.upgrade, 1)
    assert.equal(upgraded.items.filter(piece => piece.id === chosen).length, 1)
    assert.deepEqual(upgraded.items.filter(piece => piece.id !== chosen), hero.items.filter(piece => piece.id !== item.id))
    await page.reload()
    await page.locator('#resume-dungeon').click()
    await page.locator('#enter-village').click()
    await hub.getByRole('button', { name: 'Mercader' }).click()
    await shop.waitFor()
    assert.equal(await listing.locator('option').count(), 5)
    await shop.locator('#close-village-shop').click()
    await hub.getByRole('button', { name: /Portal al Bosque · Continuar/ }).click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    const resumed = await saved(page)
    assert.deepEqual(resumed.dungeons, villageSave.dungeons)
    assert.deepEqual(resumed.profiles[0].characters[0].items, upgraded.items)
    assert.equal(resumed.profiles[0].characters[0].gold, upgraded.gold)
  })
})

test('dos pestañas del mercader compran como máximo una instancia y conservan el saldo', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Familia')
    await createCharacter(page, 'Forja', 'panda', 'warrior')
    const data = await saved(page)
    data.profiles[0].characters[0].gold = 100
    await overwriteSave(page, data)
    await page.reload()
    async function market(tab) {
      await tab.waitForFunction(() => document.activeElement?.id === 'open-party')
      await tab.locator('#open-party').click()
      await tab.locator('#enter-village').click()
      await tab.getByRole('button', { name: 'Mercader' }).click()
      await tab.locator('#shop-item option').nth(5).waitFor({ state: 'attached' })
    }
    await market(page)
    const other = await page.context().newPage()
    other.setDefaultTimeout(12000)
    try {
      await other.goto(url)
      await market(other)
      assert.equal(await other.locator('#shop-item').inputValue(), await page.locator('#shop-item').inputValue())
      await page.locator('#shop-commit').click()
      await page.locator('#shop-status').getByText('Pieza comprada.').waitFor()
      const winner = await saved(page)
      await other.locator('#shop-commit').click()
      await other.locator('#shop-status').getByText(/No se guardó/).waitFor()
      assert.deepEqual(await saved(other), winner)
      assert.equal(winner.profiles[0].characters[0].items.length, 1)
    } finally { await other.close() }
  })
})

test('la victoria permite regresar a la aldea y otra expedición conserva el botín pendiente', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Familia')
    await createCharacter(page, 'Forja', 'panda', 'warrior')
    const data = await saved(page)
    const hero = data.profiles[0].characters[0]
    const last = FOREST_DUNGEON.zones.at(-1)
    const victory = { ...startDungeon(FOREST_DUNGEON, 1, 'ganada'), checkpoint: FOREST_DUNGEON.zones.length - 1,
      cleared: FOREST_DUNGEON.zones.flatMap(zone => zone.required), players: dungeonParty(last.checkpoint, 1) }
    const loot = { owner: hero.id, item: { id: 'pendiente', kind: 'helmet', rarity: 'common', level: 1, affixes: {} },
      position: last.checkpoint }
    hero.gold = 25
    data.dungeons = [{ characters: [hero.id], dungeon: victory, loot: [loot] }]
    await overwriteSave(page, data)
    await page.reload()
    await page.locator('#resume-dungeon').click()
    await page.locator('#enter-village').click()
    await page.locator('#village-victory').click()
    await page.locator('#victory-village').click()
    await page.locator('#village-screen').getByText('25 oro').waitFor()
    await page.getByRole('button', { name: /Portal al Bosque · Nueva expedición/ }).click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    await page.locator('#save-label').getByText('Guardado local activo').waitFor()
    const next = await saved(page)
    assert.notEqual(next.dungeons[0].dungeon.run, victory.run)
    assert.deepEqual(next.dungeons[0].loot[0].item, loot.item)
    assert.deepEqual(next.dungeons[0].loot[0].position, FOREST_DUNGEON.zones[0].checkpoint)
    assert.equal(next.profiles[0].characters[0].gold, 25)
  })
})

test('la campaña recorre sus cinco mapas y prueba un jefe Veterano con un trío', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'campaign-probe.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const musicRequests = new Set()
    page.on('request', request => {
      const match = /\/audio\/wildverse\/music\/(.+)\.ogg$/.exec(request.url())
      if (match) musicRequests.add(match[1])
    })
    await page.mouse.click(10, 10)
    const voiceLimit = await page.evaluate(async () => {
      const audio = (await import('/src/audio/game-audio.ts')).appAudio()
      if (!await audio.unlock()) throw new Error('No se pudo activar el audio del recorrido')
      await audio.playMusic('forest')
      await Promise.all(Array.from({ length: 20 }, (_, index) =>
        audio.play('ui-confirm', { group: 'voice-' + index, gain: .03 })))
      const voices = audio.activeVoices
      audio.resetScene()
      return [voices, audio.activeVoices]
    })
    assert.deepEqual(voiceLimit, [14, 0])
    let allowSound
    const soundGate = new Promise(resolve => { allowSound = resolve })
    await page.route('**/sfx/sword-special.ogg', async route => {
      await soundGate
      await route.continue()
    })
    const requested = page.waitForRequest('**/sfx/sword-special.ogg')
    await page.evaluate(async () => {
      const audio = (await import('/src/audio/game-audio.ts')).appAudio()
      window.pendingEffect = audio.play('sword-special', { priority: 4 })
    })
    try {
      await requested
      await page.evaluate(async () => {
        const audio = (await import('/src/audio/game-audio.ts')).appAudio()
        const { sfx } = audio.values
        audio.setSettings({ sfx: 0 })
        audio.setSettings({ sfx })
      })
    } finally { allowSound() }
    assert.equal(await page.evaluate(async () => {
      await window.pendingEffect
      return (await import('/src/audio/game-audio.ts')).appAudio().activeVoices
    }), 0)
    await page.unroute('**/sfx/sword-special.ogg')

    const roster = ['warrior', 'archer', 'summoner']
    const times = []
    let adventurerBoss
    let characters
    for (const [mapId, normal] of [['bosque-fase-1', true], ['bosque-fase-2', true], ['bosque-fase-3', true],
      ['bosque-fase-4', true], ['bosque-fase-5', true], ['bosque-fase-4-veteran', true]]) {
      const result = await page.evaluate(async ({ roster, mapId, normal, characters }) =>
        (await import('/tests/fixtures/dungeon-probe.mjs')).exerciseDungeon(roster, { mapId, normal, characters, audio: true }), { roster, mapId, normal, characters })
      if (normal) characters = result.characters
      times.push([mapId, Math.round(result.snapshot.elapsed / 1000)])
      assert.equal(result.phase, 'victory', JSON.stringify({ mapId, normal, phase: result.phase, cleared: result.cleared,
        checkpoints: result.checkpoints, finalPosition: result.finalPosition, stats: result.snapshot.stats }))
      assert.deepEqual(result.checkpoints, [0, 1, 2])
      assert.equal(result.invalid, 0)
      assert.ok(result.snapshot.stats.some(stats => stats.damage > 0))
      if (mapId === 'bosque-fase-4') adventurerBoss = result.highestBossLife
      if (mapId === 'bosque-fase-4-veteran') assert.ok(Math.abs(result.highestBossLife - adventurerBoss * 1.25) < 1e-8)
    }
    const challenge = await page.evaluate(async roster => (await import('/tests/fixtures/dungeon-probe.mjs'))
      .exerciseDungeon(roster, { mapId: 'bosque-fase-2-heroic', normal: true, challenge: true }), roster)
    assert.equal(challenge.phase, 'victory')
    assert.equal(challenge.xp, 0)
    assert.ok(challengePassed('contrarreloj', dungeonMap('bosque-fase-2-heroic'), challenge.snapshot))
    times.push(['contrarreloj', Math.round(challenge.snapshot.elapsed / 1000)])
    assert.ok(musicRequests.has('forest') && musicRequests.has('boss'))
    console.log('Tiempo activo automatizado por fase en segundos', JSON.stringify(times))
  } finally {
    await page?.close()
    await fixture.close()
  }
})

test('sonido requiere gesto y conserva volumen y silencio entre sesiones con teclado y mando', async () => {
  await scenario(async page => {
    const assets = []
    page.on('request', request => {
      if (request.url().includes('/audio/wildverse/')) assets.push(request.url())
    })
    await page.evaluate(() => {
      const Native = window.AudioContext
      window.AudioContext = class extends Native {
        constructor() { super(); window.probeAudio = this }
      }
    })
    assert.equal(await page.evaluate(() => window.probeAudio), undefined)
    assert.deepEqual(assets, [])
    const villageTrack = page.waitForRequest(request => request.url().endsWith('/music/village.ogg'))
    await page.locator('#open-audio').click()
    await villageTrack
    await page.locator('#audio-status').getByText('Audio disponible.').waitFor()
    await page.waitForFunction(() => window.probeAudio.state === 'running')
    assert.ok(assets.some(url => url.endsWith('/music/village.ogg')))
    const master = page.getByLabel('Volumen general')
    await page.keyboard.press('ArrowLeft')
    assert.equal(await master.inputValue(), '79')
    await pressPad(page, 0, 14)
    assert.equal(await master.inputValue(), '74')
    await page.evaluate(() => {
      Object.defineProperty(document, 'hasFocus', { configurable: true, value: () => false })
      window.dispatchEvent(new Event('blur'))
    })
    await page.waitForFunction(() => window.probeAudio.state === 'suspended')
    await page.evaluate(() => {
      Object.defineProperty(document, 'hasFocus', { configurable: true, value: () => true })
      window.dispatchEvent(new Event('focus'))
    })
    await page.waitForFunction(() => window.probeAudio.state === 'running')
    await page.getByLabel('Silenciar').focus()
    await pressPad(page, 0, 0)
    assert.ok(await page.getByLabel('Silenciar').isChecked())
    const output = process.env.WILDVERSE_VISUAL_OUT
    if (output) {
      await mkdir(output, { recursive: true })
      await page.screenshot({ path: join(output, 'ajustes-sonido.png'), animations: 'disabled' })
    }
    await page.reload()
    await page.locator('#open-audio').click()
    assert.equal(await master.inputValue(), '74')
    assert.ok(await page.getByLabel('Silenciar').isChecked())
  }, undefined, false)
})

test('portal de campaña con tres dispositivos, victoria real, fase siguiente y vuelta a la aldea', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Exploradores')
    await createCharacter(page, 'Forja', 'panda', 'warrior')
    await createCharacter(page, 'Viento', 'monkey', 'archer')
    await createCharacter(page, 'Luz', 'tiger', 'mage')
    const data = await saved(page)
    const members = data.profiles[0].characters
    const map = dungeonMap(FOREST_PHASES[0].id)
    const room = map.zones.at(-1)
    const last = map.encounters.find(pack => pack.id === room.required.at(-1))
    const snapshot = startDungeon(map, 3, 'portal-campana')
    snapshot.checkpoint = 2
    snapshot.players = dungeonParty(last.position, 3).map(player => ({ ...player, x: player.x - 42 }))
    snapshot.cleared = map.zones.flatMap(zone => zone.required).filter(id => id !== last.id)
    snapshot.active = [{ id: last.id, enemies: packArchetypes(last, 3).map(archetype =>
      ({ ...last.position, archetype, life: 1 })) }]
    data.dungeons = [{ characters: members.map(member => member.id), dungeon: snapshot }]
    await overwriteSave(page, data)
    await page.reload()
    await page.locator('#resume-dungeon').click()
    assert.ok(await page.locator('#enter-arena').isHidden())
    assert.ok(await page.locator('#enter-laboratory').isHidden())
    await page.locator('#enter-village').focus()
    await pressPad(page, 0, 0)
    const village = page.locator('#village-screen')
    await village.waitFor()
    const phase = village.locator('#forest-phase')
    const difficulty = village.locator('#forest-difficulty')
    const portal = village.locator('#enter-dungeon')
    await phase.focus()
    await pressPad(page, 1, 15)
    assert.equal(await phase.inputValue(), FOREST_PHASES[1].id)
    assert.ok(await portal.isDisabled())
    await phase.selectOption(FOREST_PHASES[0].id)
    await difficulty.selectOption('veteran')
    assert.ok(await portal.isDisabled())
    await difficulty.selectOption('adventurer')
    const output = process.env.WILDVERSE_VISUAL_OUT
    if (output) {
      await mkdir(output, { recursive: true })
      await village.screenshot({ path: join(output, 'portal-campana.png'), animations: 'disabled' })
    }
    await portal.focus()
    await setButton(page, 1, 0, true)
    try { await page.locator('#arena-screen').waitFor() } finally { await setButton(page, 1, 0, false) }
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    if (output) await page.locator('.stage').screenshot({ path: join(output, 'fase-bosque.png'), animations: 'disabled' })
    await setButton(page, 0, 0, true)
    await page.evaluate(() => { window.devices[0].axes[0] = 0.9 })
    await page.keyboard.down('j')
    await page.locator('#victory-next').waitFor()
    await page.keyboard.down('ArrowDown')
    await page.keyboard.press('Enter')
    await pressPad(page, 1, 9)
    assert.equal(await page.locator('#arena-message').getAttribute('data-input'), 'release')
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'arena-message')
    await page.keyboard.up('j')
    await page.keyboard.up('ArrowDown')
    await setButton(page, 0, 0, false)
    await page.evaluate(() => { window.devices[0].axes[0] = 0 })
    await page.locator('#arena-message[data-input=ready]').waitFor()
    assert.deepEqual(await page.locator('#arena-message').boundingBox(), { x: 0, y: 0, width: 1366, height: 768 })
    await page.keyboard.press('Enter')
    await pressPad(page, 1, 9)
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'arena-message')
    assert.deepEqual((await saved(page)).profiles[0].forestVictories, [map.id])
    await pressPad(page, 0, 13)
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'victory-next')
    await pressPad(page, 0, 0)
    assert.ok(await page.locator('#victory-next').isVisible())
    await setButton(page, 0, 9, true)
    try {
      await page.getByText('Listos para explorar', { exact: true }).waitFor()
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      assert.ok(await page.locator('#arena-menu').isHidden())
    } finally { await setButton(page, 0, 9, false) }
    assert.equal(await page.locator('#arena-title').textContent(), dungeonMap(FOREST_PHASES[1].id).name)
    await page.keyboard.press('Escape')
    await page.locator('#arena-menu[open]').waitFor()
    await page.keyboard.down('j')
    await setButton(page, 1, 0, true)
    await page.locator('#pause-restart').click()
    await page.locator('#restart-campaign-dialog[data-input=release]').waitFor()
    await pressPad(page, 0, 13)
    await pressPad(page, 0, 9)
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'restart-campaign-dialog')
    await page.keyboard.up('j')
    await setButton(page, 1, 0, false)
    await page.locator('#restart-campaign-dialog[data-input=ready]').waitFor()
    await page.keyboard.press('Enter')
    assert.ok(await page.locator('#restart-campaign-dialog').evaluate(dialog => dialog.open))
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Escape')
    await page.locator('#pause-village').click()
    await page.locator('#confirm-village-return').click()
    await village.waitFor()
    assert.equal(await phase.inputValue(), FOREST_PHASES[1].id)
    const completed = await saved(page)
    assert.ok(completed.dungeons.find(entry => entry.dungeon.mapId === map.id).loot.length > 0)
    await phase.selectOption(map.id)
    await portal.click()
    await page.locator('#repeat-campaign-dialog[data-input=ready]').waitFor()
    await page.keyboard.press('Enter')
    assert.ok(await page.locator('#repeat-campaign-dialog').evaluate(dialog => dialog.open))
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await village.waitFor()
    assert.deepEqual(await saved(page), completed)

    const mastered = await saved(page)
    mastered.profiles[0].forestVictories = FOREST_PHASES.map(phase => phase.id)
    await overwriteSave(page, mastered)
    await page.reload()
    await page.locator('#resume-dungeon').click()
    await page.locator('#enter-village').click()
    await phase.selectOption('contrarreloj')
    assert.ok(await portal.isEnabled())
    await portal.click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    await page.locator('#challenge-status').getByText(/5:00/).waitFor()
    await page.keyboard.press('d', { delay: 400 })
    await page.keyboard.press('Escape')
    assert.ok(await page.locator('#pause-inventory').isHidden())
    await page.locator('#pause-village').click()
    await page.locator('#confirm-village-return').click()
    await village.waitFor()
    assert.deepEqual(await saved(page), mastered)
  }, undefined, false)
})

test('HUD a pantalla completa con un trío, botín automático y destrucción segura desde el mando', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Familia')
    await createCharacter(page, 'Brasa', 'tiger', 'warrior')
    await createCharacter(page, 'Viento', 'monkey', 'archer')
    await createCharacter(page, 'Forja', 'panda', 'mage')
    const data = await saved(page)
    const members = data.profiles[0].characters
    const map = dungeonMap(FOREST_PHASES[0].id)
    const dungeon = startDungeon(map, 3, 'bolsas')
    const piece = (id, fields = {}) => ({ id, kind: 'helmet', rarity: 'common', level: 1, affixes: {}, ...fields })
    members[0].items = [piece('protegida', { favorite: true }), piece('puesta'),
      piece('epica', { rarity: 'epic', affixes: { power: 2, defense: 1, strength: 1 } }),
      piece('nivel', { level: 6 }), piece('conjunto', { set: 'guardian' }),
      piece('leyenda', { kind: 'sword', rarity: 'legendary', affixes: { vitality: 2, defense: 1, luck: 1 } }),
      ...Array.from({ length: 25 }, (_, index) => piece(`espacio-${index}`))]
    members[0].equipment.helmet = 'puesta'
    const loot = [
      { owner: members[0].id, item: piece('queda'), position: dungeon.players[0] },
      { owner: members[0].id, item: piece('preferente', { rarity: 'rare', affixes: { defense: 1, luck: 2 } }), position: dungeon.players[0] },
      ...members.slice(1).map((member, index) => ({ owner: member.id, item: piece(`personal-${index}`), position: dungeon.players[index + 1] })),
    ]
    data.dungeons = [{ characters: members.map(member => member.id), dungeon, loot }]
    await overwriteSave(page, data)
    await page.reload()
    await page.locator('#resume-dungeon').click()
    await page.locator('#enter-village').click()
    await page.locator('#enter-dungeon').click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    for (const [width, height] of [[1366, 768], [1920, 1080]]) {
      await page.setViewportSize({ width, height })
      await page.waitForFunction(([width, height]) => {
        const { width: w, height: h } = document.querySelector('#game canvas').getBoundingClientRect()
        return w * h >= width * height * 0.8 && Math.abs(w / h - 2) < 0.01
      }, [width, height])
    }
    await page.keyboard.press('j', { delay: 120 })
    await page.locator('#dungeon-prompt').getByText(/Mochila llena/).waitFor()
    let state = await saved(page)
    assert.deepEqual(state.profiles[0].characters.slice(1).map(member => member.items[0].id), ['personal-0', 'personal-1'])
    assert.equal(state.dungeons[0].loot.length, 2)
    await pressPad(page, 0, 9)
    await page.locator('#pause-inventory').focus()
    await pressPad(page, 0, 0)
    const inventory = page.locator('#inventory-dialog')
    assert.deepEqual(await inventory.boundingBox(), { x: 0, y: 0, width: 1920, height: 1080 })
    await inventory.locator('#inventory-capacity').getByText('Mochila · 30/30').waitFor()
    const order = inventory.locator('#inventory-order')
    await order.focus()
    await pressPad(page, 0, 0)
    await pressPad(page, 0, 0)
    await order.getByText('Ordenar · Rareza').waitFor()
    assert.equal(await inventory.locator('#inventory-grid button').first().getAttribute('data-item'), 'leyenda')
    await inventory.locator('#inventory-grid button').first().focus()
    await inventory.getByText(/probabilidad por ataque básico/).waitFor()
    await pressPad(page, 0, 15)
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.item), 'epica')
    await inventory.locator('.inventory-more > summary').click()
    await inventory.getByRole('table').waitFor()
    await inventory.locator('[data-item="protegida"]').focus()
    assert.ok(await inventory.locator('#inventory-destroy').isDisabled())
    await inventory.locator('[data-item="puesta"]').focus()
    assert.ok(await inventory.locator('#inventory-destroy').isHidden())
    await inventory.locator('[data-item="espacio-0"]').focus()
    await inventory.locator('#inventory-destroy').focus()
    await pressPad(page, 0, 0)
    const confirm = page.locator('#destroy-item-confirm')
    await confirm.waitFor()
    assert.ok((await saved(page)).profiles[0].characters[0].items.some(item => item.id === 'espacio-0'))
    await page.evaluate(() => {
      window.restorePlaytestPut = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (value, key) {
        if (key === 'current') throw new DOMException('Cuota simulada', 'QuotaExceededError')
        return window.restorePlaytestPut.call(this, value, key)
      }
    })
    await confirm.click()
    await inventory.getByText(/El cambio no se guardó/).waitFor()
    assert.ok((await saved(page)).profiles[0].characters[0].items.some(item => item.id === 'espacio-0'))
    await page.evaluate(() => { IDBObjectStore.prototype.put = window.restorePlaytestPut })
    await inventory.locator('#inventory-destroy').click()
    await confirm.click()
    await inventory.getByText('Pieza destruida.').waitFor()
    await inventory.locator('#inventory-close').click()
    await page.locator('#arena-menu').getByRole('button', { name: 'Continuar', exact: true }).click()
    // The automatic pickup is committed asynchronously. Check the item and the remaining drop.
    for (let attempt = 0; attempt < 80; attempt++) {
      state = await saved(page)
      if (state.profiles[0].characters[0].items.some(item => item.id === 'preferente')) break
      await page.waitForTimeout(125)
    }
    assert.ok(state.profiles[0].characters[0].items.some(item => item.id === 'preferente'))
    assert.deepEqual(state.dungeons[0].loot.map(drop => drop.item.id), ['queda'])
    await page.reload()
    const reloaded = await saved(page)
    assert.equal(reloaded.profiles[0].characters[0].items.filter(item => item.id === 'preferente').length, 1)
    assert.ok(!reloaded.profiles[0].characters[0].items.some(item => item.id === 'espacio-0'))
    assert.ok(!await page.locator('body').evaluate(body => body.classList.contains('compact-play')))
    const won = reloaded.dungeons[0]
    won.dungeon.checkpoint = map.zones.length - 1
    won.dungeon.cleared = map.zones.flatMap(zone => zone.required)
    won.dungeon.active = []
    won.loot.push({ owner: members[1].id, item: piece('al-fondo'), position: map.zones.at(-1).checkpoint })
    await overwriteSave(page, reloaded)
    await page.reload()
    await page.locator('#resume-dungeon').click()
    await page.locator('#enter-village').click()
    await page.locator('#village-victory').click()
    await page.locator('#claim-victory-loot').click()
    await page.locator('#victory-loot-status').getByText(/J2 · Recogido:/).waitFor()
    const claimed = await saved(page)
    assert.deepEqual(claimed.dungeons[0].loot.map(drop => drop.item.id), ['queda'])
    assert.ok(claimed.profiles[0].characters[1].items.some(item => item.id === 'al-fondo'))
  })
})

test('doce enemigos cruzan un cuello de botella y despliegan roles con uno y tres jugadores', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'formation.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    for (const count of [1, 3]) {
      const result = await page.evaluate(async count =>
        (await import('/tests/fixtures/formation-probe.mjs')).exerciseFormation(count), count)
      console.log('Formación táctica', JSON.stringify(result))
      assert.ok(result.frontlineCrossed >= 6 && result.damage > 0, JSON.stringify(result))
      assert.ok(result.closePairs < 10 && result.radii.shooter.every(range => range > 60), JSON.stringify(result))
      if (count === 3) assert.ok(result.engaged.every(value => value > 0), JSON.stringify(result))
    }
  } finally {
    await page?.close()
    await fixture.close()
  }
})

test('Reino de las mareas completa las cinco fases con combate normal, tres jugadores y los siete avisos de jefe', async () => {
  const { createServer } = await import('vite')
  const { legacySave, recordDungeon, recordMastery } = await import('../src/persistence/schema.ts')
  const { campaignUnlocked, nextCampaignMap } = await import('../src/domain/campaign.ts')
  const { WATER_PHASES } = await import('../src/content/water/catalog.ts')
  const { waterChallengeMap } = await import('../src/content/water/rules.ts')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'water-campaign-probe.html'
    page = await browser.newPage()
    const errors = []
    const music = new Set()
    page.on('pageerror', error => errors.push(error.message))
    page.on('request', request => {
      const match = /\/audio\/wildverse\/music\/(water-[a-z]+)\.ogg$/.exec(request.url())
      if (match) music.add(match[1])
    })
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    await page.mouse.click(10, 10)
    await page.evaluate(async () => {
      const audio = (await import('/src/audio/game-audio.ts')).appAudio()
      if (!await audio.unlock()) throw new Error('No se pudo activar el audio')
    })
    const roles = ['warrior', 'archer', 'summoner']
    const roster = (roles, level) => roles.map((role, i) => ({
      id: role, name: role, role, species: ['tiger', 'monkey', 'panda'][i], color: '#67edbc', skills: {}, equipment: {},
      attributes: { vitality: 7, strength: 4, power: 3 }, progression: { level, xp: 0, points: 2 * (level - 8) },
    }))
    const ids = roles
    let campaign = { ...legacySave(), profiles: [{ id: 'marea', name: 'Familia Marea', characters: roster(roles, 8),
      forestVictories: FOREST_PHASES.map(phase => phase.id) }] }
    const warnings = new Set()
    const times = []
    for (const [index, phase] of WATER_PHASES.entries()) {
      assert.ok(campaignUnlocked(campaign.profiles, ids, phase.id))
      const map = dungeonMap(phase.id)
      const result = await page.evaluate(async ({ id, roles, characters }) => {
        const { exerciseDungeon } = await import('/tests/fixtures/dungeon-probe.mjs')
        return exerciseDungeon(roles, { mapId: id, normal: true, characters, chests: true, audio: true })
      }, { id: phase.id, roles, characters: campaign.profiles[0].characters })
      assert.equal(result.phase, 'victory', JSON.stringify({ phase: phase.id, goal: result.goal, position: result.finalPosition,
        stats: result.snapshot.stats, cleared: result.cleared }))
      assert.deepEqual(result.checkpoints, [0, 1, 2])
      assert.equal(result.invalid, 0)
      assert.equal(result.snapshot.chests.length, 2, map.id)
      assert.deepEqual([...result.snapshot.chests].sort(), map.chests.map(chest => chest.id).sort(), map.id)
      assert.ok(result.snapshot.stats.every(stats => stats.damage > 0))
      assert.equal(result.initialBestiary.length, 5)
      assert.equal(result.finalBestiary.length, map.encounters.some(pack => pack.boss) ? 6 : 5)
      assert.deepEqual(result.terrainAfterShutdown, [])
      assert.deepEqual(result.bestiaryAfterDestroy, [])
      result.tells.forEach(tell => warnings.add(tell))
      campaign = recordDungeon(campaign, map, ids, result.snapshot)
      assert.ok(campaign.profiles[0].waterVictories.includes(phase.id))
      assert.equal(nextCampaignMap(phase.id), WATER_PHASES[index + 1]?.id)
      times.push([phase.id, Math.round(result.snapshot.elapsed / 1000), campaign.profiles[0].characters[0].progression.level])
    }
    assert.deepEqual([...warnings].sort(), ['Barrido de pinzas', 'Carga de caparazón', 'Embestida de marea',
      'Golpe de tentáculo', 'Golpe de tridente', 'Rayo abisal', 'Remolino abisal'].sort())
    assert.deepEqual(campaign.profiles[0].forestVictories, FOREST_PHASES.map(phase => phase.id))
    assert.ok(campaign.profiles[0].characters.every(character => character.progression.level === 16))
    assert.ok(music.has('water-boss') && music.has('water-reef') && music.has('water-temple'))
    for (const [mapId, members, level] of [['agua-fase-1', ['warrior'], 9], ['agua-fase-3', ['warrior', 'summoner'], 12]]) {
      const result = await page.evaluate(async ({ mapId, members, characters }) => {
        const { exerciseDungeon } = await import('/tests/fixtures/dungeon-probe.mjs')
        return exerciseDungeon(members, { mapId, normal: true, characters, chests: true })
      }, { mapId, members, characters: roster(members, level) })
      assert.equal(result.phase, 'victory', JSON.stringify({ mapId, goal: result.goal, cleared: result.cleared }))
      assert.equal(result.snapshot.chests.length, 2, mapId)
      assert.deepEqual([...result.snapshot.chests].sort(), dungeonMap(mapId).chests.map(chest => chest.id).sort(), mapId)
    }
    const trials = [
      { mapId: 'agua-fase-1-veteran', level: 15 },
      { mapId: 'agua-fase-1-heroic', level: 18 },
      { mapId: 'agua-fase-1-legendary', level: 22 },
      ...['agua-equipo', 'agua-sin-dano', 'agua-dominio'].map(star => ({ mapId: waterChallengeMap(star), star })),
    ]
    const timings = []
    for (const { mapId, level = 16, star } of trials) {
      const characters = roster(roles, level).map(character => ({ ...character,
        attributes: { vitality: 8, defense: 4, strength: 8, power: 8 },
        progression: { ...character.progression, points: 2 * (level - 1) - 28 },
      }))
      const result = await page.evaluate(async ({ mapId, roles, characters, star }) => {
        const { exerciseDungeon } = await import('/tests/fixtures/dungeon-probe.mjs')
        return exerciseDungeon(roles, { mapId, normal: true, characters,
          chests: !star || star === 'agua-equipo', challenge: !!star, star })
      }, { mapId, roles, characters, star })
      assert.equal(result.phase, 'victory', JSON.stringify({ mapId, goal: result.goal, cleared: result.cleared }))
      assert.equal(result.invalid, 0)
      if (star) {
        const map = dungeonMap(mapId)
        const passed = star !== 'agua-sin-dano' || result.snapshot.stats.every(player => player.received === 0)
        assert.equal(challengePassed(star, map, result.snapshot), passed)
        const previous = campaign
        const earned = recordMastery(previous, ids, star, map, result.snapshot)
        assert.equal(!!earned, passed)
        if (earned) {
          assert.ok(earned.profiles[0].waterStars.includes(star))
          assert.deepEqual(earned.dungeons, previous.dungeons)
          assert.equal(recordMastery(earned, ids, star, map, result.snapshot), earned)
          campaign = earned
        }
      }
      timings.push([star ?? mapId, Math.round(result.snapshot.elapsed / 1000)])
    }
    assert.deepEqual(errors, [])
    console.log('Reino de las mareas · segundos activos y nivel al salir', JSON.stringify(times))
    console.log('Dificultades y maestrías acuáticas · segundos activos', JSON.stringify(timings))
  } finally { await page?.close(); await fixture.close() }
})

test('portal de Agua migra v10, reanuda el punto de control y permite volver al Bosque', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Familia Marea')
    await createCharacter(page, 'Bruma', 'tiger', 'warrior')
    const data = await saved(page)
    data.version = 10
    const hero = data.profiles[0].characters[0]
    hero.gold = 89
    data.profiles[0].forestVictories = FOREST_PHASES.map(phase => phase.id)
    data.dungeons = [{ characters: [hero.id], dungeon: startDungeon(FOREST_DUNGEON, 1, 'antes-v11') }]
    await overwriteSave(page, data)
    await page.reload()
    await page.locator('#open-party').click()
    await page.locator('#enter-village').click()
    await page.locator('#campaign-world').focus()
    await setButton(page, 0, 15, true)
    await page.waitForFunction(() => document.querySelector('#campaign-world').value === 'water')
    await setButton(page, 0, 15, false)
    assert.equal(await page.locator('#campaign-cards button').count(), 5)
    assert.equal(await page.locator('#campaign-cards button[data-state=locked]').count(), 4)
    await page.getByRole('button', { name: /Portal a las Mareas/ }).focus()
    await page.keyboard.press('Enter')
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    await page.locator('#save-label').getByText('Guardado local activo').waitFor()
    const current = await saved(page)
    assert.equal(current.version, 16)
    assert.deepEqual(new Set(current.dungeons.map(entry => entry.dungeon.mapId)),
      new Set(['agua-fase-1', FOREST_DUNGEON.id]))
    assert.equal(current.profiles[0].characters[0].gold, 89)
    const run = current.dungeons[0].dungeon.run
    await page.reload()
    await page.locator('#resume-dungeon').click()
    await page.locator('#enter-village').click()
    assert.equal(await page.locator('#campaign-world').inputValue(), 'water')
    await page.getByRole('button', { name: /Portal a las Mareas · Continuar/ }).click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    assert.equal((await saved(page)).dungeons[0].dungeon.run, run)
    const diagnostics = await page.context().newCDPSession(page)
    const heap = async () => {
      await diagnostics.send('HeapProfiler.collectGarbage')
      const { usedSize } = await diagnostics.send('Runtime.getHeapUsage')
      return Number((usedSize / 2 ** 20).toFixed(2))
    }
    const cycleHeap = []
    for (let cycle = 0; cycle < 5; cycle++) {
      const activeHeap = await heap()
      await page.keyboard.press('Escape')
      await page.locator('#pause-village').click()
      await page.locator('#confirm-village-return').click()
      await page.locator('#village-screen').waitFor()
      assert.equal(await page.locator('#game canvas').count(), 0)
      cycleHeap.push([activeHeap, await heap()])
      if (cycle < 4) {
        await page.getByRole('button', { name: /Portal a las Mareas · Continuar/ }).click()
        await page.getByText('Listos para explorar', { exact: true }).waitFor()
      }
    }
    await diagnostics.detach()
    console.log('Cinco entradas y salidas del Agua · heap JS en escena y tras volver a la aldea (MiB)', JSON.stringify(cycleHeap))
    await page.locator('#campaign-world').selectOption('forest')
    await page.locator('#forest-phase').selectOption(FOREST_DUNGEON.id)
    await page.getByRole('button', { name: /Portal al Bosque · Continuar/ }).click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
  }, undefined, false)
})

test('la plaza presenta seis portales espaciales y confirma rutas solo con una segunda acción', async () => {
  const { WATER_PHASES } = await import('../src/content/water/catalog.ts')
  const { WATER_STARS } = await import('../src/content/water/rules.ts')
  const output = process.env.WILDVERSE_VISUAL_OUT
  await scenario(async page => {
    const requested = new Set()
    page.on('request', request => requested.add(new URL(request.url()).pathname.split('/').at(-1)))
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Aurora')
    await createCharacter(page, 'Bruma', 'tiger', 'warrior')
    await createProfile(page, 'Visita')
    await createCharacter(page, 'Vela', 'dragon', 'mage')
    const data = await saved(page)
    const hub = page.locator('#village-screen')
    const portals = hub.locator('[data-portal]')
    const forest = hub.locator('[data-portal=forest]')
    const water = hub.locator('[data-portal=water]')
    const enter = hub.locator('#enter-dungeon')
    const selector = hub.locator('#campaign-world')
    const show = async (count = 1) => {
      await page.reload()
      await page.locator('#open-party').click()
      await page.locator('#party-size').selectOption(String(count))
      const slots = page.locator('#party-selectors fieldset')
      await slots.nth(0).getByLabel('Perfil').selectOption({ label: 'Aurora' })
      if (count === 2) {
        await slots.nth(1).getByLabel('Perfil').selectOption({ label: 'Visita' })
        await slots.nth(1).getByLabel('Dispositivo').selectOption('pad-0')
      }
      await page.locator('#enter-village').click()
      await hub.waitFor()
      assert.equal(await portals.count(), 6)
    }
    const capture = async stage => {
      for (const [width, height] of [[1366, 768], [1920, 1080]]) {
        await page.setViewportSize({ width, height })
        const boxes = await portals.evaluateAll(buttons => {
          window.scrollTo(0, 0)
          return buttons.map(button => button.getBoundingClientRect().toJSON())
        })
        assert.ok(boxes.every(box => box.top >= 0 && box.bottom <= height && box.left >= 0 && box.right <= width),
          JSON.stringify({ stage, width, height, boxes }))
        if (await enter.isVisible()) {
          const confirm = await enter.boundingBox()
          assert.ok(confirm.y >= 0 && confirm.y + confirm.height <= height, 'El botón de entrada debe quedar visible')
        }
        if (output) {
          await mkdir(output, { recursive: true })
          await page.waitForFunction(() => Array.from(document.querySelectorAll('.portal-art[data-active="true"]')).every(art => art.querySelector('canvas')))
          await page.locator('.portal-art img').evaluateAll(async images => Promise.all(images.map(image => image.decode())))
          await page.screenshot({ path: join(output, `portales-${stage}-${width}.png`) })
        }
      }
    }

    await show()
    assert.equal(await forest.getAttribute('data-state'), 'open')
    assert.equal(await water.getAttribute('data-state'), 'locked')
    assert.equal(await hub.locator('[data-state=future]').count(), 0)
    assert.equal(await hub.locator('[data-portal=planet]').getAttribute('data-state'),'locked')
    await forest.focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(await water.evaluate(button => button === document.activeElement), true)
    assert.equal(await selector.inputValue(), 'forest')
    await page.keyboard.press('Enter')
    assert.equal(await selector.inputValue(), 'water')
    await hub.locator('#forest-route-status').getByText(/Bloqueado.*Aurora/).waitFor()
    assert.equal(await enter.isHidden(), true)
    assert.equal(await page.locator('#game canvas').count(), 0)
    await capture('inicio')
    assert.equal(requested.has('water-active.png'), false)

    await setButton(page, 0, 13, true)
    await page.waitForFunction(() => document.activeElement?.dataset.portal === 'prehistoric')
    await setButton(page, 0, 13, false)
    await page.waitForFunction(() => !window.devices[0].buttons[13].pressed)
    await setButton(page, 0, 0, true)
    await page.waitForFunction(() => document.querySelector('#campaign-world').value === 'prehistoric')
    await setButton(page, 0, 0, false)
    await hub.locator('#forest-route-status').getByText(/Tierra prehistórica.*Bloqueado/).waitFor()
    assert.equal(await enter.isHidden(), true)

    data.profiles[0].forestVictories = FOREST_PHASES.map(phase => phase.id)
    data.profiles[0].forestStars = ['sin-dano', 'equipo-unido', 'contrarreloj']
    await overwriteSave(page, data)
    await show(2)
    assert.equal(await forest.getAttribute('data-state'), 'open')
    await water.click()
    await hub.locator('#forest-route-status').getByText(/Bloqueado.*Visita/).waitFor()
    assert.doesNotMatch(await hub.locator('#forest-route-status').textContent(), /Aurora/)
    await capture('mixto')

    await show()
    assert.equal(await forest.getAttribute('data-state'), 'mastered')
    await water.click()
    assert.equal(await water.getAttribute('data-state'), 'open')
    assert.equal(await enter.isEnabled(), true)
    assert.equal(await page.locator('#game canvas').count(), 0)
    assert.equal(await hub.locator('#campaign-cards button').count(), 5)
    assert.equal(await hub.locator('#forest-phase option').count(), 8)
    assert.equal(await hub.locator('#forest-difficulty option').count(), 4)
    await capture('agua-abierta')
    assert.equal(requested.has('water-active.png'), true)
    assert.ok(['desert', 'sweets', 'prehistoric', 'planet'].every(id => !requested.has(id + '-active.png')))

    const sprite = water.locator('.portal-art canvas')
    await sprite.waitFor()
    const read = canvas => Array.from(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data)
    const first = await sprite.evaluate(read)
    const next = await page.waitForFunction(snapshot => {
      const canvas = document.querySelector('[data-portal=water] canvas')
      const context = canvas.getContext('2d')
      return context.getImageData(88, 98, 1, 1).data[2] !== snapshot
        && Array.from(context.getImageData(0, 0, canvas.width, canvas.height).data)
    }, first[(98 * 192 + 88) * 4 + 2])
    const second = await next.jsonValue()
    await next.dispose()
    const changed = []
    for (let i = 0; i < first.length; i += 4) {
      if (first[i] !== second[i] || first[i + 1] !== second[i + 1] || first[i + 2] !== second[i + 2] || first[i + 3] !== second[i + 3]) {
        const cell = i / 4
        changed.push([cell % 192, Math.floor(cell / 192)])
      }
    }
    assert.ok(changed.length > 500, 'El remolino sigue animado')
    assert.ok(changed.every(([x, y]) => x >= 56 && x < 136 && y >= 53 && y < 146), 'Solo cambia el interior del portal')
    for (const [width, height] of [[1366, 768], [1920, 1080]]) {
      await page.setViewportSize({ width, height })
      await page.mouse.move(1, 1)
      const position = await sprite.boundingBox()
      await water.hover()
      assert.deepEqual(await sprite.boundingBox(), position)
      assert.equal(await water.evaluate(button => getComputedStyle(button).filter), 'none')
    }
    if (output) await water.locator('.portal-art').screenshot({ path: join(output, 'portales-agua-fija.png') })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const checkReduced = await sprite.evaluate(async canvas => {
      const image = new Image()
      image.src = new URL('art/village-portals/water-active.png', document.baseURI).href
      await image.decode()
      const expected = document.createElement('canvas')
      expected.width = expected.height = 192
      const context = expected.getContext('2d')
      context.drawImage(image, 0, 0, 192, 192, 0, 0, 192, 192)
      const frame = () => canvas.getContext('2d').getImageData(0, 0, 192, 192).data
      const reference = context.getImageData(0, 0, 192, 192).data
      const equals = () => frame().every((value, i) => value === reference[i])
      await new Promise(resolve => setTimeout(resolve, 270))
      const held = equals()
      await new Promise(resolve => setTimeout(resolve, 270))
      return held && equals()
    })
    assert.equal(checkReduced, true, 'Movimiento reducido conserva el primer fotograma')

    data.profiles[0].waterVictories = WATER_PHASES.map(phase => phase.id)
    await overwriteSave(page, data)
    await show()
    assert.equal(await water.getAttribute('data-state'), 'completed')
    await water.click()
    await hub.locator('#forest-mastery').getByText(/Aurora.*5\/5 fases.*0\/3 estrellas.*Aventurero/).waitFor()
    data.profiles[0].waterStars = WATER_STARS.map(star => star.id)
    await overwriteSave(page, data)
    await show()
    assert.equal(await water.getAttribute('data-state'), 'mastered')
    await water.click()
    await hub.locator('#forest-mastery').getByText(/3\/3 estrellas.*5 % velocidad/).waitFor()
    await capture('maestria')
    await page.setViewportSize({ width: 390, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const desert = hub.locator('[data-portal=desert]')
    assert.equal(await desert.getAttribute('data-state'), 'open')
    await desert.click()
    assert.equal(await enter.isHidden(), false)
    assert.equal((await saved(page)).version, 16)

    await page.setViewportSize({ width: 1366, height: 768 })
    await water.click()
    await enter.click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    await page.keyboard.press('Escape')
    await page.locator('#pause-village').click()
    await page.locator('#confirm-village-return').click()
    await hub.locator('#village-team').click()
    await page.locator('#party-size').selectOption('2')
    const guest = page.locator('#party-selectors fieldset').nth(1)
    await guest.getByLabel('Perfil').selectOption({ label: 'Visita' })
    await guest.getByLabel('Dispositivo').selectOption('pad-0')
    await page.locator('#enter-village').click()
    assert.equal(await selector.inputValue(), 'water')
    assert.equal(await selector.evaluate(control => document.activeElement === control), true)
    await hub.locator('#forest-route-status').getByText(/Bloqueado.*Visita/).waitFor()
    assert.equal(await enter.isHidden(), true)
  }, undefined, false)
})

test('Dulces: un trío recorre las cinco fases, obtiene los cofres y libera el terreno', async () => {
  const { createServer } = await import('vite')
  const { CANDY_PHASES } = await import('../src/content/candy/catalog.ts')
  const output = process.env.WILDVERSE_CANDY_EVIDENCE
  if (output) await mkdir(output, { recursive: true })
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'candy-route.html'
    page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    const errors = []
    const palaceRequests = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
      if (new URL(response.url()).pathname.endsWith('/art/qa03/palace.png')) palaceRequests.push(response.status())
    })
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    for (const [phase, { id, biome }] of CANDY_PHASES.entries()) {
      // The shared probe shortens fights to 1 HP. This suite verifies routes,
      // collisions, interactions and built snapshots, not balancing.
      const result = await page.evaluate(async ({ mapId, capture }) => {
        const { exerciseDungeon } = await import('/tests/fixtures/dungeon-probe.mjs')
        const roles = ['warrior', 'archer', 'summoner']
        const characters = roles.map(role => ({ id: role, name: role, role, species: 'panda', color: '#67edbc',
          skills: {}, attributes: { vitality: 16, defense: 10, strength: 10, power: 10 }, equipment: {},
          progression: { level: 24, xp: 0, points: 0 } }))
        return exerciseDungeon(roles, { mapId, characters, chests: true, capture, gateAudit: true })
      }, { mapId: id, capture: !!output })
      if (output) for (const [name, png] of Object.entries(result.captures)) {
        await writeFile(join(output, `${phase + 1}-${biome}-${name}.png`), Buffer.from(png, 'base64'))
      }
      assert.equal(result.phase, 'victory', id)
      assert.deepEqual(result.checkpoints, [0, 1, 2], id)
      assert.equal(result.packs.length, 9, id)
      assert.deepEqual(result.snapshot.chests, ['cofre-1', 'cofre-2'], id)
      assert.equal(result.invalid, 0, id)
      assert.deepEqual(result.gates, [0, 1].map(index => ({ index, fits: true, centered: true, closed: true, open: true })), id)
      assert.equal(result.terrainPainted, true, id)
      const revisedPalace = id === 'dulces-fase-5'
      assert.deepEqual(result.scenery.terrain, ['candy-scenery-floor-' + biome + (revisedPalace ? '-qa03' : '')], id)
      assert.deepEqual(palaceRequests, revisedPalace ? [200] : [], id)
      assert.deepEqual(result.scenery.layouts, ['candy-scenery-layout-' + id], id)
      assert.equal(result.scenery.decor.length, [11, 10, 11, 9, 11][phase], id)
      assert.deepEqual(result.scenery.decor.filter(name => name.startsWith(biome + '-landmark-')).sort(),
        [1, 2, 3].map(n => biome + '-landmark-' + n), id)
      assert.deepEqual(result.scenery.ambient.sort(), phase === 0 ? ['sugar-glint']
        : phase === 2 ? ['chocolate-current', 'chocolate-waterfall'] : [], id)
      assert.deepEqual(result.terrainAfterShutdown, [], id)
    }
    assert.deepEqual(errors, [])
  } finally { await page?.close(); await fixture.close() }
})

test('Dulces: Phaser dibuja los 24 fotogramas del Gólem caramelizado sin respaldo estático', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'candy-caramel-visual.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const { frames, keys } = await page.evaluate(async () => {
      const { inspectCaramelGolem } = await import('/tests/fixtures/candy-golem-visual.mjs')
      return inspectCaramelGolem()
    })
    assert.equal(frames.length, 24)
    assert.equal(keys.length, 24)
    assert.deepEqual(frames.map(frame => frame.name).sort(), keys.sort())
    const distinct = new Set(frames.map(frame => frame.digest))
    assert.ok(distinct.size > 6, 'la secuencia renderizada no debe repetir una única imagen')
    for (const frame of frames) {
      assert.equal(frame.drawn, true)
      assert.equal(frame.texture, 'candy-body-golem-caramelizado-white-chocolate')
      assert.equal(frame.name, `golem-caramelizado/${frame.pose}/0${frame.i}`)
      assert.deepEqual(frame.origin, [.5, 150 / 192])
      assert.ok(frame.opaque > 100, 'el fotograma debe producir píxeles visibles: ' + frame.name)
    }
  } finally { await page?.close(); await fixture.close() }
})

test('Dulces: un enemigo nuevo no muestra daño hasta que recibe un golpe real', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'candy-enemy-hurt.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () => {
      const { inspectCandyHurt } = await import('/tests/fixtures/candy-golem-visual.mjs')
      return inspectCandyHurt()
    })
    assert.deepEqual(result, {
      freshBasic: ['idle', 'idle', 'idle', 'idle', 'idle'],
      freshBoss: ['idle', 'idle', 'idle', 'idle', 'idle'],
      movingBasic: ['move', 'move'],
      hitAtZero: 1, realHurt: ['hurt', 'hurt', 'hurt', 'idle'],
      zeroHit: 0, zeroHitPose: ['idle', 'idle'],
      preventedHit: 0, preventedPose: ['idle'],
      bossHit: 1, bossHurt: ['hurt', 'hurt', 'idle'],
    })
  } finally { await page?.close(); await fixture.close() }
})

test('Dulces se desbloquea para todos los perfiles y abre Praderas en la campaña real', async () => {
  const { WATER_PHASES } = await import('../src/content/water/catalog.ts')
  const { DESERT_PHASES } = await import('../src/content/desert/catalog.ts')
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Aurora')
    await createCharacter(page, 'Bruma', 'tiger', 'warrior')
    await createProfile(page, 'Visita')
    await createCharacter(page, 'Vela', 'dragon', 'mage')
    const data = await saved(page)
    const hub = page.locator('#village-screen')
    const sweets = hub.locator('[data-portal=sweets]')
    const enter = hub.locator('#enter-dungeon')
    for (const profile of data.profiles) {
      profile.forestVictories = FOREST_PHASES.map(phase => phase.id)
      profile.waterVictories = WATER_PHASES.map(phase => phase.id)
      profile.desertVictories = DESERT_PHASES.map(phase => phase.id)
    }
    data.profiles[1].desertVictories.pop()
    const show = async () => {
      await page.reload()
      await page.locator('#open-party').click()
      await page.locator('#party-size').selectOption('2')
      const slots = page.locator('#party-selectors fieldset')
      await slots.nth(0).getByLabel('Perfil').selectOption({ label: 'Aurora' })
      await slots.nth(1).getByLabel('Perfil').selectOption({ label: 'Visita' })
      await slots.nth(1).getByLabel('Dispositivo').selectOption('pad-0')
      await page.locator('#enter-village').click()
      await hub.waitFor()
      await sweets.click()
    }
    await overwriteSave(page, data)
    await show()
    assert.equal(await sweets.getAttribute('data-state'), 'locked')
    await hub.locator('#forest-route-status').getByText(/Bloqueado.*Desierto perdido.*Visita/).waitFor()
    assert.equal(await enter.isHidden(), true)
    data.profiles[1].desertVictories = DESERT_PHASES.map(phase => phase.id)
    await overwriteSave(page, data)
    await show()
    assert.equal(await sweets.getAttribute('data-state'), 'open')
    assert.equal(await hub.locator('#campaign-cards button').count(), 5)
    assert.equal(await hub.locator('#forest-difficulty option').count(), 4)
    assert.equal(await hub.locator('#campaign-cards button[data-state=locked]').count(), 4)
    await hub.locator('#forest-difficulty').selectOption('veteran')
    assert.equal(await enter.isDisabled(), true)
    await hub.locator('#forest-difficulty').selectOption('adventurer')
    await enter.click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    assert.equal(await page.locator('#game canvas').count(), 1)
    await page.keyboard.press('Escape')
    await page.locator('#pause-village').click()
    await page.locator('#confirm-village-return').click()
    await hub.waitFor()
    assert.equal(await hub.locator('#campaign-world').inputValue(), 'sweets')
    assert.match(await enter.textContent(), /Portal a Dulces · Continuar/)
  }, undefined, false)
})

test('los proyectiles interceptan movimiento lateral, permiten esquivar y respetan las paredes', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'transversal-091.html'
    page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () =>
      (await import('/tests/fixtures/transversal-091-probe.mjs')).exerciseRangedPrecision())
    assert.deepEqual(result, { archer: [1, 0, 0], mage: [1, 0, 0], summoner: [1, 0, 0], 'double-arrow': [1, 0, 0] })
  } finally { await page?.close(); await fixture.close() }
})

test('los cinco jefes permanecen ausentes hasta abrir combate y muestran vida real', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'bosses-091.html'
    page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () =>
      (await import('/tests/fixtures/transversal-091-probe.mjs')).exerciseBosses())
    assert.equal(result.length, 5)
    for (const boss of result) {
      assert.equal(boss.pending, false, boss.mapId)
      assert.equal(boss.full, 1, boss.mapId)
      assert.ok(Math.abs(boss.part - .63) < 1e-8, boss.mapId)
      assert.ok(Math.abs(boss.healed - .81) < 1e-8, boss.mapId)
      assert.equal(boss.empty, 0, boss.mapId)
    }
    const kraken = result.at(-1)
    assert.ok(kraken.separation.closest >= kraken.separation.radius + 3, JSON.stringify(kraken))
    assert.ok(kraken.separation.closest <= kraken.separation.radius + 24 &&
      kraken.separation.start - kraken.separation.closest > 28, JSON.stringify(kraken))
  } finally { await page?.close(); await fixture.close() }
})

test('un jefe precargado no se puede apuntar ni herir hasta activar el encuentro', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'boss-target-091.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const { WORLDS } = await import('../src/content/worlds.ts')
    for (const world of Object.values(WORLDS)) {
      const boss = await page.evaluate(async id =>
        (await import('/tests/fixtures/transversal-091-probe.mjs')).exerciseDormantBossTarget(id), world.phases.at(-1).id)
      const details = world.name + JSON.stringify(boss)
      assert.equal(boss.targetedBefore, false, details)
      assert.equal(boss.hitBefore, 0, details)
      assert.equal(boss.directHitBefore, 0, details)
      assert.equal(boss.targetedAfter, true, details)
      assert.ok(boss.hitAfter > 0, details)
    }
  } finally { await page?.close(); await fixture.close() }
})

test('los cuatro jefes activos castigan al tirador inmóvil sin anular alcance, esquiva ni cobertura', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'boss-response-091.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const cases = await page.evaluate(async () =>
      (await import('/tests/fixtures/transversal-091-probe.mjs')).exerciseBossRetaliation())
    assert.equal(cases.length, 16)
    const closeWarnings = {
      'agua-fase-5': 'Golpe de tentáculo', 'desierto-fase-3': 'Lanza de piedra',
      'desierto-fase-4': 'Mandíbulas reales', 'desierto-fase-5-heroic': 'Rayos solares',
    }
    for (const trial of cases) {
      const label = JSON.stringify(trial)
      assert.ok(trial.dormant && trial.quietBefore && trial.distanceFromBoss > 455 && trial.landed > 0, label)
      assert.equal(trial.warning, trial.mode === 'cover' ? undefined : trial.mode === 'team' ? closeWarnings[trial.mapId] : trial.tell, label)
      assert.equal(trial.duringWarning, 0, label)
      const mobile = ['desierto-fase-3', 'desierto-fase-4', 'desierto-fase-5-heroic'].includes(trial.mapId)
      if (trial.mode === 'stand') assert.ok(trial.damage > 0, label)
      else if (trial.mode === 'team' || mobile && trial.mode === 'dodge') assert.equal(trial.firstExchange, 0, label)
      else if (!mobile) assert.equal(trial.damage, 0, label)
      // A mobile desert boss may subsequently approach a dodging or covered hero.
      // Initial ray protection, telegraphs and the first remote exchange remain tested.
      if (!mobile && trial.mode !== 'team') assert.equal(trial.later, undefined, label)
    }
  } finally { await page?.close(); await fixture.close() }
})

test('la fauna de Bosque y Agua se precarga fuera de cámara, patrulla y conserva sus bajas', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'wildlife-091.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () =>
      (await import('/tests/fixtures/transversal-091-probe.mjs')).exerciseWildlife())
    assert.equal(result.length, 2)
    for (const entry of result) assert.deepEqual(entry,
      { appearedOnScreen: false, patrolled: true, engaged: true, fallen: 1, deaths: ['fauna-0-0'], restored: false })
  } finally { await page?.close(); await fixture.close() }
})

test('Desierto recorre las cinco fases, aplica recompensas y alcanza el nivel 24', async () => {
  const { createServer } = await import('vite')
  const { DESERT_PHASES } = await import('../src/content/desert/catalog.ts')
  const { WATER_PHASES } = await import('../src/content/water/catalog.ts')
  const { legacySave, recordDungeon } = await import('../src/persistence/schema.ts')
  const { campaignUnlocked } = await import('../src/domain/campaign.ts')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'desert-probe.html'
    page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    const errors = []
    const music = new Set()
    page.on('pageerror', error => errors.push(error.message))
    page.on('request', request => {
      const match = /\/music\/(desert-[a-z]+)\.ogg$/.exec(request.url())
      if (match) music.add(match[1])
    })
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    await page.mouse.click(10, 10)
    await page.evaluate(async () => {
      if (!await (await import('/src/audio/game-audio.ts')).appAudio().unlock()) throw new Error('Audio sin habilitar')
    })
    const roles = ['warrior', 'archer', 'summoner']
    let campaign = { ...legacySave(), profiles: [{ id: 'desert', name: 'Expedición',
      forestVictories: FOREST_PHASES.map(p => p.id), waterVictories: WATER_PHASES.map(p => p.id),
      characters: roles.map((role, i) => ({ id: role, name: role, role, species: ['tiger','monkey','panda'][i],
        color: '#67edbc', skills: {}, equipment: {}, attributes: { vitality: 9, defense: 5, strength: 8, power: 8 },
        progression: { level: 16, xp: 0, points: 0 } }))
    }] }
    const route = []
    for (const phase of DESERT_PHASES) {
      assert.ok(campaignUnlocked(campaign.profiles, roles, phase.id))
      const result = await page.evaluate(async ({ id, roles, characters }) => {
        const { exerciseDungeon } = await import('/tests/fixtures/dungeon-probe.mjs')
        return exerciseDungeon(roles, { mapId: id, normal: true, characters, audio: true, debug: true, telemetry: true, gateAudit: true })
      }, { id: phase.id, roles, characters: campaign.profiles[0].characters })
      assert.equal(result.phase, 'victory', JSON.stringify({ id: phase.id, goal: result.goal, position: result.finalPosition,
        stats: result.snapshot.stats, cleared: result.cleared, commands: result.inputAtEnd }))
      assert.deepEqual(result.checkpoints, [0, 1, 2])
      assert.equal(result.invalid, 0)
      assert.ok(result.initialBestiary.some(key => key.includes('desert-enemy-')))
      assert.deepEqual(result.gates, [0, 1].map(index => ({ index, fits: true, centered: true, closed: true, open: true })), phase.id)
      assert.deepEqual(result.terrainAfterShutdown, [])
      campaign = recordDungeon(campaign, dungeonMap(phase.id), roles, result.snapshot)
      route.push({ id: phase.id, elapsed: Math.round(result.snapshot.elapsed / 1000), level: campaign.profiles[0].characters[0].progression.level,
        guards: result.packs.length, stats: result.snapshot.stats, tells: result.tells })
    }
    for (const [phase, count] of [['desierto-fase-1', 1], ['desierto-fase-2', 2]]) {
      const members = campaign.profiles[0].characters.slice(0, count)
      const result = await page.evaluate(async ({ phase, members }) => {
        const { exerciseDungeon } = await import('/tests/fixtures/dungeon-probe.mjs')
        return exerciseDungeon(members.map(hero => hero.role), { mapId: phase, normal: true, characters: members })
      }, { phase, members })
      assert.equal(result.phase, 'victory', JSON.stringify({ phase, count, goal: result.goal, position: result.finalPosition }))
    }
    const { DESERT_STARS } = await import('../src/content/desert/rules.ts')
    for (const star of DESERT_STARS) {
      const result = await page.evaluate(async ({ star, roles }) => {
        const { exerciseDungeon } = await import('/tests/fixtures/dungeon-probe.mjs')
        return exerciseDungeon(roles, { mapId: star.mapId, normal: true, challenge: true, star: star.id,
          chests: star.id === 'desierto-equipo' })
      }, { star, roles })
      assert.equal(result.phase, 'victory', star.id)
      if (star.id === 'desierto-dominio') {
        assert.deepEqual(result.snapshot.stats.map(player => player.downs), [0, 0, 0])
        assert.equal(result.snapshot.bossSpecials ?? 0, 0)
        assert.deepEqual([...result.tells].sort(), ['Maldición', 'Rayos solares', 'Tormenta solar'])
      }
      assert.ok(challengePassed(star.id, dungeonMap(star.mapId), result.snapshot), JSON.stringify({
        star: star.id, stats: result.snapshot.stats, traps: result.snapshot.trapHits, specials: result.snapshot.bossSpecials }))
    }
    console.log('Desierto · recorrido', JSON.stringify(route))
    assert.ok(campaign.profiles[0].characters.every(character => character.progression.level === 24))
    assert.ok(music.has('desert-dunes') && music.has('desert-temple') && music.has('desert-boss'))
    assert.deepEqual(errors, [])
  } finally { await page?.close(); await fixture.close() }
})

test('el minimapa repinta expediciones distintas con igual número de casillas y nombra el Desierto', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'hud-audit.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: `
      <!doctype html><div id="dungeon-minimap"><canvas id="dungeon-map" width="300" height="150"></canvas></div>
      <div id="dungeon-prompt"></div><div id="forest-objective"></div><progress id="forest-progress"></progress>
      <div id="victory-loot-status"></div>` }))
    await page.goto(blank)
    const result = await page.evaluate(async () => {
      const { createDungeonHud } = await import('/src/ui/dungeon-hud.ts')
      const { dungeonMap } = await import('/src/content/maps/index.ts')
      const map = dungeonMap('desierto-fase-1')
      const render = createDungeonHud()
      const view = { map, zone: 0, completed: 0, cleared: 0, required: 3, seen: new Set([0]), chests: [], players: [], xp: 0, elapsed: 0 }
      render(view, false)
      const canvas = document.querySelector('#dungeon-map')
      const first = canvas.toDataURL()
      render({ ...view, seen: new Set([1]) }, false)
      const second = canvas.toDataURL()
      render({ ...view, completed: map.zones.length }, true)
      const title = document.querySelector('#forest-objective').textContent
      const space = dungeonMap('planeta-fase-1')
      render({ ...view, map: space, completed: 3 }, true)
      const spaceTitle = document.querySelector('#forest-objective').textContent
      const players = [{ x: 360, y: 120 }, { x: 120, y: 120 }]
      const sample = { ...view, players, goal: { x: 240, y: 120 }, seen: new Set([0]) }
      render(sample, false)
      const before = canvas.toDataURL()
      const west = document.querySelector('#dungeon-prompt').textContent
      render({ ...sample, rescues: [{ helper: 1, inRange: false }, undefined] }, false)
      const east = document.querySelector('#dungeon-prompt').textContent
      const down = canvas.toDataURL()
      render(sample, false)
      return { changed: first !== second, title, spaceTitle, west, east, marked: down !== before,
        cleared: canvas.toDataURL() === before, explored: sample.seen.size }
    })
    assert.equal(result.title, 'Desierto recorrido · 3/3 zonas')
    assert.equal(result.spaceTitle, 'Planeta recorrido · 3/3 zonas')
    assert.equal(result.changed, true)
    assert.match(result.west, /Objetivo al oeste/)
    assert.match(result.east, /Objetivo al este/)
    assert.ok(result.marked && result.cleared)
    assert.equal(result.explored, 1)
  } finally { await page?.close(); await fixture.close() }
})

test('inventario muestra los dieciséis legendarios, recortes contenidos y ganancia del efecto exclusivo', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Familia')
    await createCharacter(page, 'Forja', 'panda', 'warrior')
    const data = await saved(page)
    const member = data.profiles[0].characters[0]
    const variants = [
      ['sword', undefined, 'tide-sword', 'solar-sword', 'sugarblade'],
      ['bow', undefined, 'coral-bow', 'horizon-bow', 'royal-licorice-bow'],
      ['spellbook', undefined, 'abyss-grimoire', 'dune-grimoire', 'abyssal-cocoa-grimoire'],
      ['scepter', undefined, 'current-scepter', 'ra-scepter', 'nightmare-scepter'],
    ]
    member.items = variants.flatMap(([kind, ...worlds]) => worlds.map((variant, index) => ({
      id: kind + '-' + index, kind, rarity: 'legendary', level: 1, affixes: { vitality: 1, defense: 1, luck: 1 },
      ...(variant ? { variant } : {}),
    })))
    member.items.push({ id: 'epic-equipped', kind: 'sword', rarity: 'epic', level: 1, affixes: { vitality: 2, defense: 2, luck: 2 } })
    member.items.push({id:'sugar-court-belt',kind:'belt',rarity:'rare',level:1,affixes:{luck:1,defense:1},set:'sugar-court'})
    member.equipment.weapon = 'epic-equipped'
    await overwriteSave(page, data)
    await page.reload()
    await page.locator('#open-party').click()
    await page.locator('#party-selectors').getByRole('button', { name: 'Inventario' }).first().click()
    const inventory = page.locator('#inventory-dialog')
    for (const [width, height] of [[1366, 768], [1920, 1080]]) {
      await page.setViewportSize({ width, height })
      await page.waitForFunction(() => {
        const images = [...document.querySelectorAll('#inventory-grid button[data-item] .item-icon img')]
        return images.length === 17 && images.every(image => image.complete && image.naturalWidth > 0)
      })
      const boxes = await inventory.locator('#inventory-grid button[data-item] .item-icon').evaluateAll(nodes => nodes.map(tile => {
        const outer = tile.getBoundingClientRect()
        const crop = (tile.querySelector('.item-water-icon') ?? tile.querySelector('img')).getBoundingClientRect()
        const image = tile.querySelector('img')
        return { width: crop.width, height: crop.height, contained: crop.left >= outer.left - 1 && crop.top >= outer.top - 1 &&
          crop.right <= outer.right + 1 && crop.bottom <= outer.bottom + 1, source: image.src }
      }))
      assert.equal(boxes.length, 17)
      assert.ok(boxes.every(box => box.width >= 12 && box.height >= 12 && box.contained))
      assert.equal(boxes.filter(box => box.source.endsWith('/art/water/items.png')).length, 4)
      assert.equal(boxes.filter(box => box.source.endsWith('/art/desert/items.png')).length, 4)
      assert.equal(boxes.filter(box => box.source.includes('/art/items/icons/')).length, 4)
      assert.equal(boxes.filter(box => /equipment-32[^/]*\.png$/.test(box.source)).length, 5)
      // A loaded atlas and a correctly sized wrapper can still show blank or mostly blank pixels.
      const opaqueFractions = await inventory.locator('#inventory-grid button[data-item] .item-icon').evaluateAll(nodes =>
        nodes.map(tile => {
          const img = tile.querySelector('img')
          const crop = (tile.querySelector('.item-water-icon') ?? img).getBoundingClientRect()
          const full = img.getBoundingClientRect()
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 32
          const ctx = canvas.getContext('2d')
          const sx = img.naturalWidth / full.width, sy = img.naturalHeight / full.height
          ctx.drawImage(img, (crop.left - full.left) * sx, (crop.top - full.top) * sy,
            crop.width * sx, crop.height * sy, 0, 0, 32, 32)
          const data = ctx.getImageData(0, 0, 32, 32).data
          let visible = 0
          for (let i = 3; i < data.length; i += 4) if (data[i] > 127) visible++
          return visible / 1024
        }))
      assert.ok(opaqueFractions.every(value => value >= .03), JSON.stringify(opaqueFractions))
      const output = process.env.WILDVERSE_VISUAL_OUT
      if (output) {
        await mkdir(output, { recursive: true })
        await inventory.screenshot({path: join(output, `inventario-legendarios-${width}.png`), animations: 'disabled'})
      }
    }
    await inventory.locator('[data-item="sword-3"]').click()
    await inventory.getByText('Ganas el efecto de Espada de azúcar quebrada').waitFor()
    await inventory.locator('[data-item="sword-1"]').click()
    await inventory.getByText('Ganas el efecto de Espada de la marea').waitFor()
    await inventory.locator('#inventory-action').click()
    await inventory.getByText('Pieza equipada.').waitFor()
    assert.equal((await saved(page)).profiles[0].characters[0].equipment.weapon, 'sword-1')
    const equipped = inventory.locator('#inventory-slots [data-item="sword-1"] .item-water-icon img')
    await equipped.waitFor()
    assert.ok(await equipped.evaluate(img => img.complete && img.naturalWidth > 0))

    await page.route('**/art/water/items.png', route => route.abort())
    await page.reload()
    await page.locator('#open-party').click()
    await page.locator('#party-selectors').getByRole('button', { name: 'Inventario' }).first().click()
    await inventory.locator('#inventory-slots [data-item="sword-1"] img[src*="/art/items/icons/sword.png"]').waitFor()
    await page.waitForFunction(() => {
      const img = document.querySelector('#inventory-slots [data-item="sword-1"] img')
      return img?.complete && img.naturalWidth > 0
    })
  }, undefined, false)
})

test('todos los proyectiles alcanzan enemigos lejanos, respetan muros y expiran al agotar su alcance', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'long-range-091.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () =>
      (await import('/tests/fixtures/transversal-091-probe.mjs')).exerciseLongRange())
    assert.equal(Object.keys(result).length, 12)
    for (const [skill, [distant, outside, wall, free]] of Object.entries(result)) {
      assert.ok(distant.hit, skill + ': no alcanzó el objetivo lejano')
      assert.equal(outside.hit, false, skill + ': excedió alcance')
      assert.equal(wall.hit, false, skill + ': atravesó muro')
      assert.ok(free.aliveMid, skill + ': desapareció demasiado pronto')
      assert.ok([distant, outside, wall, free].every(trial => trial.expired), skill + ': proyectil persistente')
    }
  } finally { await page?.close(); await fixture.close() }
})

test('la portada no carga retratos y el creador y las copias los muestran al abrir Perfiles', async () => {
  const sheets = page => page.evaluate(() => performance.getEntriesByType('resource')
    .map(entry => new URL(entry.name).pathname)
    .filter(path => /\/species\/[^/]+\/chibi\.png$/.test(path)))
  const painted = (page, selector) => page.waitForFunction(selector => {
    const canvas = document.querySelector(selector)
    return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
      .data.some((value, index) => index % 4 === 3 && value > 0)
  }, selector)
  let backup
  await scenario(async page => {
    await page.waitForLoadState('networkidle')
    assert.deepEqual(await sheets(page), [])
    await page.locator('#open-profiles').click()
    await page.waitForLoadState('networkidle')
    assert.ok(await page.locator('#character-form').isHidden())
    assert.deepEqual(await sheets(page), [])

    await createProfile(page, 'Prueba de retratos')
    await painted(page, '#character-preview')
    const creator = page.locator('#character-preview')
    const tiger = await creator.evaluate(canvas => canvas.toDataURL())
    await page.getByLabel('Especie', { exact: true }).selectOption('panda')
    await page.waitForFunction(previous => {
      const canvas = document.querySelector('#character-preview')
      return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
        .data.some((value, index) => index % 4 === 3 && value > 0) && canvas.toDataURL() !== previous
    }, tiger)
    assert.ok((await sheets(page)).some(path => path.endsWith('/panda/chibi.png')))
    await createCharacter(page, 'Río', 'panda', 'warrior')
    backup = await saved(page)
  }, undefined, false)

  await scenario(async page => {
    await page.locator('#open-saves').click()
    await page.locator('#import-save').click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Archivo de partida').setInputFiles({
      name: 'retratos.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
    })
    await dialog.getByRole('button', { name: 'Revisar copia' }).click()
    await dialog.getByRole('button', { name: 'Restaurar esta copia' }).click()
    await page.getByText('Copia restaurada.', { exact: true }).waitFor()
    await page.waitForLoadState('networkidle')
    assert.deepEqual(await sheets(page), [], 'importar no debe cargar retratos fuera de Perfiles')

    await page.locator('#saves-screen').getByRole('button', { name: 'Volver al inicio' }).click()
    await page.locator('#open-profiles').click()
    await page.locator('#character-list').getByText('Río', { exact: true }).waitFor()
    await painted(page, '#character-list canvas')
    await painted(page, '#character-preview')
  }, undefined, false)
})

test('sin IndexedDB avisa durante la expedición, permite exportar y volver con confirmación', async () => {
  await scenario(async page => {
    await page.addInitScript(() => Object.defineProperty(window, 'indexedDB', {
      get() { throw new DOMException('Almacenamiento deshabilitado', 'SecurityError') },
    }))
    await page.reload()
    const warning = page.locator('#temporary-save-warning')
    await warning.getByText(/Sesión temporal/).waitFor()
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Familia temporal')
    await createCharacter(page, 'Viento', 'monkey', 'archer')
    await page.keyboard.press('Escape')
    await page.locator('#open-party').click()
    await page.locator('#enter-village').click()
    await page.locator('#forest-phase').selectOption(FOREST_DUNGEON.id)
    await page.locator('#enter-dungeon').click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    assert.ok(await warning.isVisible())
    await page.keyboard.press('Escape')
    const dialog = page.locator('#return-village-dialog')
    await page.locator('#pause-village').click()
    await dialog.getByRole('heading', { name: 'Salir sin guardar' }).waitFor()
    assert.ok(await page.locator('#confirm-village-return').isHidden())
    await page.keyboard.press('Escape')
    await page.locator('#village-return-status').getByText(/No se pudo guardar la expedición/).waitFor()
    assert.ok(await page.locator('#village-screen').isHidden())
    const file = page.waitForEvent('download')
    await page.locator('#export-unsaved-expedition').click()
    const download = await file
    const { readFile } = await import('node:fs/promises')
    const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
    assert.equal(download.suggestedFilename(), 'wildverse-sesion.json')
    assert.equal(exported.version, 16)
    assert.equal(exported.profiles[0].characters[0].name, 'Viento')
    assert.equal(exported.dungeons?.length ?? 0, 0, 'la copia no finge haber registrado progreso no guardado')
    await page.locator('#leave-unsaved-expedition').click()
    await dialog.getByRole('heading', { name: 'Salir sin guardar' }).waitFor()
    await page.keyboard.press('Escape')
    assert.ok(await page.locator('#arena-menu').evaluate(element => element.open))
    assert.ok(await page.locator('#village-screen').isHidden())
    await page.locator('#leave-unsaved-expedition').click()
    await page.locator('#confirm-unsaved-expedition').click()
    await page.locator('#village-screen').waitFor()
    await page.locator('#game canvas').waitFor({ state: 'detached' })
    assert.ok(await warning.isVisible())
    await page.locator('#menu-notice').getByText(/Saliste sin guardar/).waitFor()
  }, undefined, false)
})

test('salir sin guardar tras un fallo de cuota no vuelve a escribir ni altera el guardado anterior', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Familia con copia')
    await createCharacter(page, 'Viento', 'monkey', 'archer')
    await page.keyboard.press('Escape')
    await page.locator('#open-party').click()
    await page.locator('#enter-village').click()
    await page.locator('#forest-phase').selectOption(FOREST_DUNGEON.id)
    await page.locator('#enter-dungeon').click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    await page.locator('#save-label').getByText('Guardado local activo').waitFor()
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      window.wildverseWriteAttempts = 0
      IDBObjectStore.prototype.put = function (value, key) {
        if (this.name === 'saves' && key === 'current') {
          window.wildverseWriteAttempts++
          throw new DOMException('Cuota simulada', 'QuotaExceededError')
        }
        return put.call(this, value, key)
      }
    })
    await page.keyboard.press('d', { delay: 600 })
    await page.keyboard.press('Escape')
    await page.locator('#change-team').click()
    await page.locator('#village-return-status').getByText(/No se pudo guardar la expedición/).waitFor()
    const previous = await saved(page)
    await page.locator('#leave-unsaved-expedition').click()
    const attempts = await page.evaluate(() => window.wildverseWriteAttempts)
    assert.ok(attempts > 0)
    await page.locator('#confirm-unsaved-expedition').click()
    await page.locator('#party-screen').waitFor()
    assert.equal(await page.evaluate(() => window.wildverseWriteAttempts), attempts)
    assert.deepEqual(await saved(page), previous)
  }, undefined, false)
})

test('Contrarreloj pausa al perder el mando, confirma su retorno y no consume pulsaciones', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Mandos')
    await createCharacter(page, 'Viento', 'monkey', 'archer')
    const initial = await saved(page)
    initial.profiles[0].forestVictories = FOREST_PHASES.map(phase => phase.id)
    await overwriteSave(page, initial)
    await page.reload()
    await page.locator('#open-party').click()
    await page.locator('#party-selectors fieldset').first().getByLabel('Dispositivo').selectOption('pad-0')
    await page.locator('#enter-village').click()
    await page.locator('#forest-phase').selectOption('contrarreloj')
    await page.locator('#enter-dungeon').click()
    const status = page.locator('#challenge-status')
    await status.getByText(/5:00/).waitFor()
    await setButton(page, 0, 15, true)
    await status.getByText(/4:59/).waitFor()
    await setButton(page, 0, 15, false)
    await page.evaluate(() => { window.devices[0].connected = false })
    const pause = page.locator('#arena-menu[open]')
    const rescue = pause.locator('#pad-recovery')
    await rescue.getByText(/desconectado el mando de Viento/).waitFor()
    const resume = pause.locator('#pause-continue')
    assert.ok(await resume.isDisabled())
    assert.ok(await pause.locator('#change-team').isEnabled(), 'El teclado y el ratón conservan la opción de salida')
    const frozen = await status.textContent()
    await page.waitForTimeout(1200)
    assert.equal(await status.textContent(), frozen)
    await page.keyboard.press('Escape')
    assert.ok(await pause.isVisible(), 'Esc no debe continuar sin mando')

    await page.evaluate(() => {
      const previous = window.devices[0]
      previous.buttons[0] = { pressed: true, touched: true, value: 1 }
      window.devices[2] = { ...previous, index: 2, connected: true }
    })
    await page.waitForTimeout(150)
    assert.ok(await resume.isDisabled(), 'Un botón pulsado durante la conexión no confirma')
    await setButton(page, 2, 0, false)
    await page.waitForTimeout(120)
    await setButton(page, 2, 0, true)
    await rescue.getByText(/Mando reconocido/).waitFor()
    assert.ok(await resume.isDisabled(), 'Todavía se está pulsando el botón de identificación')
    await setButton(page, 2, 0, false)
    await rescue.getByText(/Mando recuperado/).waitFor()
    assert.equal(await status.textContent(), frozen)
    assert.ok(await resume.isEnabled())

    await pressPad(page, 2, 0)
    await pause.waitFor({ state: 'hidden' })
    await page.waitForFunction(previous => document.querySelector('#challenge-status').textContent !== previous, frozen)
    await setButton(page, 2, 1, true)
    await page.waitForFunction(() => document.querySelector('#player-1-mana').value < 100)
    await setButton(page, 2, 1, false)
  }, undefined, false)
})

test('inicio: identidad, texto, configuración de mandos y continuación de la expedición exacta', async () => {
  await scenario(async page => {
    await page.getByText('Explora mundos, derrota jefes y forja tu leyenda.', { exact: true }).waitFor()
    assert.equal(await page.locator('.home-kicker').count(), 0)
    assert.ok(await page.locator('.brand-mark').evaluate(img => img.complete && img.naturalWidth > 0))
    assert.ok(await page.locator('#open-audio svg').isVisible())
    assert.ok(await page.getByRole('button', { name: 'Configuración de mandos' }).isVisible())
    assert.ok(await page.locator('#resume-dungeon').isHidden())
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Familia')
    await createCharacter(page, 'Brasa', 'tiger', 'warrior')
    await createCharacter(page, 'Viento', 'monkey', 'archer')
    const data = await saved(page)
    const members = data.profiles[0].characters
    const map = dungeonMap(FOREST_PHASES[0].id)
    const checkpoint = startDungeon(map, 1, 'reanudar-menu')
    data.dungeons = [{ characters: [members[1].id], dungeon: checkpoint }]
    await overwriteSave(page, data)
    await page.reload()
    await page.locator('#resume-dungeon-summary').getByText('Bosque encantado · Fase 1 · Aventurero', { exact: true }).waitFor()
    await page.locator('#resume-dungeon').click()
    const resume = page.locator('#resume-expedition')
    assert.ok(await resume.isEnabled())
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'resume-expedition')
    const character = page.locator('#party-selectors').getByLabel('Personaje', { exact: true })
    assert.equal(await character.inputValue(), members[1].id)
    await character.selectOption(members[0].id)
    assert.ok(await resume.isDisabled())
    assert.ok(await page.locator('#enter-village').isEnabled())
    await character.selectOption(members[1].id)
    assert.ok(await resume.isEnabled())
    await resume.click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    assert.ok(await page.locator('#village-screen').isHidden())
    assert.equal((await saved(page)).dungeons[0].dungeon.run, checkpoint.run)
    await page.keyboard.press('Escape')
    await page.locator('#pause-village').click()
    await page.locator('#confirm-village-return').click()
    await page.locator('#village-screen').waitFor()
    assert.equal((await saved(page)).dungeons[0].dungeon.run, checkpoint.run)
  }, undefined, false)
})

test('portada: logo sin pérdida, una descarga y respaldo WebP', async () => {
  const pattern = /\/assets\/wildverse\/logo\.(?:jxl|webp)$/
  for (const fallback of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
    try {
      const requests = []
      page.on('request', request => {
        if (pattern.test(request.url())) requests.push(new URL(request.url()).pathname.split('/').pop())
      })
      if (fallback) {
        await page.route(url, async route => {
          const response = await route.fetch()
          const body = (await response.text()).replace('type="image/jxl"', 'type="image/x-wildverse-unsupported"')
          await route.fulfill({ response, body })
        })
      }
      await page.goto(url)
      const chosen = await page.locator('#home-art').evaluate(async img => {
        await img.decode()
        return { name: new URL(img.currentSrc).pathname.split('/').pop(), dimensions: [img.naturalWidth, img.naturalHeight] }
      })
      assert.deepEqual(chosen.dimensions, [1514, 1039])
      const rows = await page.locator('#home-screen').evaluate(el => getComputedStyle(el).gridTemplateRows.split(' '))
      assert.equal(rows.length, 2, 'picture no debe generar una fila adicional en móvil')
      assert.deepEqual(requests, [chosen.name])
      if (fallback) assert.equal(chosen.name, 'logo.webp')
      else if (chosen.name === 'logo.jxl') {
        assert.ok(await page.locator('#home-art').evaluate(async img => {
          const original = new Image()
          original.src = img.src
          await original.decode()
          const canvas = document.createElement('canvas')
          canvas.width = img.naturalWidth
          canvas.height = img.naturalHeight
          const ctx = canvas.getContext('2d', { willReadFrequently: true })
          const pixels = art => {
            ctx.drawImage(art, 0, 0)
            return new Uint32Array(ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer)
          }
          const reference = pixels(original)
          return pixels(img).every((pixel, index) => pixel === reference[index])
        }))
      } else assert.equal(chosen.name, 'logo.webp')
    } finally { await page.close() }
  }
})

test('los cuatro legendarios de Dulces modifican golpes reales en Phaser', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  const page = await browser.newPage()
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'candy-legendary-probe.html'
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () => (await import('/tests/fixtures/legendary-probe.mjs')).exerciseCandyLegendary())
    assert.deepEqual(result.sword,[result.swordExpected*1.25,result.swordExpected])
    assert.deepEqual(result.bow,[result.bowExpected,result.bowExpected,result.bowExpected*1.35])
    const [main,...other] = result.mage
    assert.ok(Math.abs(main-result.mageExpected*1.15)<1e-8)
    assert.equal(other.filter(amount=>Math.abs(amount-result.mageExpected*.15)<1e-8).length,2)
    assert.equal(other.filter(amount=>amount===result.mageExpected).length,3)
    assert.ok(result.sleeping)
    assert.equal(result.scepterBuff,1)
    assert.ok(result.scepterAfter.some(amount=>Math.abs(amount-result.scepterExpected*1.25)<1e-8))
    assert.ok(result.scepterAfter.some(amount=>Math.abs(amount-result.scepterExpected)<1e-8))
    assert.equal(result.summonCount,2)
    assert.equal(result.rejectedPickupEffect,false)
    assert.equal(result.attempts,2)
    assert.equal(result.collected,true)
    assert.deepEqual(result.effects.sort(),[
      'abyssal-cocoa-grimoire-pulse/00','legendary-pickup/00','nightmare-scepter-empower/00',
      'royal-licorice-bow-mark/00','sugarblade-fracture/00',
    ])
  } finally {
    await page.close()
    await fixture.close()
  }
})

test('Prehistoria: armas legendarias en impactos Phaser y mitigación ambiental del Bastión', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  const page = await browser.newPage()
  const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, `${x} ≠ ${y}`)
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'prehistoric-reward-probe.html'
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const r = await page.evaluate(async () => (await import('/tests/fixtures/prehistoric-reward-probe.mjs')).exercisePrehistoricRewards())
    assert.equal(r.sword.length, 3)
    near(r.sword[0], r.swordExpected * 1.45)
    near(r.sword[1], r.swordExpected); near(r.sword[2], r.swordExpected)
    assert.equal(r.bow.length, 2)
    near(r.bow[0], r.bowExpected); near(r.bow[1], r.bowExpected * 1.30)
    assert.equal(r.mage.length, 3)
    near(r.mage[0], r.mageBasic); near(r.mage[1], r.mageSpecial * 1.30); near(r.mage[2], r.mageSpecial)
    assert.equal(r.scepter.filter(damage => Math.abs(damage - r.scepterExpected * 1.5) < 1e-8).length, 1)
    assert.ok(r.scepter.filter(damage => Math.abs(damage - r.scepterExpected) < 1e-8).length >= 1)
    near(r.environmental, r.baseIncoming * .85); near(r.ordinary, r.baseIncoming)
    assert.deepEqual(r.effects, ['brood-awakening/00','cataclysm-resonance/00','obsidian-execute/00','titan-long-shot/00'])
  } finally {
    await page.close()
    await fixture.close()
  }
})

test('Prehistoria: inventario carga los nueve iconos, muestra la comparación y guarda al equipar', async () => {
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page, 'Familia')
    await createCharacter(page, 'Roca', 'panda', 'warrior')
    const data = await saved(page)
    const hero = data.profiles[0].characters[0]
    const weapon = (kind, variant) => ({
      id: variant, kind, rarity: 'legendary', level: 1, variant, affixes: { vitality: 1, defense: 1, luck: 1 },
    })
    hero.items = [
      weapon('sword', 'obsidian-jaw'), weapon('bow', 'titan-sinew-bow'),
      weapon('spellbook', 'cataclysm-chronicle'), weapon('scepter', 'ancestral-brood-scepter'),
      ...['helmet', 'armor', 'gloves', 'boots', 'belt'].map(kind => ({
        id: 'prehistoric-' + kind, kind, rarity: 'rare', level: 1, set: 'primeval-ward', affixes: { luck: 1, power: 1 },
      })),
    ]
    await overwriteSave(page, data)
    await page.reload()
    await page.locator('#open-party').click()
    await page.locator('#party-selectors').getByRole('button', { name: 'Inventario' }).first().click()
    const inventory = page.locator('#inventory-dialog')
    await page.waitForFunction(() => {
      const icons = [...document.querySelectorAll('#inventory-grid button[data-item] .item-icon img')]
      return icons.length === 9 && icons.every(img => img.complete && img.naturalWidth === 96 &&
        img.getBoundingClientRect().width > 0 && img.parentElement.classList.contains('item-water-icon'))
    })
    const crops = await inventory.locator('#inventory-grid button[data-item] .item-icon img').evaluateAll(nodes =>
      nodes.map(img => {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 32
        const rect = img.getBoundingClientRect(), crop = img.parentElement.getBoundingClientRect()
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, (crop.left - rect.left) * 96 / rect.width, (crop.top - rect.top) * 96 / rect.height,
          crop.width * 96 / rect.width, crop.height * 96 / rect.height, 0, 0, 32, 32)
        const pixels = ctx.getImageData(0, 0, 32, 32).data
        let alpha = 0
        for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 127) alpha++
        return alpha
      }))
    assert.ok(crops.every(alpha => alpha >= 30), JSON.stringify(crops))
    await inventory.locator('[data-item="obsidian-jaw"]').click()
    await inventory.getByText('Ganas el efecto de Mandíbula de obsidiana').waitFor()
    await inventory.getByRole('button', { name: 'Equipar', exact: true }).click()
    await page.waitForFunction(() => !!document.querySelector('#inventory-dialog [data-slot="weapon"].has-item') ||
      !document.querySelector('#inventory-grid [data-item="obsidian-jaw"]'))
    const restored = await saved(page)
    assert.equal(restored.profiles[0].characters[0].equipment.weapon, 'obsidian-jaw')
  })
})

test('Prehistoria: portal real, cinco escenarios cargan y el Valle permite explorar y continuar', async () => {
  const { PREHISTORIC_PHASES } = await import('../src/content/prehistoric/catalog.ts')
  const { CANDY_PHASES } = await import('../src/content/candy/catalog.ts')
  const { DESERT_PHASES } = await import('../src/content/desert/catalog.ts')
  const { WATER_PHASES } = await import('../src/content/water/catalog.ts')
  const ids = list=>list.map(x=>x.id)
  await scenario(async page => {
    await page.locator('#open-profiles').click()
    await createProfile(page,'Paleontólogos')
    await createCharacter(page,'Roca','panda','warrior')
    const data=await saved(page)
    Object.assign(data.profiles[0],{forestVictories:ids(FOREST_PHASES),waterVictories:ids(WATER_PHASES),
      desertVictories:ids(DESERT_PHASES),candyVictories:ids(CANDY_PHASES),prehistoriaVictories:ids(PREHISTORIC_PHASES.slice(0,4))})
    await overwriteSave(page,data)
    await page.reload()
    await page.locator('#open-party').click()
    await page.locator('#enter-village').click()
    const hub=page.locator('#village-screen')
    const portal=hub.locator('[data-portal=prehistoric]')
    const cdp=await page.context().newCDPSession(page)
    const visibilityListeners=async()=>{
      const objectGroup='phaservisibility'
      try {
        const {result}=await cdp.send('Runtime.evaluate',{expression:'document',objectGroup})
        const {listeners}=await cdp.send('DOMDebugger.getEventListeners',{objectId:result.objectId})
        return listeners.filter(entry=>/visibilitychange$/.test(entry.type)).length
      } finally { await cdp.send('Runtime.releaseObjectGroup',{objectGroup}) }
    }
    const baselineListeners=await visibilityListeners()
    const exit=async()=>{
      await page.keyboard.press('Escape')
      await page.locator('#pause-village').click()
      await page.locator('#confirm-village-return').click()
      await hub.waitFor()
      assert.equal(await page.locator('#game canvas').count(),0)
      assert.equal(await visibilityListeners(),baselineListeners,'Phaser libera el listener al volver a la aldea')
    }
    await portal.click()
    assert.equal(await portal.getAttribute('data-state'),'open')
    for(const [index,phase] of PREHISTORIC_PHASES.entries()){
      await hub.locator('#forest-phase').selectOption(phase.id)
      await page.evaluate(() => performance.clearResourceTimings())
      await hub.locator('#enter-dungeon').click()
      await page.getByText('Listos para explorar',{exact:true}).waitFor()
      assert.equal(await page.locator('#game canvas').count(),1)
      const resources = await page.evaluate(() => performance.getEntriesByType('resource').map(e => new URL(e.name).pathname))
      const loaded = name => resources.some(url => url.split('/').at(-1).match(new RegExp('^'+name+'(-[^.]+)?\\.png$')))
      assert.equal(loaded('lava-flow'), index === 3, phase.id)
      assert.equal(loaded('mini-gallimimus'), index === 0 || index === 4, phase.id)
      assert.equal(loaded('combat-b'), [1,3,4].includes(index), phase.id)
      assert.equal(loaded('equipment-64'), false, phase.id)
      const snapshot=(await saved(page)).dungeons.find(x=>x.dungeon.mapId===phase.id).dungeon
      assert.equal(snapshot.checkpoint,0)
      const output=process.env.WILDVERSE_VISUAL_OUT
      if(output){await mkdir(output,{recursive:true});await page.screenshot({path:join(output,`prehistoria-${index+1}.png`)})}
      if(index===0){
        const seen=Number(await page.locator('#dungeon-minimap').getAttribute('data-explored'))
        await page.keyboard.down('d')
        await page.waitForFunction(initial=>Number(document.querySelector('#dungeon-minimap').dataset.explored)>initial,seen)
        await page.keyboard.up('d')
      }
      await exit()
    }
    await hub.locator('#forest-phase').selectOption(PREHISTORIC_PHASES[0].id)
    assert.match(await hub.locator('#enter-dungeon').textContent(),/Continuar/)
    await hub.locator('#enter-dungeon').click()
    await page.getByText('Listos para explorar',{exact:true}).waitFor()
    await exit()
  },undefined,false)
})

test('Prehistoria: migra v14, restaura su propio v15 y reanuda sin duplicar XP, oro ni botín', async () => {
  const { PREHISTORIC_PHASES } = await import('../src/content/prehistoric/catalog.ts')
  const { CANDY_PHASES } = await import('../src/content/candy/catalog.ts')
  const { DESERT_PHASES } = await import('../src/content/desert/catalog.ts')
  const { WATER_PHASES } = await import('../src/content/water/catalog.ts')
  const { recordDungeon, SAVE_VERSION } = await import('../src/persistence/schema.ts')
  const { generateItem } = await import('../src/domain/loot.ts')
  const { goldReward } = await import('../src/domain/village-pricing.ts')
  const portable = value => JSON.parse(JSON.stringify(value))
  const index = phases => phases.map(phase => phase.id)
  const map = dungeonMap(PREHISTORIC_PHASES[0].id)
  const chest = map.chests[0]
  await scenario(async page => {
    const importCopy = async data => {
      await page.locator('#open-saves').click()
      await page.locator('#import-save').click()
      const dialog = page.locator('#import-dialog')
      await dialog.getByLabel('Archivo de partida').setInputFiles({
        name: 'wildverse-partida.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
      })
      await dialog.getByRole('button', { name: 'Revisar copia' }).click()
      await dialog.getByText('Copia válida', { exact: false }).waitFor()
      await dialog.getByRole('button', { name: 'Restaurar esta copia' }).click()
      await page.getByText('Copia restaurada.', { exact: true }).waitFor()
    }
    const before = {
      format: 'wildverse.save', version: 14, arenas: [], calibrations: [[], []],
      profiles: [{ id: 'migracion-antes', name: 'Familia jurásica', forestVictories: index(FOREST_PHASES),
        waterVictories: index(WATER_PHASES), desertVictories: index(DESERT_PHASES), candyVictories: index(CANDY_PHASES),
        characters: [{ id: 'migracion-heroe', name: 'Roca', role: 'warrior', species: 'panda', color: '#67edbc',
          progression: { level: 32, xp: 170, points: 62 }, attributes: {}, skills: {}, gold: 190,
          equipment: { weapon: 'espada-dulces' },
          items: [{ ...generateItem('espada-dulces', 'sword', 'legendary', 32, () => .41), variant: 'sugarblade', upgrade: 2 }],
        }],
      }],
    }
    await importCopy(before)
    const v15 = await saved(page)
    assert.equal(v15.version, SAVE_VERSION)
    assert.deepEqual(portable(v15.profiles), before.profiles, 'la copia v14 mantiene progreso, historias y arma de Dulces')
    // Seed a legal mid-stage save rather than replay the already-cleared first
    // encounter. Use the actual reward writer for the paid zone.
    const heroId = v15.profiles[0].characters[0].id
    const checkpoint = startDungeon(map, 1, 'prehistoric-resume')
    checkpoint.checkpoint = 1
    checkpoint.elapsed = 5000
    checkpoint.cleared = [...map.zones[0].required]
    checkpoint.defeats = Object.fromEntries(map.encounters.filter(pack => checkpoint.cleared.includes(pack.id))
      .map(pack => [pack.id, 2 ** packArchetypes(pack, 1).length - 1]))
    checkpoint.players = dungeonParty(chest.position, 1)
    const seeded = recordDungeon(v15, map, [heroId], checkpoint)
    // Keep the chest drop pending through the export; compare later to the
    // exact persisted drop, not a guessed rarity.
    await page.evaluate(() => localStorage.setItem('wildverse.loot.automatic.v1', 'false'))
    await overwriteSave(page, seeded)
    await page.reload()
    const beforeChest = seeded.profiles[0].characters[0]
    const openResume = async () => {
      await page.locator('#resume-dungeon').click()
      await page.locator('#enter-village').click()
      assert.equal(await page.locator('#campaign-world').inputValue(), 'prehistoric')
      assert.equal(await page.locator('#forest-phase').inputValue(), map.id)
      await page.getByRole('button', { name: /Portal a Prehistoria · Continuar/ }).click()
      await page.getByText('Listos para explorar', { exact: true }).waitFor()
      assert.match(await page.locator('#forest-objective').textContent(), /Zona 2\/3/)
    }
    await openResume()
    await page.keyboard.press('d', { delay: 75 })
    await page.locator('#dungeon-prompt').getByText(/Alijo fósil · E o △ para abrir/).waitFor()
    await page.keyboard.press('e', { delay: 120 })
    await page.locator('#dungeon-gold').getByText(new RegExp(String(beforeChest.gold + goldReward('chest')) + ' oro')).waitFor({ state: 'attached' })
    await page.keyboard.press('Escape')
    await page.locator('#pause-village').click()
    await page.locator('#confirm-village-return').click()
    await page.locator('#village-screen').waitFor()
    const afterChest = await saved(page)
    const paid = afterChest.profiles[0].characters[0]
    const paidRow = afterChest.dungeons.find(row => row.dungeon.mapId === map.id)
    assert.equal(paidRow.dungeon.checkpoint, 1)
    assert.deepEqual(paidRow.dungeon.chests, [chest.id])
    assert.deepEqual(paid.progression, grantXp(beforeChest.progression, chest.xp))
    assert.equal(paid.gold, beforeChest.gold + goldReward('chest'))
    const chestLoot = paidRow.loot.find(drop => drop.item.id === `loot-${map.id}-${checkpoint.run}-chest-${chest.id}-${heroId}`)
    assert.ok(chestLoot, 'el premio del alijo sigue pendiente y tiene un ID por evento')
    await page.reload()
    await page.locator('#open-saves').click()
    const pendingDownload = page.waitForEvent('download')
    await page.locator('#export-save').click()
    const downloaded = await pendingDownload
    const { readFile } = await import('node:fs/promises')
    const exported = JSON.parse(await readFile(await downloaded.path(), 'utf8'))
    assert.equal(exported.version, SAVE_VERSION)
    assert.deepEqual(exported.profiles, portable(afterChest.profiles))
    assert.deepEqual(exported.dungeons, portable(afterChest.dungeons))
    // Restore into a deliberately empty save to prove this is a portable copy,
    // not cached data left untouched in the same tab.
    await overwriteSave(page, { ...v15, profiles: [] })
    await page.reload()
    await importCopy(exported)
    const restored = await saved(page)
    assert.deepEqual(portable(restored.profiles), exported.profiles)
    assert.deepEqual(portable(restored.dungeons), exported.dungeons)
    await page.reload()
    await openResume()
    await page.keyboard.press('d', { delay: 75 })
    await page.locator('#dungeon-prompt').getByText(/para recoger/).waitFor()
    await page.keyboard.press('e', { delay: 120 })
    await page.locator('#dungeon-prompt').getByText(/Recogido:/).waitFor()
    await page.keyboard.press('e', { delay: 120 })
    await page.keyboard.press('Escape')
    await page.locator('#pause-village').click()
    await page.locator('#confirm-village-return').click()
    await page.locator('#village-screen').waitFor()
    const final = await saved(page)
    const finalHero = final.profiles[0].characters[0]
    const finalRow = final.dungeons.find(row => row.dungeon.mapId === map.id)
    assert.equal(finalRow.dungeon.run, checkpoint.run)
    assert.equal(finalRow.dungeon.checkpoint, 1)
    assert.deepEqual(finalRow.dungeon.cleared, checkpoint.cleared)
    assert.deepEqual(finalRow.dungeon.chests, [chest.id])
    assert.equal(finalHero.gold, paid.gold)
    assert.deepEqual(finalHero.progression, paid.progression)
    assert.deepEqual(finalHero.equipment, paid.equipment)
    assert.ok(finalHero.items.some(item => item.variant === 'sugarblade' && item.upgrade === 2))
    assert.deepEqual(finalHero.items.filter(item => item.id === chestLoot.item.id), [chestLoot.item])
    assert.ok(!finalRow.loot?.some(drop => drop.item.id === chestLoot.item.id))
  }, undefined, false)
})

test('Prehistoria: combate real de nivel 32 a 40 en cinco fases sin cofres, equipo ni repetición', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'prehistoric-progression.html'
    page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () =>
      (await import('/tests/fixtures/prehistoric-progression-probe.mjs')).playPrehistoricProgression())
    assert.equal(result.length, 5, JSON.stringify(result))
    assert.deepEqual(result.map(row => row.enter), [32, 33, 35, 36, 38])
    assert.deepEqual(result.map(row => row.exits[0].level), [33, 35, 36, 38, 40])
    assert.equal(result.reduce((sum, row) => sum + row.xp, 0), 112200)
    for (const row of result) {
      assert.equal(row.outcome, 'victory', row.id)
      assert.deepEqual(row.checkpoints, [0, 1, 2], row.id)
      assert.deepEqual(row.chests, [], row.id)
      assert.equal(row.invalid, 0, row.id)
      assert.deepEqual(row.gates, [0, 1].map(index => ({ index, fits: true, centered: true, closed: true, open: true })), row.id)
      assert.deepEqual(row.exits, row.live, row.id)
    }
    const movement = Object.assign({}, ...result.map(row => row.bossMovement))
    assert.ok(movement['triceratops-elite'] > 35, JSON.stringify(movement))
    assert.ok(result[4].exits.every(p => p.level === 40 && p.xp === 0 && p.points === 16))
    assert.deepEqual(errors, [])
  } finally { await page?.close(); await fixture.close() }
})

test('Prehistoria: el límite de peligro queda por encima de un impacto aliado sin ocultar al jugador', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'prehistoric-visibility.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const { visible, cleared } = await page.evaluate(async () =>
      (await import('/tests/fixtures/prehistoric-visibility-probe.mjs')).inspectPrehistoricThreatContour())
    assert.deepEqual(visible.danger,[255,211,133])
    assert.ok(visible.casing[1] < visible.player[1] / 2 && visible.casing[2] < visible.player[2] / 2, JSON.stringify(visible))
    assert.deepEqual(visible.player,[100,222,215])
    assert.deepEqual(Object.values(cleared),Array.from({ length: 3 },()=>[100,222,215]))
  } finally { await page?.close(); await fixture.close() }
})

test('Prehistoria: las tres maestrías se consiguen en combate completo normalizado', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  const page = await browser.newPage()
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'prehistoric-mastery-probe.html'
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () =>
      (await import('/tests/fixtures/prehistoric-mastery-probe.mjs')).playPrehistoricMasteries())
    assert.equal(result.length, 8)
    for (const run of result) {
      const report = JSON.stringify(run)
      assert.equal(run.phase, 'victory', report)
      assert.equal(run.pass, true, report)
      assert.equal(run.xp, 0, report)
      assert.ok(run.downs.every(downs => downs === 0), report)
      if (run.star === 'prehistoria-habilidad') {
        assert.equal(run.herd, 3, report)
        assert.equal(run.hits, 0, report)
      } else if (run.star === 'prehistoria-cooperacion') {
        assert.equal(run.destroyed, 0, report)
        assert.deepEqual(run.nests, ['nest-1', 'nest-2', 'nest-3'], report)
        assert.equal(run.packIds.filter(id => id.startsWith('nest-')).length, 6, report)
      } else {
        assert.deepEqual(run.triad, ['trial-dimetrodon','trial-triceratops-elite','trial-ankylo'], report)
      }
    }
  } finally {
    await page.close()
    await fixture.close()
  }
})

test('el portátil encuadra la aldea y la pausa, y mantiene fijo Comprar al cambiar de pieza', async () => {
  await scenario(async page => {
    const roles = ['warrior', 'archer', 'mage']
    const sword = (id, index) => ({ id, kind: 'sword', rarity: 'legendary', level: 1,
      affixes: { vitality: index + 1, defense: 1, energy: 1 } })
    const members = roles.map((role, i) => ({
      id: role, name: ['Bruma', 'Nube', 'Río'][i], role, species: ['tiger', 'panda', 'monkey'][i],
      color: '#c4a4fd', progression: { level: 20, xp: 0, points: 38 }, attributes: {},
      equipment: i === 0 ? { weapon: 'espada-fixture' } : {},
      items: i === 0 ? [sword('espada-fixture', 0), ...Array.from({ length: 30 }, (_, j) => sword('mochila-' + j, j % 2))] : [],
      skills: {},
    }))
    const { WORLDS } = await import('../src/content/worlds.ts')
    const victories = Object.fromEntries(Object.values(WORLDS).map(world => [world.victories, world.phases.map(phase => phase.id)]))
    await overwriteSave(page, {
      format: 'wildverse.save', version: 15, arenas: [], calibrations: [[], []],
      profiles: [{ id: 'perfil', name: 'Equipo', characters: members,
        ...victories }],
    })
    await page.reload()
    for (const [control, screen] of [['#open-profiles', '#profiles-screen'], ['#open-saves', '#saves-screen']]) {
      await page.locator(control).click()
      const box = await page.locator(screen).boundingBox()
      assert.ok(box && box.y + box.height <= 769, screen + ' dentro de la pantalla')
      await page.locator(screen + ' [data-home]').click()
    }
    await page.locator('#open-party').click()
    await page.locator('#party-size').selectOption('3')
    for (const [i, role] of roles.entries()) {
      const slot = page.locator('#party-selectors fieldset').nth(i)
      await slot.getByLabel('Personaje').selectOption(role)
      await slot.getByLabel('Dispositivo').selectOption(['keyboard', 'pad-0', 'pad-1'][i])
    }
    const team = await page.locator('#party-screen').boundingBox()
    assert.ok(team && team.y + team.height <= 769, 'equipo dentro de la pantalla')
    await page.locator('#enter-village').click()
    await page.locator('[data-portal=desert]').click()
    await page.locator('#campaign-cards button').last().waitFor()

    const viewports = [{ width: 1366, height: 768 }, { width: 1366, height: 640 }, { width: 1920, height: 1080 }, { width: 1093, height: 614 }]
    const villageViewports = [...viewports, { width: 1280, height: 560 }, { width: 1024, height: 520 }]
    const checkVillage = async () => {
      for (const world of ['forest', 'water', 'desert', 'sweets', 'prehistoric', 'planet']) {
        await page.locator('#campaign-world').selectOption(world)
        await page.locator('#forest-phase').selectOption({ index: 4 })
        const sizes = await page.evaluate(() => {
          const box = selector => {
            const node = document.querySelector(selector)
            const { x, y, right, bottom } = node.getBoundingClientRect()
            return { x, y, right, bottom, scroll: node.scrollHeight - node.clientHeight }
          }
          return { viewport: [innerWidth, innerHeight],
            docScroll: document.documentElement.scrollHeight - innerHeight,
            village: box('#village-screen'), plaza: box('.village-view'),
            campaign: box('.village-ledger fieldset'), heroes: box('#village-party'),
            portalLabels: [...document.querySelectorAll('#village-stations .portal-plate')].map(plate => {
              const { left, right, bottom } = plate.getBoundingClientRect()
              const hit = document.elementFromPoint((left + right) / 2, bottom - 3)
              return hit?.closest('[data-portal]') === plate.closest('[data-portal]')
            }),
            controls: Array.from(document.querySelectorAll('#village-party button'), button => button.getBoundingClientRect().bottom) }
        })
        const why = world + ': ' + JSON.stringify(sizes)
        assert.ok(sizes.docScroll <= 1 && sizes.village.scroll <= 1, why)
        assert.ok(sizes.heroes.x >= sizes.plaza.right - 1 && sizes.heroes.y >= sizes.campaign.bottom - 1, why)
        assert.ok(sizes.heroes.bottom <= sizes.village.bottom + 1 && sizes.controls.every(y => y <= sizes.village.bottom), why)
        assert.ok(sizes.portalLabels.every(Boolean), 'los seis rótulos siguen visibles y accesibles: ' + why)
      }
      await page.locator('#campaign-world').selectOption('desert')
      await page.locator('#forest-phase').selectOption({ index: 0 })
    }

    const frame = async selector => page.locator(selector).evaluate(node => {
      const r = node.getBoundingClientRect()
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: innerWidth, height: innerHeight,
        scroll: node.scrollHeight - node.clientHeight }
    })
    const inside = (r, name) => assert.ok(r.top >= -1 && r.left >= -1 &&
      r.bottom <= r.height + 1 && r.right <= r.width + 1, name + ': ' + JSON.stringify(r))
    const pauseVisible = async () => {
      const rect = await frame('#arena-menu')
      inside(rect, 'menú de pausa')
      assert.ok(rect.scroll <= 1, 'no hay scroll en el menú: ' + JSON.stringify(rect))
      for (const button of await page.locator('#arena-menu .saves-actions button:visible').all()) {
        const name = await button.textContent()
        const box = await button.boundingBox()
        assert.ok(box && box.y >= -1 && box.y + box.height <= rect.height + 1, name)
      }
    }
    const checkMerchant = async viewport => {
      await page.getByRole('button', { name: 'Mercader' }).click()
      const shop = page.locator('#village-shop')
      const listing = shop.locator('#shop-item')
      const commit = shop.locator('#shop-commit')
      await listing.locator('option').nth(5).waitFor({ state: 'attached' })
      await listing.selectOption({ index: 0 })
      const anchor = await commit.boundingBox()
      inside(await frame('#shop-commit'), 'Comprar visible sin desplazar la ventana')
      for (let index = 1; index < 6; index++) {
        await listing.selectOption({ index })
        const box = await commit.boundingBox()
        assert.ok(anchor && box && ['x', 'y', 'width'].every(key => Math.abs(box[key] - anchor[key]) <= .5),
          'posición estable de Comprar: ' + JSON.stringify({ viewport, index, anchor, box }))
      }
      await shop.locator('#close-village-shop').click()
    }
    for (const viewport of villageViewports) {
      await page.setViewportSize(viewport)
      await checkVillage()
    }
    for (const viewport of viewports) {
      await page.setViewportSize(viewport)
      await checkMerchant(viewport)
      inside(await frame('#village-screen'), 'plaza')
      inside(await frame('#enter-dungeon'), 'entrada a la fase')
      inside(await frame('#village-party'), 'controles de los tres héroes')
    }

    await page.setViewportSize(viewports[0])
    await page.locator('#enter-dungeon').click()
    await page.getByText('Listos para explorar', { exact: true }).waitFor()
    await page.keyboard.press('Escape')
    await page.locator('#pause-party-info summary').click()
    const checkInventory = async () => {
      await page.locator('#pause-inventory').click()
      const inventory = page.locator('#inventory-dialog')
      await inventory.locator('#inventory-participant').selectOption('warrior')
      await inventory.getByText('Mochila · 30/30').waitFor()
      await inventory.locator('#inventory-grid button').first().click()
      const comparison = inventory.locator('#inventory-comparison')
      assert.equal(await inventory.getByRole('table').isHidden(), true)
      assert.ok(await comparison.evaluate(node => node.scrollHeight - node.clientHeight <= 1))
      await inventory.locator('.inventory-more > summary').click()
      await inventory.getByRole('table').waitFor()
      const fit = await frame('#inventory-dialog')
      inside(fit, 'inventario desde pausa')
      assert.ok(fit.scroll <= 1, 'el inventario no desplaza la pantalla: ' + JSON.stringify(fit))
      for (const control of ['#inventory-close', '#inventory-participant', '#inventory-slots button:last-child',
        '#inventory-order', '#inventory-grid button:last-child', '#inventory-action', '#inventory-favorite',
        '#inventory-recipient', '#inventory-send', '#inventory-status']) {
        const rect = await inventory.locator(control).evaluate(el => {
          const r = el.getBoundingClientRect()
          const clip = el.closest('.inventory-equipment, .inventory-bag, .inventory-detail')?.getBoundingClientRect()
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: innerWidth, height: innerHeight,
            clipped: !!clip && (r.top < clip.top || r.bottom > clip.bottom) }
        })
        inside(rect, control)
        assert.ok(!rect.clipped, control + ' no debe quedar tapado')
      }
      await comparison.focus()
      await page.keyboard.press('End')
      await page.waitForFunction(() => {
        const el = document.getElementById('inventory-comparison')
        return el.scrollHeight - el.clientHeight - el.scrollTop <= 2
      })
      await inventory.locator('#inventory-close').click()
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'pause-inventory')
    }
    for (const viewport of viewports) {
      await page.setViewportSize(viewport)
      await pauseVisible()
      await checkInventory()
      await page.locator('#pause-fullscreen').click()
      await page.waitForFunction(() => !!document.fullscreenElement)
      await pauseVisible()
      await checkInventory()
      await page.locator('#pause-fullscreen').click()
      await page.waitForFunction(() => !document.fullscreenElement)
    }
    await page.locator('#pause-audio').click()
    inside(await frame('#audio-settings'), 'audio desde pausa')
    await page.getByRole('button', { name: 'Cerrar sonido' }).click()
    await page.locator('#pause-diagnostics').click()
    inside(await frame('#diagnostics'), 'mandos desde pausa')
    await page.keyboard.press('Escape')
    await page.locator('#pause-continue').click()
    assert.equal(await page.locator('#arena-menu').isVisible(), false)
  }, undefined, false)
})


test('los tres jefes del Desierto persiguen al activarse, respetan muros y fijan sus avisos', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'desert-mobile.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const cases = await page.evaluate(async () =>
      (await import('/tests/fixtures/transversal-091-probe.mjs')).exerciseMobileDesertBosses())
    assert.equal(cases.length, 6)
    for (const trial of cases) {
      const label = JSON.stringify(trial)
      assert.ok(trial.dormant, label)
      assert.equal(trial.invalid, 0, label)
      assert.ok(trial.warningDrift < 1, label)
      assert.ok(trial.contactDrift < 1, label)
      assert.ok(trial.heroSeparation > 55, label)
      assert.ok(trial.restoredDistance < 1, label)
      assert.equal(trial.restoredLife, .5, label)
      if (trial.blocked) assert.equal(trial.seen, false, label)
      else { assert.ok(trial.moved > 55, label); assert.ok(trial.seen, label) }
    }
  } finally { await page?.close(); await fixture.close() }
})


test('el arte propio del Faraón conserva 24 celdas, poses distintas y margen de ataque', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'pharaoh-art.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () => {
      const { pharaohSheet } = await import('/src/graphics/pharaoh-art.ts')
      const canvas = pharaohSheet(), ctx = canvas.getContext('2d')
      const hashes = [], margins = [], counts = []
      for (let pose=0;pose<4;pose++) for (let i=0;i<6;i++) {
        const { data } = ctx.getImageData(i*224,pose*224,224,224)
        let hash=2166136261, margin=224, count=0
        for(let y=0;y<224;y++) for(let x=0;x<224;x++) {
          const p=(y*224+x)*4
          for(let k=0;k<4;k++) hash=Math.imul(hash^data[p+k],16777619)
          if(data[p+3]>16){count++;margin=Math.min(margin,x,y,223-x,223-y)}
        }
        hashes.push(hash);margins.push(margin);counts.push(count)
      }
      return { width:canvas.width,height:canvas.height,hashes,margins,counts }
    })
    assert.deepEqual([result.width,result.height],[1344,896])
    assert.ok(result.counts.every(count=>count>1000),JSON.stringify(result))
    assert.ok(result.margins.slice(0,18).every(m=>m>0),JSON.stringify(result))
    for (const pose of [1,2,3]) assert.ok(new Set(result.hashes.slice(pose*6,pose*6+6)).size>=4,JSON.stringify(result))
  } finally { await page?.close(); await fixture.close() }
})

test('Dulces: escala de reposo y ataque coherente, tanque mayor y dos chocolates diferenciados',async()=>{
  const {createServer}=await import('vite')
  const fixture=await createServer({server:{host:'127.0.0.1',port:0}})
  let page
  try{
    await fixture.listen()
    const blank=fixture.resolvedUrls.local[0]+'candy-proportions.html'
    page=await browser.newPage()
    await page.route(blank,route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    await page.goto(blank)
    const cases=await page.evaluate(async()=>(await import('/tests/fixtures/candy-golem-visual.mjs')).inspectCandyProportions())
    assert.equal(cases.length,7)
    for(const entry of cases){
      const label=JSON.stringify(entry), [idle,move,hurt,attack,death]=entry.poses
      assert.ok(entry.poses.every(p=>p.drawn&&p.bodyHeight>0),label)
      for(const pose of [move,hurt,attack,death])
        assert.ok(pose.bodyHeight/idle.bodyHeight>.72&&pose.bodyHeight/idle.bodyHeight<1.35,label)
      if(entry.id==='gominola')assert.equal(idle.display,96,label)
      if(entry.id==='unicornio-malvado')assert.equal(idle.display,116,label)
      if(entry.id==='rey-pesadillas-dulces')assert.equal(idle.display,240,label)
    }
    const dark=cases.find(v=>v.id==='golem-chocolate'),white=cases.find(v=>v.id==='golem-caramelizado')
    for(let i=0;i<5;i++){
      assert.ok(dark.poses[i].texture.endsWith('-dark-chocolate'))
      assert.ok(white.poses[i].texture.endsWith('-white-chocolate'))
      assert.ok(white.poses[i].light-dark.poses[i].light>35)
    }
  }finally{await page?.close();await fixture.close()}
})

test('Dulces: los tres jefes se mueven al activarse, no atraviesan paredes y fijan avisos',async()=>{
  const {createServer}=await import('vite')
  const fixture=await createServer({server:{host:'127.0.0.1',port:0}})
  let page
  try{
    await fixture.listen()
    const blank=fixture.resolvedUrls.local[0]+'candy-mobile.html'
    page=await browser.newPage()
    await page.route(blank,route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    await page.goto(blank)
    const cases=await page.evaluate(async()=>(await import('/tests/fixtures/transversal-091-probe.mjs')).exerciseMobileCandyBosses())
    assert.equal(cases.length,6)
    for(const trial of cases){
      const label=JSON.stringify(trial)
      assert.ok(trial.dormant,label)
      assert.equal(trial.invalid,0,label)
      assert.ok(trial.warningDrift<1,label)
      assert.ok(trial.contactDrift<1&&trial.reloadDrift<1&&trial.health===.5,label)
      if(trial.blocked)assert.equal(trial.seen,false,label)
      else{assert.ok(trial.moved>55,label);assert.ok(trial.seen,label)}
    }
  }finally{await page?.close();await fixture.close()}
})

test('Dulces: maestría del Rey móvil sin recibir golpes y con recompensa persistente', async () => {
  const { execFile } = await import('node:child_process')
  const { promisify } = await import('node:util')
  const { stdout } = await promisify(execFile)(process.execPath, ['scripts/validate-candy-mastery.mjs'],
    { timeout: 90000, maxBuffer: 2 * 1024 * 1024 })
  assert.match(stdout, /"passed": true/)
})

test('Agua: las 192 celdas conservan dimensiones y las reparadas tienen margen y silueta',async()=>{
  const {createServer}=await import('vite')
  const fixture=await createServer({server:{host:'127.0.0.1',port:0}})
  let page
  try{
    await fixture.listen()
    const blank=fixture.resolvedUrls.local[0]+'water-quality.html'
    page=await browser.newPage()
    await page.route(blank,route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    await page.goto(blank)
    const result=await page.evaluate(async()=>{
      const {repairWaterSheet,waterRepairFrames}=await import('/src/graphics/water-enemy-quality.ts')
      const manifest=await fetch('/art/enemies/water/manifest.json').then(r=>r.json())
      const rows=[]
      for(const [id,sheet] of Object.entries(manifest.enemies)){
        const w=sheet.frameWidth,h=sheet.frameHeight
        const src=await createImageBitmap(await fetch('/art/enemies/water/'+sheet.image).then(r=>r.blob()))
        const original=document.createElement('canvas');original.width=src.width;original.height=src.height
        const ctx=original.getContext('2d',{willReadFrequently:true});ctx.drawImage(src,0,0)
        const repaired=repairWaterSheet(id,src,w,h)??original, out=repaired.getContext('2d')
        const frames=[]
        for(let i=0;i<24;i++){
          const x=i%6*w,y=Math.floor(i/6)*h
          const a=ctx.getImageData(x,y,w,h).data,b=out.getImageData(x,y,w,h).data
          let count=0,margin=w,changed=false
          for(let py=0;py<h;py++)for(let px=0;px<w;px++){
            const p=(py*w+px)*4
            if(b[p+3]>0){count++;margin=Math.min(margin,px,py,w-1-px,h-1-py)}
            if(!changed)for(let k=0;k<4;k++)if(a[p+k]!==b[p+k]){changed=true;break}
          }
          frames.push({i,count,margin,changed,repair:waterRepairFrames(id).includes(i)})
        }
        rows.push({id,w,h,width:repaired.width,height:repaired.height,frames})
        src.close()
      }
      return rows
    })
    assert.equal(result.length,8)
    for(const row of result){
      assert.deepEqual([row.width,row.height],[row.w*6,row.h*4])
      assert.equal(row.frames.length,24)
      for(const frame of row.frames){
        assert.ok(frame.count>200,JSON.stringify({id:row.id,frame}))
        if(frame.repair)assert.ok(frame.margin>=2,JSON.stringify({id:row.id,frame}))
        else assert.equal(frame.changed,false,JSON.stringify({id:row.id,frame}))
      }
    }
  }finally{await page?.close();await fixture.close()}
})


test('Agua: los tres jefes se desplazan tras activarse, respetan muros y fijan el aviso',async()=>{
  const {createServer}=await import('vite')
  const fixture=await createServer({server:{host:'127.0.0.1',port:0}})
  let page
  try{
    await fixture.listen()
    const blank=fixture.resolvedUrls.local[0]+'water-mobile.html'
    page=await browser.newPage()
    await page.route(blank,route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    await page.goto(blank)
    const cases=await page.evaluate(async()=>(await import('/tests/fixtures/transversal-091-probe.mjs')).exerciseMobileWaterBosses())
    assert.equal(cases.length,6)
    for(const trial of cases){
      const label=JSON.stringify(trial)
      assert.ok(trial.dormant,label)
      assert.equal(trial.invalid,0,label)
      assert.ok(trial.warningDrift<1,label)
      if(trial.blocked)assert.equal(trial.seen,false,label)
      else{assert.ok(trial.moved>35,label);assert.ok(trial.seen,label)}
    }
  }finally{await page?.close();await fixture.close()}
})

test('Agua: la embestida daña al alcanzar al jugador, no toda la trayectoria de golpe',async()=>{
  const {createServer}=await import('vite')
  const fixture=await createServer({server:{host:'127.0.0.1',port:0}})
  let page
  try{
    await fixture.listen()
    const blank=fixture.resolvedUrls.local[0]+'water-charge-contact.html'
    page=await browser.newPage()
    await page.route(blank,route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    await page.goto(blank)
    const rows=await page.evaluate(async()=>(await import('/tests/fixtures/transversal-091-probe.mjs')).exerciseWaterChargeContact())
    assert.equal(rows.length,2)
    for(const row of rows){
      const label=JSON.stringify(row)
      assert.equal(row.premature,false,label)
      assert.equal(row.contact,true,label)
      assert.ok(row.damage>0,label)
    }
  }finally{await page?.close();await fixture.close()}
})

test('los jefes de Prehistoria persiguen sin atravesar muros, fijan avisos y conservan posición', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'prehistoric-mobility.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const cases = await page.evaluate(async () =>
      (await import('/tests/fixtures/prehistoric-mobility-probe.mjs')).exercisePrehistoricMobility())
    assert.equal(cases.length, 6)
    for (const result of cases) {
      const label = JSON.stringify(result)
      assert.ok(result.dormant && result.invalid === 0 && result.drift < 1, label)
      assert.ok(result.contactDrift < 1 && result.reloaded < 1 && result.life === .5, label)
      if (result.wall) assert.equal(result.seen, false, label)
      else assert.ok(result.moved > 55 && result.seen, label)
    }
  } finally { await page?.close(); await fixture.close() }
})


test('Desierto y Agua conservan tamaño y orientación al desintegrar los enemigos derrotados',async()=>{
  const {createServer}=await import('vite')
  const fixture=await createServer({server:{host:'127.0.0.1',port:0}})
  let page
  try{
    await fixture.listen()
    const blank=fixture.resolvedUrls.local[0]+'enemy-defeat.html'
    page=await browser.newPage()
    await page.route(blank,route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    await page.goto(blank)
    for(const world of ['desert','water']){
      const {checks,textureKeys}=await page.evaluate(async w=>(await import('/tests/fixtures/enemy-defeat-probe.mjs')).defeatProbe(w),world)
      assert.equal(checks.length,8)
      assert.equal(checks.filter(c=>c.transformed).length,world==='desert'?8:6)
      assert.equal(textureKeys.filter(k=>k.startsWith(world+'-enemy-')).length,8)
      for(const row of checks){
        assert.deepEqual(row.indices,[18,18,19,19,20,20,21,21,22,22,23,23])
        if(!row.transformed)continue
        // Pharaoh's approved defeat cells are baked into the PNG; the other repairs still use Canvas.
        assert.equal(row.isCanvas,row.id!=='eternal-pharaoh',row.id)
        assert.ok(row.frames.every(f=>f.area>200&&f.margin>=2),JSON.stringify(row))
        assert.equal(row.frames[0].area,row.frames[0].retained)
        assert.ok(row.frames[2].retained<row.frames[1].retained,JSON.stringify(row))
        assert.ok(row.frames[2].retained>row.frames[3].retained,JSON.stringify(row))
        assert.ok(row.frames[4].retained<=row.frames[3].retained,JSON.stringify(row))
        assert.ok(row.frames[5].retained<row.frames[2].retained,JSON.stringify(row))
        assert.ok(row.frames[5].area<row.frames[0].area*.75,JSON.stringify(row))
      }
    }
  }finally{await page?.close();await fixture.close()}
})

test('Espacio se abre desde la aldea, arranca en Pages y conserva el punto de guardado', async()=>{
  const [{WORLDS},{parseSave}]=await Promise.all([import('../src/content/worlds.ts'),import('../src/persistence/schema.ts')])
  await scenario(async page=>{
    await page.locator('#open-profiles').click()
    await createProfile(page,'Pionera')
    await createCharacter(page,'Vega','tiger','warrior')
    const data=await saved(page)
    for(const world of Object.values(WORLDS).slice(0,5))data.profiles[0][world.victories]=world.phases.map(p=>p.id)
    data.profiles[0].characters[0].progression={level:40,xp:0,points:78}
    // Verifies migration from the preceding public format before visiting the new world.
    data.version=15
    await overwriteSave(page,data)
    await page.reload()
    await page.locator('#open-party').click()
    await page.locator('#party-size').selectOption('1')
    await page.locator('#party-selectors fieldset').first().getByLabel('Perfil').selectOption({label:'Pionera'})
    await page.locator('#enter-village').click()
    await page.locator('#village-screen').waitFor()
    const planet=page.locator('[data-portal=planet]')
    assert.equal(await planet.getAttribute('data-state'),'open')
    await planet.click()
    assert.equal(await page.locator('#campaign-cards button').count(),5)
    assert.equal(await page.locator('#forest-difficulty option').count(),4)
    await page.getByRole('button',{name:/Portal a Espacio · Entrar en fase/}).click()
    await page.getByText('Listos para explorar',{exact:true}).waitFor()
    const audio = Promise.all(['warning','impact'].map(cue => page.waitForResponse(response =>
      new URL(response.url()).pathname.endsWith('/sfx/planet-pulse-shot-' + cue + '.ogg') && response.ok(),
      {timeout: 15000})))
    await page.keyboard.down('KeyD');await page.waitForTimeout(1000);await page.keyboard.up('KeyD')
    await audio
    await page.keyboard.press('Escape')
    await page.locator('#pause-village').click()
    await page.locator('#confirm-village-return').click()
    await page.locator('#village-screen').waitFor()
    const stored=await saved(page)
    const parsed=parseSave(stored)
    assert.ok(parsed)
    assert.equal(parsed.version,16)
    assert.ok(parsed.dungeons?.some(checkpoint=>checkpoint.dungeon.mapId==='planeta-fase-1'))
    await page.getByRole('button',{name:/Portal a Espacio · Continuar/}).click()
    await page.getByText('Listos para explorar',{exact:true}).waitFor()
  },undefined,false)
})

test('Espacio vuelve a la aldea veinte veces sin dejar lienzos ni listeners de escena', async()=>{
  const [{WORLDS},{PLANET_PHASES}]=await Promise.all([import('../src/content/worlds.ts'),import('../src/content/planet/catalog.ts')])
  await scenario(async page=>{
    await page.locator('#open-profiles').click()
    await createProfile(page,'Exploradora')
    await createCharacter(page,'Nova','panda','mage')
    const data=await saved(page)
    for(const world of Object.values(WORLDS))data.profiles[0][world.victories]=world.phases.map(p=>p.id)
    data.profiles[0].characters[0].progression={level:45,xp:0,points:88}
    await overwriteSave(page,data)
    await page.reload()
    await page.locator('#open-party').click()
    await page.locator('#party-size').selectOption('1')
    await page.locator('#party-selectors fieldset').first().getByLabel('Perfil').selectOption({label:'Exploradora'})
    await page.locator('#enter-village').click()
    await page.locator('#village-screen').waitFor()
    await page.locator('[data-portal=planet]').click()
    const cdp=await page.context().newCDPSession(page)
    const sample=async()=>{
      await cdp.send('HeapProfiler.collectGarbage')
      const heap=await cdp.send('Runtime.getHeapUsage')
      const dom=await cdp.send('Memory.getDOMCounters')
      return {heap:Math.round(heap.usedSize/10485.76)/100,embedder:Math.round((heap.embedderHeapUsedSize??0)/10485.76)/100,
        documents:dom.documents,listeners:dom.jsEventListeners,nodes:dom.nodes}
    }
    const rows=[await sample()]
    for(let i=0;i<20;i++){
      await page.locator('#forest-phase').selectOption(PLANET_PHASES[i%5].id)
      await page.locator('#enter-dungeon').click()
      await page.getByText('Listos para explorar',{exact:true}).waitFor()
      await page.keyboard.press('Escape')
      await page.locator('#pause-village').click()
      await page.locator('#confirm-village-return').click()
      await page.locator('#village-screen').waitFor()
      assert.equal(await page.locator('#game canvas').count(),0)
      if((i+1)%5===0)rows.push(await sample())
    }
    console.log('Espacio: ciclos 0, 5, 10, 15, 20 tras GC',JSON.stringify(rows))
    assert.ok(rows.at(-1).documents<=rows[1].documents+1)
    assert.ok(rows.at(-1).listeners<=rows[1].listeners+8)
    await cdp.detach()
  },undefined,false)
})

test('Espacio: un brazo del cruce imperial recortado al origen no alcanza a todo el grupo', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    page = await browser.newPage()
    const blank = fixture.resolvedUrls.local[0] + 'emperor-cross.html'
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () => {
      const { dungeonMap } = await import('/src/content/maps/index.ts')
      const { dungeonWalls } = await import('/src/domain/dungeon.ts')
      const { dungeonCollision } = await import('/src/domain/map-geometry.ts')
      const { planetLane, planetContains } = await import('/src/game/planet-cues.ts')
      const { PLANET_DESIGN } = await import('/src/content/planet/catalog.ts')
      const map = dungeonMap('planeta-fase-5')
      const collision = dungeonCollision(map.geometry, dungeonWalls(map))
      const { radiusOrHalfWidth: width, reach } = PLANET_DESIGN.patterns['emperor-cross']
      const lane = p => planetLane(p, { x: p.x + reach / 2, y: p.y }, width, collision)
      const blocked = lane({ x: 3360, y: 1490 })
      const open = lane({ x: 3264, y: 1344 })
      return {
        clipped: blocked.from.x === blocked.to.x,
        remote: planetContains({ x: 3530, y: 1565 }, blocked, collision),
        edge: planetContains({ x: 3290, y: 1344 + width }, open, collision),
        outside: planetContains({ x: 3290, y: 1345 + width }, open, collision),
      }
    })
    assert.deepEqual(result, { clipped: true, remote: false, edge: true, outside: false })
  } finally { await page?.close(); await fixture.close() }
})

test('Familia: rescate, comparación con cruceta y segundo mando recuperado al volver a entrar', async () => {
  await scenario(async page => {
    const data = await saved(page)
    const characters = ['warrior', 'archer', 'mage'].map((role, i) => ({
      id: role, name: ['Brasa', 'Viento', 'Nube'][i], role, species: ['tiger', 'monkey', 'panda'][i],
      color: ['#8efabc', '#91bdff', '#ffd799'][i], progression: { level: 43, xp: 0, points: 84 },
      attributes: {}, equipment: {}, skills: {},
    }))
    const sword = (id, variant) => ({ id, variant, level: 40, rarity: 'legendary', kind: 'sword',
      affixes: { luck: 4, vitality: 3, defense: 2 } })
    characters[0].items = [sword('espada', 'ion-edge'), sword('anterior', 'solar-sword'),
      { id: 'casco', kind: 'helmet', level: 40, set: 'astral-aegis', rarity: 'rare', affixes: { luck: 1, power: 1 } }]
    characters[0].equipment.weapon = 'anterior'
    data.profiles = [{ id: 'prueba', name: 'Familia', characters }]
    const dungeon = startDungeon(dungeonMap('bosque-fase-1'), 3, 'rescate')
    dungeon.players[1].life = 0
    dungeon.players[0].x += 8
    dungeon.players[2].x -= 40
    data.dungeons = [{ characters: characters.map(p => p.id), dungeon }]
    await overwriteSave(page, data)
    await page.reload()
    await page.locator('#resume-dungeon').click()
    for (const [i, device] of ['keyboard', 'pad-0', 'pad-1'].entries()) {
      await page.locator('#party-selectors fieldset').nth(i).getByLabel('Dispositivo').selectOption(device)
    }
    await page.locator('#enter-village').click()
    await page.locator('#enter-dungeon').click()
    const ready = page.getByText('Listos para explorar', { exact: true })
    await ready.waitFor()
    await page.keyboard.press('j', { delay: 120 })
    const fallen = page.locator('#party [data-player="2"]')
    await fallen.getByText(/J1, mantén E sin moverte/).waitFor()
    await page.keyboard.down('e')
    await fallen.getByText(/Resurrección/).waitFor()
    await page.waitForFunction(() => document.querySelector('#player-2-life').value > 0)
    await page.keyboard.up('e')
    assert.doesNotMatch(await fallen.innerText(), /Caído/)
    await page.keyboard.press('Escape')
    await page.setViewportSize({width:1366,height:640})
    await page.locator('#pause-inventory').click()
    const item = page.locator('#inventory-grid [data-item=espada]')
    const comparison = page.locator('#inventory-comparison')
    await page.locator('#inventory-grid [data-item=casco]').focus()
    await comparison.getByText('◆ Égida astral 0/5 → 1/5').waitFor()
    assert.ok(await comparison.locator('.inventory-deltas .gain').count())
    await item.focus()
    for (const label of ['Ganas el efecto de Filo de iones', 'Pierdes el efecto de Espada solar']) {
      assert.ok(await comparison.getByText(label).evaluate(node => node.getBoundingClientRect().bottom <=
        node.closest('#inventory-comparison').getBoundingClientRect().bottom))
    }
    await pressPad(page, 0, 15)
    assert.equal(await page.evaluate(() => document.activeElement.id), 'inventory-comparison')
    assert.ok(await comparison.evaluate(node => node.scrollHeight - node.clientHeight <= 1))
    await pressPad(page, 0, 13)
    const details = comparison.locator('.inventory-more > summary')
    assert.ok(await details.evaluate(node => document.activeElement === node))
    await pressPad(page, 0, 0)
    await comparison.getByRole('table').waitFor()
    assert.ok(await comparison.evaluate(() => document.documentElement.scrollTop === 0))
    await page.keyboard.press('ArrowLeft')
    assert.ok(await item.evaluate(node => document.activeElement === node))
    await page.keyboard.press('Escape')
    await page.locator('#pause-continue').click()
    await page.evaluate(() => { window.devices[1].connected = false })
    const notice = page.locator('#pad-recovery')
    await notice.getByText(/desconectado el mando de Nube/).waitFor()
    await page.evaluate(() => { window.devices[2] = { ...window.devices[1], index: 2, connected: true } })
    await page.waitForTimeout(150)
    await pressPad(page, 2, 0)
    await notice.getByText(/Mando recuperado/).waitFor()
    await page.locator('#pause-continue').click()
    await page.keyboard.press('Escape')
    await page.locator('#pause-village').click()
    await page.locator('#confirm-village-return').click()
    await page.locator('#enter-dungeon').click()
    await ready.waitFor()
    assert.ok(await page.locator('#arena-menu').isHidden())
    const mana = await page.locator('#player-3-mana').evaluate(el => el.value)
    await setButton(page, 2, 1, true)
    await page.waitForFunction(before => document.querySelector('#player-3-mana').value < before, mana)
    await setButton(page, 2, 1, false)
    assert.ok(await page.locator('#player-2-mana').evaluate(el => el.value === el.max))
  }, undefined, false)
})

test('los héroes conservan cuerpo al parar y el Faraón se dibuja durante el aviso aunque falle un recurso', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'actor-visibility.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const run = (map, boss = false) => page.evaluate(async ([id, atBoss]) =>
      (await import('/tests/fixtures/des-visibility-probe.mjs')).inspectActorVisibility(id, atBoss), [map, boss])
    const check = ({ ready, idle }) => {
      for (const heroes of [ready, idle]) {
        assert.equal(heroes.length, 3)
        assert.ok(heroes.every(h => h.pose === 'idle' && h.visible && h.pixels > 100), JSON.stringify(heroes))
      }
    }
    for (const world of ['bosque', 'agua', 'desierto', 'dulces', 'prehistoria', 'planeta']) {
      const { ready, idle } = await run(world + '-fase-1')
      check({ ready, idle })
      assert.ok(idle.every(h => h.key.startsWith('wildverse-art-')), JSON.stringify(idle))
    }
    const normal = await run('desierto-fase-5', true)
    assert.equal(normal.boss.name, 'Faraón eterno')
    assert.ok(normal.boss.appearance.visible && normal.boss.appearance.pixels > 1000)
    assert.equal(normal.boss.appearance.canvas, false, 'el atlas principal debe proceder del PNG')
    await page.route(/\/art\/characters\/species\/(?:tiger|monkey|panda)\/idle-(?:east|west)\.png$/, route => route.abort())
    check(await run('desierto-fase-1'))
    await page.route('**/art/enemies/desert/eternal-pharaoh.png', route => route.abort())
    const recovered = await run('desierto-fase-5', true)
    assert.ok(recovered.boss.appearance.visible && recovered.boss.appearance.pixels > 1000)
    assert.equal(recovered.boss.appearance.canvas, true, 'el PNG inaccesible activa el respaldo')
  } finally { await page?.close(); await fixture.close() }
})

test('Dulces mantiene el suelo visible y las demás mazmorras dibujan un respaldo si falla el lienzo', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'terrain-visibility.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const inspect = (map, fault = false) => page.evaluate(async ([id, inject]) =>
      (await import('/tests/fixtures/terrain-visibility-probe.mjs')).inspectTerrain(id, inject), [map, fault])
    for (let phase=1;phase<=5;phase++) {
      const row = await inspect('dulces-fase-' + phase)
      assert.ok(row.coverage > .98 && row.colors > 100 && row.chunks > 0, JSON.stringify(row))
      assert.equal(row.fallback,0)
      assert.equal(row.direct > 0,phase===2)
    }
    for (const route of ['dulces-fase-2','dulces-fase-2-heroic']) {
      const licorice = await inspect(route,true)
      assert.ok(licorice.coverage > .98 && licorice.colors > 100 && licorice.direct > 0, route+' '+JSON.stringify(licorice))
    }
    for (const world of ['bosque','agua','desierto','dulces','prehistoria']) {
      const fallback = await inspect(world+'-fase-1',true)
      assert.ok(fallback.coverage > .98 && fallback.fallback > 0, world+' '+JSON.stringify(fallback))
    }
    const missingAtlas = /\/licorice-wood[^/]*\.png(?:\?|$)/
    await page.route(missingAtlas, route => route.abort())
    const plainLicorice = await inspect('dulces-fase-2', true)
    assert.ok(plainLicorice.coverage > .98 && plainLicorice.chunks > 0, JSON.stringify(plainLicorice))
    assert.equal(plainLicorice.direct,0)
  } finally { await page?.close(); await fixture.close() }
})

test('la flecha busca patrullas obligatorias en los seis mundos y se retira al entrar en combate', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'patrol-guide.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const inspect = (id, fight = false) => page.evaluate(async ([id, fight]) =>
      (await import('/tests/fixtures/patrol-guide-probe.mjs')).inspectPatrolGuide(id,fight), [id,fight])
    let pulsed = false
    for (const world of ['bosque','agua','desierto','dulces','prehistoria','planeta']) {
      const row = await inspect(world+'-fase-1',world==='bosque')
      assert.ok(row.ready && row.legal, world + ' ' + JSON.stringify(row))
      pulsed ||= row.a !== row.b
      if (world==='bosque') assert.ok(row.active > 0 && row.hiddenInFight && row.hiddenAfter, JSON.stringify(row))
    }
    assert.ok(pulsed)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const still = await inspect('bosque-fase-1')
    assert.ok(still.ready && still.a === .92 && still.b === .92, JSON.stringify(still))
  } finally { await page?.close(); await fixture.close() }
})

test('Espacio conserva suelo, patrullas y combate cuando fallan recursos gráficos', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'planet-art-fallback.html'
    page = await browser.newPage()
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    const blocked = new Set()
    await page.route(/\/art\/planet\/(?:environment-placements\.json|assets\/(?:landing\/atlas\.png|alien-grunt\/clips\.json))(?:\?|$)/, route => {
      blocked.add(new URL(route.request().url()).pathname)
      return route.abort()
    })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(blank)
    const result = await page.evaluate(async () => {
      const { inspectTerrain } = await import('/tests/fixtures/terrain-visibility-probe.mjs')
      const { exerciseDungeon } = await import('/tests/fixtures/dungeon-probe.mjs')
      const terrain = await inspectTerrain('planeta-fase-1')
      const roles = ['warrior','archer','mage']
      const members = roles.map(role => ({id:role,name:role,role,species:'panda',color:'#67edbc',
        skills:{},attributes:{vitality:26,strength:22,power:22,defense:10},equipment:{},progression:{level:40,xp:0,points:0}}))
      const fight = await exerciseDungeon(roles,{mapId:'planeta-fase-1',normal:true,characters:members,chests:true})
      return { terrain, phase:fight.phase, invalid:fight.invalid, chests:fight.snapshot.chests.length, packs:fight.packs.length }
    })
    assert.equal(blocked.size, 3)
    assert.deepEqual(errors, [])
    assert.ok(result.terrain.coverage > .98, JSON.stringify(result))
    assert.equal(result.phase, 'victory')
    assert.equal(result.invalid,0)
    assert.equal(result.chests,2)
    assert.ok(result.packs >= 3)
  } finally { await page?.close(); await fixture.close() }
})

test('Espacio: campaña completa de nivel 40 a 50 y guardado coherente sin cofres', async () => {
  const {createServer}=await import('vite')
  const fixture=await createServer({server:{host:'127.0.0.1',port:0}})
  let page
  try {
    await fixture.listen()
    const blank=fixture.resolvedUrls.local[0]+'planet-progression.html'
    page=await browser.newPage()
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    await page.route(blank,route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    await page.goto(blank)
    const rows = await page.evaluate(async () =>
      (await import('/tests/fixtures/planet-progression-probe.mjs')).playPlanetProgression())
    assert.equal(rows.length,5,JSON.stringify(rows))
    for (const row of rows) {
      assert.equal(row.outcome,'victory',JSON.stringify(row))
      assert.deepEqual(row.checkpoints,[0,1,2],row.id)
      assert.deepEqual(row.chests,[],row.id)
      assert.equal(row.invalid,0,row.id)
      assert.deepEqual(row.exits,row.live,row.id)
      assert.deepEqual(row.gates,[0,1].map(index=>({index,fits:true,centered:true,closed:true,open:true})),row.id)
    }
    assert.equal(rows.reduce((sum,row)=>sum+row.xp,0),237000)
    assert.ok(rows.at(-1).exits.every(p=>p.level===50))
    assert.ok(rows.slice(2).every(p=>p.tells.length>=3))
    assert.deepEqual(errors,[])
  } finally { await page?.close(); await fixture.close() }
})

test('los ataques usan efectos distintos de duración finita sin alterar impactos',async()=>{
  const {createServer}=await import('vite')
  const fixture=await createServer({server:{host:'127.0.0.1',port:0}})
  let page
  try {
    await fixture.listen()
    const blank=fixture.resolvedUrls.local[0]+'combat-magic.html'
    page=await browser.newPage()
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    await page.route(blank,route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    await page.goto(blank)
    const cases=[['warrior','steel-whirlwind'],['warrior','piercing-thrust'],['warrior','shockwave'],
      ['warrior','devastating-leap'],['archer','arrow-rain'],['archer','root-trap'],['archer','explosive-arrows'],
      ['mage','ice-nova'],['mage','chain-lightning'],['mage','elemental-blast'],['summoner','ghost-orb'],['summoner','summon-wolves']]
    const read=async list=>page.evaluate(async cases=>{
      const {inspectMagic}=await import('/tests/fixtures/combat-magic-probe.mjs')
      const rows=[]
      for(const [role,id] of cases)rows.push({id,...await inspectMagic(role,id)})
      return rows
    },list)
    const rows=await read(cases)
    for(const row of rows){
      const detail=JSON.stringify(row)
      assert.ok(row.seen.some(([name,commands,depth])=>name.includes(row.id)&&commands>15&&depth<6),detail)
      assert.equal(row.expiry,0,detail)
      if(row.id==='summon-wolves')assert.equal(row.summons,2,detail)
      else assert.ok(row.damage.some(x=>x>0),detail)
    }
    await page.emulateMedia({reducedMotion:'reduce'})
    const reduced=await read([['mage','ice-nova']])
    const regular=rows.find(row=>row.id==='ice-nova')
    assert.deepEqual(reduced[0].damage,regular.damage)
    assert.equal(reduced[0].spent,regular.spent)
    assert.ok(reduced[0].seen[0][1]<regular.seen[0][1])
    assert.deepEqual(errors,[])
  } finally { await page?.close(); await fixture.close() }
})

test('El decorado conserva opacidad al pasar por detrás en Dulces, Prehistoria y Oasis', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  const page = await browser.newPage()
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'scenery-opacity.html'
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const cases = await page.evaluate(async () => {
      const { exerciseDungeon } = await import('/tests/fixtures/dungeon-probe.mjs')
      const { CANDY_PHASES } = await import('/src/content/candy/catalog.ts')
      const { PREHISTORIC_PHASES } = await import('/src/content/prehistoric/catalog.ts')
      const rows = []
      for (const id of [...CANDY_PHASES, ...PREHISTORIC_PHASES].map(p => p.id).concat('desierto-fase-2')) {
        const inspectScenery = scene => {
          const images = scene.children.list.filter(node => node.type === 'Image' && node.depth > 3.19 &&
            (/^(candy|prehistoric)-scenery:/.test(node.name) || id === 'desierto-fase-2' && node.frame.name === 'obelisk-blue'))
          const camera = scene.cameras.main
          const hero = scene.players[0].position
          const observed = []
          for (const prop of images) {
            for (const y of [prop.y + 26, prop.y - Math.max(2, prop.displayHeight * prop.originY / 2)]) {
              hero.set(prop.x, y)
              scene.dungeon.camera(scene.players, 16, true)
              camera.preRender()
              scene.dungeon.camera(scene.players, 16)
              observed.push(prop.alpha === 1 && prop.visible)
            }
          }
          return { id, count: images.length, opaque: observed.every(Boolean) }
        }
        rows.push(await exerciseDungeon(['warrior'], { mapId: id, inspectScenery }))
      }
      return rows
    })
    assert.equal(cases.length, 11)
    for (const { id, count, opaque } of cases) {
      assert.ok(count > 0, 'No se cargó decorado: ' + id)
      assert.ok(opaque, 'El decorado se desvanece: ' + id)
    }
  } finally { await page.close(); await fixture.close() }
})

test('Los acabados del suelo no crean costuras entre tramos ni alteran el terreno bloqueado', async () => {
  const { createServer } = await import('vite')
  const fixture = await createServer({ server: { host: '127.0.0.1', port: 0 } })
  const page = await browser.newPage()
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'floor-seams.html'
    await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto(blank)
    const result = await page.evaluate(async () => {
      const { paintFloorFinish } = await import('/src/graphics/floor-finish.ts')
      const side = 60
      const geometry = { columns: 10, rows: 4, walkable: [[0,0,10,3]], obstacles: [], gates: [], tileSize: side }
      const palette = { light: '#dab590', moss: '#739e55', shade: '#382820' }
      const map = { id: 'suelo-prueba', geometry, regions: [{ bounds: [0,0,10,4], palette }] }
      const make = (col, cols) => {
        const canvas = document.createElement('canvas')
        canvas.width = cols * side; canvas.height = 4 * side
        const ctx = canvas.getContext('2d')
        paintFloorFinish(ctx,map,col,0,cols,4,side)
        return ctx.getImageData(0,0,canvas.width,canvas.height).data
      }
      const whole = make(0,10), halves = [make(0,5),make(5,5)]
      let maxDifference = 0, visible = 0, blocked = 0
      for(let y=0;y<side*4;y++) for(let x=0;x<side*10;x++){
        const a = (y*side*10+x)*4, b = (y*side*5+x%(side*5))*4
        const alpha=whole[a+3], half=halves[Number(x>=5*side)]
        maxDifference=Math.max(maxDifference,Math.abs(alpha-half[b+3]))
        if(alpha>0) { if(y<3*side) visible++; else blocked++ }
      }
      return { maxDifference, visible, blocked }
    })
    assert.ok(result.visible > 1000)
    assert.equal(result.blocked,0)
    assert.ok(result.maxDifference <= 2, JSON.stringify(result))
  } finally { await page.close(); await fixture.close() }
})


test('Espacio: los cinco escenarios muestran sus bordes y obstáculos originales y el técnico invoca drones visibles', async()=>{
  const {createServer}=await import('vite')
  const fixture=await createServer({server:{host:'127.0.0.1',port:0}})
  let page
  try{
    await fixture.listen()
    const blank=fixture.resolvedUrls.local[0]+'planet-art-contract.html'
    page=await browser.newPage()
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    await page.route(blank,route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
    await page.goto(blank)
    const result=await page.evaluate(async()=>{
      const {exerciseDungeon}=await import('/tests/fixtures/dungeon-probe.mjs')
      const {PLANET_PHASES,PLANET_DESIGN}=await import('/src/content/planet/catalog.ts')
      const {walkableTile,inTiles}=await import('/src/domain/map-geometry.ts')
      const {Enemy}=await import('/src/game/enemy.ts')
      const {ENEMY_LIFE}=await import('/src/game/arena.ts')
      const {PlanetCue}=await import('/src/game/planet-cues.ts')
      const rows=[]
      for(const phase of PLANET_PHASES){
        rows.push(await exerciseDungeon(['warrior'],{mapId:phase.id,inspectScenery:scene=>{
          const geo=scene.dungeon.map.geometry
          let edges=0,obstacles=0
          for(let row=0;row<geo.rows;row++)for(let col=0;col<geo.columns;col++){
            if(walkableTile(geo,col,row)){
              for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]])
                if(!walkableTile(geo,col+dx,row+dy))edges++
            }else if(geo.obstacles.some(rect=>inTiles(col,row,rect)))obstacles++
          }
          const images=scene.children.list
          const row={id:phase.id,edges,obstacles,
            drawnEdges:images.filter(n=>n.name==='planet-edge'&&n.alpha===1).length,
            drawnObstacles:images.filter(n=>n.name==='planet-obstacle'&&n.alpha===1).length,
            effects:PLANET_DESIGN.enemies.every(e=>scene.textures.exists('planet-fx-'+e.pattern))}
          if(phase===PLANET_PHASES[0]){
            const at={...scene.dungeon.map.zones[0].checkpoint}
            const make=()=>new Enemy(scene,{...at,life:ENEMY_LIFE,archetype:'caller'},1,false,undefined,undefined,
              scene.dungeon.collision,undefined,undefined,{enemyId:'alien-technician',archetype:'caller',position:at,radius:12,damage:1,life:1})
            const technicians=[make(),make(),make()]
            const ai=scene.enemyAI
            technicians[0].planetSwing({x:at.x+100,y:at.y},100,500,true)
            technicians[0].render(150,0,true)
            row.special=technicians[0].planetArt.image?.frame.name.includes('/special/')
            const counts=[]
            for(const tech of technicians){
              for(let i=0;i<3;i++)ai.resolve(tech,{kind:'summon',position:at,ends:0},{ready:0},[],200+i)
              counts.push(ai.reinforcements.length)
            }
            row.counts=counts
            row.drones=ai.reinforcements.every(d=>d.planetId==='pulse-drone'&&d.projectileSpeed===PLANET_DESIGN.patterns['pulse-shot'].projectileSpeed)
            const drone=ai.reinforcements[0]
            drone.render(300,0,true)
            row.droneVisible=drone.planetArt.image?.visible
            drone.hit(drone.life,400)
            ai.update([],[],[],410,16)
            row.death=drone.planetArt.image?.frame.name.includes('/death/')
            row.remaining=ai.reinforcements.length
            for(const tech of technicians)tech.destroy()
          }
          if(phase===PLANET_PHASES[4]){
            const cue=new PlanetCue(scene),at=scene.dungeon.map.zones[2].checkpoint
            cue.draw('emperor-cross',[{from:at,to:at,width:46}],true,true,.5)
            row.blockedCue=cue.icon.visible
            cue.destroy()
          }
          return row
        }}))
      }
      return rows
    })
    assert.equal(result.length,5)
    for(const row of result){
      assert.ok(row.edges>0&&row.obstacles>0,row.id)
      assert.equal(row.drawnEdges,row.edges,row.id)
      assert.equal(row.drawnObstacles,row.obstacles,row.id)
      assert.ok(row.effects,row.id)
    }
    assert.equal(result[0].special,true)
    assert.deepEqual(result[0].counts,[2,4,4])
    assert.equal(result[0].drones,true)
    assert.equal(result[0].droneVisible,true)
    assert.equal(result[0].death,true)
    assert.equal(result[0].remaining,3)
    assert.equal(result[4].blockedCue,false)
    assert.deepEqual(errors,[])
  }finally{await page?.close();await fixture.close()}
})

test('Espacio: explorador, tanque y médico ejecutan las técnicas y tiempos del bestiario', async () => {
  const {createServer} = await import('vite')
  const fixture = await createServer({server: {host: '127.0.0.1', port: 0}})
  let page
  try {
    await fixture.listen()
    const blank = fixture.resolvedUrls.local[0] + 'planet-ordinary-powers.html'
    page = await browser.newPage({viewport: {width: 1366, height: 768}})
    await page.route(blank, route => route.fulfill({contentType: 'text/html', body: '<!doctype html>'}))
    await page.goto(blank)
    const result = await page.evaluate(async () => {
      const {exerciseDungeon} = await import('/tests/fixtures/dungeon-probe.mjs')
      const {Enemy} = await import('/src/game/enemy.ts')
      const {EnemyAI} = await import('/src/game/enemy-ai.ts')
      const {PLANET_PHASES, PLANET_DESIGN} = await import('/src/content/planet/catalog.ts')
      return exerciseDungeon(['warrior'], {mapId: PLANET_PHASES[0].id, inspectScenery: scene => {
        const map = {width: 1400, height: 1400, cellSize: 64, obstacles: [], revision: 0}
        const make = (id, archetype, x, y = 400) => new Enemy(scene, {x,y,life:100,archetype}, 1, false,
          undefined,undefined,map,undefined,undefined,{enemyId:id,archetype,position:{x,y},radius:12,damage:1,life:1})
        const ai = new EnemyAI(scene, () => undefined, 1, () => {}, map, undefined, false, 'planet')
        const target = {position:{x:240,y:400},alive:true,hitRadius:12,life:100,hurt(damage){this.life -= damage;return damage}}
        const scout = make('blade-scout','swift',100)
        const tank = make('shield-tank','charger',25)
        const dashes = []
        for (const [actor,id] of [[scout,'blade-dash'],[tank,'shield-charge']]) {
          const rule = PLANET_DESIGN.patterns[id]
          ai.update([actor],[target],[],1000,16)
          const planned = ai.states.get(actor).intent
          const initialLife = target.life
          ai.update([actor],[target],[],planned.ends-1,16)
          const safeWarning = target.life === initialLife
          const visibleWarning = ai.planetOutline?.depth > 5 && ai.planetOutline.commandBuffer.length > 0
          ai.update([actor],[target],[],planned.ends,16)
          const state = ai.states.get(actor)
          const active = state.dash
          const x = active.goal.x
          // Emulate physics after the sweep has begun; the victim must not be hit twice.
          actor.body.reset(x,400)
          ai.advanceDash(actor,state,[target],planned.ends + rule.activeMs,16)
          const once = target.life
          state.dash = active
          ai.advanceDash(actor,state,[target],planned.ends + rule.activeMs + 1,16)
          dashes.push({id,power:planned.planetPower,warning:planned.ends-1000,active:active.until-planned.ends,
            recovery:state.ready-active.until,width:active.width,hit:once < initialLife,once:target.life === once,safeWarning,visibleWarning})
        }
        const medic = make('alien-medic','healer',100)
        const ally = make('pulse-drone','shooter',280)
        ally.life = ally.maxLife * .90
        medic.life = medic.maxLife * .5
        ai.update([medic,ally],[target],[],4000,16)
        const state = ai.states.get(medic)
        const intent = state.intent
        const unchanged = ally.life
        ai.update([medic,ally],[target],[],intent.ends-1,16)
        const safeHeal = unchanged === ally.life
        ai.update([medic,ally],[target],[],intent.ends,16)
        const healed = (ally.life - unchanged)/ally.maxLife
        // Line of sight at impact is mandatory, including a barrier inserted during the warning.
        const initialHeal = ally.life
        map.obstacles.push({x:200,y:400,width:12,height:110})
        ai.resolve(medic,intent,state,[],intent.ends+1)
        const blockedHeal = ally.life === initialHeal
        for (const actor of [scout,tank,medic,ally]) actor.destroy()
        ai.warning.destroy()
        ai.planetOutline.destroy()
        return {dashes, heal:{healed,warning:intent.ends-4000,safeHeal,blockedHeal,self:medic.life/medic.maxLife}}
      }})
    })
    for (const [actual,id,warning,active,recovery,width] of [
      [result.dashes[0],'blade-dash',700,260,650,24],
      [result.dashes[1],'shield-charge',1050,420,1200,36],
    ]) assert.deepEqual(actual,{id,power:id,warning,active,recovery,width,hit:true,once:true,safeWarning:true,visibleWarning:true})
    assert.equal(result.heal.warning,800)
    assert.ok(Math.abs(result.heal.healed-.08) < 1e-8)
    assert.equal(result.heal.safeHeal,true)
    assert.equal(result.heal.blockedHeal,true)
    assert.equal(result.heal.self,.5)
  } finally {await page?.close();await fixture.close()}
})
