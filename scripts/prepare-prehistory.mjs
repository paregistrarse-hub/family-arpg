// The verified reference archives remain canonical. Build-time output is restricted
// to selected data/media paths and contains no ZIPs, original artwork or scripts.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { inflateRawSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const base = 'art-reference/prehistoria-093/'
const archives = [
  ['L04',4,'L04C','2bb0292081851991e79277ff04e414c832a7b371000970a8e7e558026f33ed24'],
  ['L05B',5,'L05B','fa8e447a52c00cfa1488bd4248c728a145d69f33d0dabf28e957090dda3a7015'],
  ['L06',6,'L06','8ea5e1569cf2b3e1e63a814a238c786f159d2f137d78355a61d65806b7209369'],
  ['L07',7,'L07','0a3f3b3b1a9d3b57fff554b2d3a6ffebd90083977c76aa8e50c014d40811202b'],
]
const hash = data => createHash('sha256').update(data).digest('hex')
function selected(folder,name) {
  if (folder === 'L04') return /^(?:design-overrides\/)?[a-z0-9-]+\.(?:json|png)$/.test(name)
  if (folder === 'L05B') return /^prehistoria-fase-[1-5]\/[a-z0-9-]+\.(?:json|png)$/.test(name)
  if (folder === 'L06') return /^(?:(?:environment|icons|vfx)\/)?[a-z0-9-]+\.(?:json|png)$/.test(name)
  return /^(?:music|ambience|sfx)\/[a-z0-9-]+\.ogg$/.test(name)
}

for (const [folder,task,version,digest] of archives) {
  const relative = base + folder + '/'
  const data = readFileSync(resolve(root,relative,`Wildverse-v0.9.3-prehistoria-tarea${task}-${version}.zip`))
  if (hash(data) !== digest) throw new Error('Prehistoria: paquete inesperado o alterado ' + version)
  const end = data.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]))
  if (end < 0 || data.readUInt16LE(end+4) !== 0 || data.readUInt16LE(end+6) !== 0) throw new Error('ZIP no compatible ' + version)
  const total = data.readUInt16LE(end+10)
  let offset = data.readUInt32LE(end+16)
  for (let n=0;n<total;n++) {
    if (data.readUInt32LE(offset) !== 0x02014b50) throw new Error('Entrada ZIP inválida ' + version)
    const flags=data.readUInt16LE(offset+8), method=data.readUInt16LE(offset+10)
    const packed=data.readUInt32LE(offset+20), size=data.readUInt32LE(offset+24)
    const len=data.readUInt16LE(offset+28), extra=data.readUInt16LE(offset+30), comment=data.readUInt16LE(offset+32)
    const local=data.readUInt32LE(offset+42)
    const filename=data.toString('utf8',offset+46,offset+46+len)
    offset+=46+len+extra+comment
    if (!filename.startsWith(relative)) throw new Error('Ruta ZIP fuera de paquete ' + version)
    const name=filename.slice(relative.length)
    if (!selected(folder,name)) continue
    if (data.readUInt32LE(local) !== 0x04034b50 || flags&1 || (method!==0 && method!==8) || size>16*1024*1024)
      throw new Error('Entrada ZIP inesperada ' + name)
    const start=local+30+data.readUInt16LE(local+26)+data.readUInt16LE(local+28)
    const payload=data.subarray(start,start+packed)
    const bytes=method===0?payload:inflateRawSync(payload,{maxOutputLength:16*1024*1024})
    if (bytes.length!==size) throw new Error('Longitud ZIP incorrecta ' + name)
    const dest=folder==='L07'?'public/audio/wildverse/prehistoria/'+name:relative+name
    const outputs=[dest]
    if (folder==='L06' && /^environment\/nest-status\.(?:json|png)$/.test(name))
      outputs.push('public/assets/wildverse/prehistoric-nests/'+name.split('/')[1])
    for (const output of outputs) {
      const file=resolve(root,output)
      mkdirSync(dirname(file),{recursive:true})
      let same=false
      try {same=readFileSync(file).equals(bytes)} catch (e) {if(e.code!=='ENOENT')throw e}
      if(!same)writeFileSync(file,bytes)
    }
  }
}
