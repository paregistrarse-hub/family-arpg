import { lstat, readdir } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const localDirs = new Set(['.git', '.github', 'backups', 'art-reference', 'node_modules'])
const localFile = /^(?:wildverse-(?:partida|copia|anterior).*\.json|\.env(?:\..*)?|id_(?:rsa|dsa|ecdsa|ed25519)|.*\.(?:zip|bundle|7z|rar|tar(?:\.gz)?|tgz|pem|key|p12|pfx))$/i

export async function validatePages(root) {
  const directory = await lstat(root)
  if (!directory.isDirectory() || directory.isSymbolicLink()) throw new Error('Directorio de publicación no válido.')
  // Pages follows links while packaging. Never descend into one.
  async function visit(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.isSymbolicLink() || localDirs.has(entry.name.toLowerCase()) ||
          (!entry.isDirectory() && localFile.test(entry.name)) ||
          (!entry.isDirectory() && !entry.isFile())) {
        throw new Error('Contenido no permitido en el directorio de publicación.')
      }
      if (entry.isDirectory()) await visit(path.join(dir, entry.name))
    }
  }
  await visit(root)
  const index = await lstat(path.join(root, 'index.html'))
  if (!index.isFile()) throw new Error('Falta el index.html publicable.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await validatePages(process.argv[2] ?? 'dist').catch(error => {
    // Don't put filenames from the build in public logs.
    console.error(error.code ? 'No se pudo validar el directorio de publicación.' : error.message)
    process.exitCode = 1
  })
}
