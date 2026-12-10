import { createHash } from 'node:crypto'
import { readFile, lstat, realpath, mkdir, writeFile } from 'node:fs/promises'
import { resolve, join, relative, isAbsolute, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

const identities = {soldado:'gominola',tirador:'mago-donut',chaman:'chaman-piruleta',tanque:'unicornio-malvado',minijefe:'golem-chocolate',jefe:'rey-pesadillas-dulces'}
const roles = Object.keys(identities)
const categories = ['terrain','props','sprite','vfx','icon','music','sfx','map']
const pngSignature = '89504e470d0a1a0a'
const fail = message => { throw Error(message) }

// The handoff is a separate contract for originals, not the Phaser runtime manifest.
export function checkInventory(manifest) {
  if (!manifest || manifest.version !== 1 || manifest.world !== 'dulces') fail('Manifiesto inválido')
  if (!Array.isArray(manifest.phases) || manifest.phases.length !== 5 || new Set(manifest.phases).size !== 5 ||
      manifest.phases.some(id=>typeof id !== 'string' || !/^dulces-fase-[1-5]$/.test(id))) fail('Se requieren las cinco fases')
  if (!Array.isArray(manifest.enemies) || manifest.enemies.length !== roles.length ||
      roles.some(role=>manifest.enemies.filter(enemy=>enemy?.role===role && enemy.id===identities[role]).length!==1) ||
      manifest.enemies.some(enemy=>typeof enemy.id!=='string' || !/^[a-z][a-z0-9-]*$/.test(enemy.id)) ||
      new Set(manifest.enemies.map(enemy=>enemy.id)).size!==roles.length) fail('Bestiario incompleto o duplicado')
  if (!Array.isArray(manifest.files) || !manifest.files.length) fail('Sin archivos')
  const seen=new Set()
  for (const f of manifest.files) {
    if (!f || typeof f.path !== 'string' || !/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_.-]+)*\.[a-zA-Z0-9]+$/.test(f.path) ||
        f.path.split('/').some(part=>part==='.'||part==='..'||part.startsWith('.')) || seen.has(f.path.toLowerCase()) ||
        !categories.includes(f.kind) || !Number.isSafeInteger(f.bytes) || f.bytes<=0 || f.bytes>64*1024*1024 ||
        typeof f.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(f.sha256) ||
        typeof f.credit !== 'string' || !f.credit.trim() || typeof f.license !== 'string' || !f.license.trim()) fail('Entrada de archivo inválida: '+f?.path)
    seen.add(f.path.toLowerCase())
    if (['terrain','props','sprite','vfx','icon'].includes(f.kind) &&
        (!f.path.endsWith('.png') || !Number.isInteger(f.width) || !Number.isInteger(f.height) ||
         f.width<1 || f.height<1 || f.width>2048 || f.height>2048)) fail('Dimensiones PNG inválidas: '+f.path)
    if (['music','sfx'].includes(f.kind) && !f.path.endsWith('.ogg')) fail('Formato de audio inválido: '+f.path)
    if (f.kind==='map' && !f.path.endsWith('.json')) fail('Formato de mapa inválido: '+f.path)
  }
  for(const kind of categories) if(!manifest.files.some(f=>f.kind===kind)) fail('Falta categoría: '+kind)
  for(const phase of manifest.phases) if(!manifest.files.some(f=>f.kind==='map'&&f.phase===phase)) fail('Falta mapa: '+phase)
  for(const enemy of manifest.enemies) if(!manifest.files.some(f=>f.kind==='sprite'&&f.enemy===enemy.id)) fail('Falta sprite: '+enemy.id)
  return manifest.files
}

