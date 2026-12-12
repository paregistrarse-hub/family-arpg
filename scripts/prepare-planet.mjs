import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {inflateRawSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const art='public/art/planet/',audio='public/audio/wildverse/'
const inputs=[
  ['ESP02-R03','811dc022de69802bd5c6da12d01fc0e5e6ad93273ecb254d9ce3f696fce0dba4',art,/^(?:assets\/(?:landing|crystal|factory|citadel|throne)\/atlas\.(?:png|json)|environment\/(?:landing|crystal|factory|citadel|throne)\/margin-[0-2]\.png|environment-placements\.json)$/],
  ['ESP03-R03','12f3c502cbd45e49d8c3702906089dcdc84f0828787bbd1dfc21fc34f819db4f',art,/^assets\/[a-z0-9-]+\/(?:atlas\.(?:png|json)|clips\.json)$/],
  ['ESP04-R03','6f07cf7a7b9d2fdcb7edd47e719b58f96933ee4874f5851f335380dba86e6194',art,/^(?:effects\/[a-z0-9-]+\/atlas\.(?:png|json)|portal\/(?:frame|energy)\.png|icons\/[a-z0-9-]+\.(?:png|json))$/],
  ['ESP05','42593a6e685b6b937ab392b519723daee24593b89d724bc9d3704b44e076a5f7',audio,/^(?:music|ambience|sfx)\/planet-[a-z0-9-]+\.ogg$/],
]
for (const [label,sha,dest,allow] of inputs) {
  const zip=readFileSync(resolve(root,'art-reference/espacio-094/R03',`Wildverse-v0.9.4-${label}.zip`))
  if(createHash('sha256').update(zip).digest('hex')!==sha)throw Error('Paquete de Espacio inesperado: '+label)
  const end=zip.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]))
  if(end<0||zip.readUInt16LE(end+4)||zip.readUInt16LE(end+6))throw Error('ZIP no compatible')
  let entry=zip.readUInt32LE(end+16),copied=0
  for(let i=0;i<zip.readUInt16LE(end+10);i++){
    if(zip.readUInt32LE(entry)!==0x02014b50)throw Error('Entrada ZIP inválida')
    const flags=zip.readUInt16LE(entry+8),method=zip.readUInt16LE(entry+10),packed=zip.readUInt32LE(entry+20),size=zip.readUInt32LE(entry+24)
    const len=zip.readUInt16LE(entry+28),offset=zip.readUInt32LE(entry+42)
    const name=zip.toString('utf8',entry+46,entry+46+len)
    entry+=46+len+zip.readUInt16LE(entry+30)+zip.readUInt16LE(entry+32)
    if(!allow.test(name))continue
    if(zip.readUInt32LE(offset)!==0x04034b50||flags&1||size>16*1024*1024||(method!==0&&method!==8))throw Error('Entrada ZIP inesperada')
    const start=offset+30+zip.readUInt16LE(offset+26)+zip.readUInt16LE(offset+28)
    const payload=zip.subarray(start,start+packed)
    const bytes=method===0?payload:inflateRawSync(payload,{maxOutputLength:16*1024*1024})
    if(bytes.length!==size)throw Error('Longitud ZIP incorrecta')
    const path=resolve(root,dest,name)
    mkdirSync(dirname(path),{recursive:true})
    let same=false
    try{same=readFileSync(path).equals(bytes)}catch(e){if(e.code!=='ENOENT')throw e}
    if(!same)writeFileSync(path,bytes)
    copied++
  }
  if(!copied)throw Error('Paquete vacío: '+label)
}
