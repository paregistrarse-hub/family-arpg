import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { validatePages } from '../scripts/validate-pages.mjs'

async function fixture(t) {
  const dir = await mkdtemp(path.join(tmpdir(), 'wildverse-pages-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await writeFile(path.join(dir, 'index.html'), '<html lang="es"></html>')
  return dir
}

test('Pages permite el HTML, el código compilado y los recursos de juego', async t => {
  const dir = await fixture(t)
  const art = path.join(dir, 'assets')
  await mkdir(art)
  for (const name of ['bioma.json','música.ogg','mapa.png','logo.jxl','app.js']) await writeFile(path.join(art, name), '')
  await validatePages(dir)
})

test('Pages impide copias, claves, fuentes archivadas y directorios internos', async t => {
  const dir = await fixture(t)
  const child = path.join(dir, 'assets')
  await mkdir(child)
  for (const name of ['wildverse-anterior.json','wildverse-partida-01.JSON','wildverse-copia.json','prueba.ZIP',
    'copia.bundle','clave.pem','certificado.pfx','.env.prueba','id_ed25519','.git','art-reference','backups']) {
    const file = path.join(child, name)
    await writeFile(file, '')
    await assert.rejects(validatePages(dir), /Contenido no permitido/)
    await rm(file)
  }
  await validatePages(dir)
})

test('Pages rechaza enlaces y un artefacto sin punto de entrada regular', async t => {
  const dir = await fixture(t)
  const link = path.join(dir, 'enlace')
  await symlink('index.html', link)
  await assert.rejects(validatePages(dir), /Contenido no permitido/)
  await rm(link)
  const index = path.join(dir, 'index.html')
  await rm(index)
  await assert.rejects(validatePages(dir), { code: 'ENOENT' })
  await mkdir(index)
  await assert.rejects(validatePages(dir), /index\.html/)
})