export async function inspectHandoff(dir) {
  const root=await realpath(dir)
  const manifest=JSON.parse(await readFile(join(root,'handoff.json'),'utf8'))
  const files=checkInventory(manifest)
  let rgba=0,bytes=0
  for(const f of files) {
    const path=join(root,f.path)
    const resolved=await realpath(path)
    const rel=relative(root,resolved)
    if(isAbsolute(rel)||rel==='..'||rel.startsWith('..'+sep)||resolve(path)!==resolved) fail('Ruta o enlace no permitido: '+f.path)
    const info=await lstat(path)
    if(!info.isFile()||info.size!==f.bytes) fail('Tamaño incorrecto: '+f.path)
    const data=await readFile(path)
    if(createHash('sha256').update(data).digest('hex')!==f.sha256) fail('Hash incorrecto: '+f.path)
    bytes+=data.length
    if(f.path.endsWith('.png')) {
      if(data.length<33||data.subarray(0,8).toString('hex')!==pngSignature||data.toString('ascii',12,16)!=='IHDR'||
          data.readUInt32BE(16)!==f.width||data.readUInt32BE(20)!==f.height||data[24]!==8||data[25]!==6) fail('Cabecera PNG RGBA inválida: '+f.path)
      rgba+=f.width*f.height*4
    } else if(f.path.endsWith('.ogg') && data.toString('ascii',0,4)!=='OggS') fail('Cabecera Ogg inválida: '+f.path)
    else if(f.kind==='map') JSON.parse(data.toString('utf8'))
  }
  return {status:'inventory-verified',files:files.length,bytes,rgbaMiB:Math.round(rgba/2**20*100)/100,
    limitation:'Verifica inventario, hashes y cabeceras; no demuestra decodificación completa, continuidad, licencia, mezcla ni calidad artística.'}
}

async function gameStatus(root) {
  const {WORLDS,DIFFICULTIES,campaignMapId}=await import(pathToFileURL(join(root,'src/content/worlds.ts')).href)
  const {dungeonMap}=await import(pathToFileURL(join(root,'src/content/maps/index.ts')).href)
  const world=Object.values(WORLDS).find(w=>w.name==='Mundo de dulces')
  if(!world)return {status:'pending',reason:'El Mundo de dulces aún no está registrado en el motor'}
  if(world.phases.length!==5||world.stars.length!==3||Object.keys(DIFFICULTIES).length!==4) fail('Campaña de Dulces incompleta')
  const maps=world.phases.flatMap(phase=>Object.keys(DIFFICULTIES).map(difficulty=>campaignMapId(phase.id,difficulty)))
  if(new Set(maps).size!==20||maps.some(id=>!dungeonMap(id))) fail('Faltan rutas jugables de Dulces')
  return {status:'catalog-verified',maps:maps.length,stars:world.stars.length,limitation:'Falta recorrer las rutas y validar progreso, guardados, geometría, jefes y dificultad.'}
}

async function main(rootArg,outArg,strict) {
  const root=resolve(rootArg), out=resolve(outArg)
  const candy=join(root,'art-reference','candy-092')
  let handoff
  // Keep the original handoff layout readable while using the root inventory
  // for the maintained candidate directories (no duplicate asset copies).
  for(const dir of [candy,join(candy,'handoff')]) {
    const exists=await lstat(join(dir,'handoff.json')).then(()=>true,error=>{
      if(error.code!=='ENOENT')throw error
      return false
    })
    if(exists){handoff=await inspectHandoff(dir);break}
  }
  handoff??={status:'pending',reason:'Paquete de producción todavía no entregado'}
  const game=await gameStatus(root)
  const report={handoff,game,artisticApproval:'pending',audioApproval:'pending',hardwareApproval:'pending',
    status:handoff.status==='pending'||game.status==='pending'?'blocked-content':'ready-for-runtime-and-art-review'}
  await mkdir(out,{recursive:true})
  await writeFile(join(out,'readiness.json'),JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report,null,2))
  if(strict&&report.status==='blocked-content')process.exitCode=1
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const [root,out,...flags]=process.argv.slice(2)
  if(!root||!out||flags.some(flag=>flag!=='--strict'))fail('Uso: node scripts/check-092.mjs <repo> <informe> [--strict]')
  await main(root,out,flags.includes('--strict'))
}
