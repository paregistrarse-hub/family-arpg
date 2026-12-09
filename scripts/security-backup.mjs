import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { chmod, mkdir, mkdtemp, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'

const REMOTE = 'https://github.com/paregistrarse-hub/family-arpg.git'
const BUNDLE = 'wildverse.bundle'
const MANIFEST = 'manifest.json'
const REFS = 'refs.tsv'
const gitEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)))
Object.assign(gitEnv, {
  GIT_TERMINAL_PROMPT: '0',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null',
})

function git(args, cwd = tmpdir()) {
  return execFileSync('git', args, {
    cwd, env: gitEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 8 * 1024 * 1024,
  }).trimEnd()
}

async function hashFile(path) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return hash.digest('hex')
}

function refs(repo) {
  return git(['for-each-ref', '--sort=refname', '--format=%(refname)%09%(objectname)'], repo) + '\n'
}

async function verify(snapshot, scratch) {
  const manifest = JSON.parse(await readFile(join(snapshot, MANIFEST), 'utf8'))
  const bundle = join(snapshot, BUNDLE)
  const refList = await readFile(join(snapshot, REFS), 'utf8')
  if (manifest.version !== 1 || manifest.repository !== REMOTE ||
      !/^refs\/heads\/[\w./-]+$/.test(manifest.head) || manifest.refCount !== refList.trimEnd().split('\n').length ||
      (await stat(bundle)).size !== manifest.bundleBytes || (await hashFile(bundle)) !== manifest.bundleSha256) {
    throw new Error('El manifiesto, el tamaño o el SHA-256 de la copia no coinciden.')
  }
  const recovered = join(scratch, 'restore.git')
  git(['clone', '--mirror', '--template=', '--', bundle, recovered])
  git(['bundle', 'verify', '--quiet', bundle], recovered)
  git(['fsck', '--full', '--strict', '--no-reflogs'], recovered)
  if (refs(recovered) !== refList || git(['rev-parse', '--verify', manifest.head], recovered) !== manifest.commit) {
    throw new Error('Las ramas, etiquetas u otras referencias restauradas no coinciden.')
  }
  return manifest
}

async function backup(destination) {
  await mkdir(destination, { recursive: true, mode: 0o700 })
  destination = await realpath(destination)
  const prefix = 'wildverse-' + new Date().toISOString().replaceAll(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8)
  const staging = await mkdtemp(join(destination, '.wildverse-incompleta-'))
  let scratch
  try {
    scratch = await mkdtemp(join(tmpdir(), 'wildverse-git-'))
    const mirror = join(scratch, 'source.git')
    git(['clone', '--mirror', '--template=', '--', REMOTE, mirror])
    if (git(['rev-parse', '--is-shallow-repository'], mirror) !== 'false') throw new Error('El historial no es completo.')
    const head = git(['symbolic-ref', 'HEAD'], mirror)
    const commit = git(['rev-parse', '--verify', head], mirror)
    const refList = refs(mirror)
    const bundle = join(staging, BUNDLE)
    git(['bundle', 'create', bundle, '--all'], mirror)
    if (process.platform !== 'win32') await chmod(bundle, 0o600)
    const manifest = {
      version: 1, repository: REMOTE, createdAt: new Date().toISOString(), head, commit,
      refCount: refList.trimEnd().split('\n').length, bundleBytes: (await stat(bundle)).size,
      bundleSha256: await hashFile(bundle),
    }
    await writeFile(join(staging, REFS), refList, { mode: 0o600 })
    await writeFile(join(staging, MANIFEST), JSON.stringify(manifest, null, 2) + '\n', { mode: 0o600 })
    await verify(staging, scratch)
    const target = join(destination, prefix)
    await rename(staging, target)
    console.log(JSON.stringify({ snapshot: target, ...manifest }, null, 2))
  } finally {
    await rm(staging, { recursive: true, force: true })
    if (scratch) await rm(scratch, { recursive: true, force: true })
  }
}

async function main(args) {
  if (args.length === 2 && args[0] === '--verify') {
    const snapshot = resolve(args[1])
    const scratch = await mkdtemp(join(tmpdir(), 'wildverse-verificar-'))
    try {
      console.log(JSON.stringify({ snapshot: basename(snapshot), ...await verify(snapshot, scratch) }, null, 2))
    } finally {
      await rm(scratch, { recursive: true, force: true })
    }
    return
  }
  if (args.length !== 1 || args[0].startsWith('-')) {
    throw new Error('Uso: node scripts/security-backup.mjs <directorio-de-copias> | --verify <directorio-de-una-copia>')
  }
  await backup(resolve(args[0]))
}

main(process.argv.slice(2)).catch(error => {
  // Avoid dumping Git stderr, URLs with potential proxy diagnostics or shell environment details.
  console.error(error.status !== undefined ? 'Falló un comando Git; no se publicó ninguna copia incompleta.' : error.message)
  process.exitCode = 1
})
