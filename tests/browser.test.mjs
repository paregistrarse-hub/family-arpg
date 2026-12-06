import { strict as assert } from 'node:assert'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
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

async function scenario(callback, legacy) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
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
    await page.goto(url)
    await page.waitForFunction(() => document.activeElement?.id === 'open-party')
    await callback(page)
    assert.deepEqual(errors, [])
  } finally {
    await page.context().close()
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
      const data = tx.objectStore('saves').get(key)
      tx.oncomplete = () => { db.close(); resolve(data.result?.data) }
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
      tx.objectStore('saves').put({ revision: 'browser-combat-fixture', data }, 'current')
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
    await page.getByRole('button', { name: 'Pantalla completa', exact: true }).click()
    await page.getByRole('button', { name: 'Salir de pantalla completa' }).waitFor()
    await page.getByRole('button', { name: 'Salir de pantalla completa' }).click()
    await page.keyboard.press('Escape')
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
    await page.getByRole('button', { name: 'Diagnóstico de mandos' }).click()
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
    await page.keyboard.down('k')
    await page.getByText('¡Arena despejada!').waitFor()
    await page.keyboard.up('k')
    await pressPad(page, 0, 0)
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
    assert.equal(exported.version, 4)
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

    await page.evaluate(() => new Promise((resolve, reject) => {
      const open = indexedDB.open('wildverse', 1)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction('saves', 'readwrite')
        tx.objectStore('saves').put({ revision: 'broken', data: null }, 'current')
        tx.oncomplete = () => { db.close(); resolve() }
        tx.onabort = () => { db.close(); reject(tx.error) }
      }
    }))
    await page.reload()
    await page.getByText('Se recuperó el último guardado válido.').waitFor()
    assert.equal((await saved(page)).profiles[0].name, 'Copia A')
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
    await page.locator('#combat-log').getByText(/Invocación de criaturas aliadas: .* daño crítico.*Furia ancestral/).first().waitFor()
    await page.keyboard.up('k')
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
    round.players[0].y = 420
    round.players[1] = { ...round.players[1], x: 450, y: 420, life: 0 }
    // Keep the first attacks away from the rescue point so timing is deterministic.
    round.enemies.forEach((enemy, index) => {
      if (index !== 0) enemy.life = 0
    })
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
    await page.waitForFunction(() => document.querySelector('#player-2-life').value > 0)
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
    await page.locator('#enter-arena').click()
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
    await page.locator('#pause-arena').click()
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
    await page.locator('.skill-status').first().getByText(/Golpe doble/).waitFor()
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
    await page.keyboard.press('Escape')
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
