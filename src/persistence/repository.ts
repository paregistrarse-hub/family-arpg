import { isRecord } from '../storage.ts'
import { FORMAT, SAVE_VERSION, legacySave, parseSave, type GameSave } from './schema.ts'

const DATABASE = 'wildverse'
const STORE = 'saves'
const CURRENT = 'current'
const PREVIOUS = 'previous'
const BEFORE_IMPORT = 'before-import'

interface StoredSave {
  revision: string
  data: GameSave
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => { request.result.createObjectStore(STORE) }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close()
      resolve(request.result)
    }
  })
}

function versionOf(value: unknown): string | undefined {
  return isRecord(value) && typeof value.revision === 'string' ? value.revision : undefined
}

function savedData(value: unknown): GameSave | undefined {
  return isRecord(value) ? parseSave(value.data) : undefined
}

function isFuture(value: unknown): boolean {
  return isRecord(value) && isRecord(value.data) && value.data.format === FORMAT &&
    typeof value.data.version === 'number' && value.data.version > SAVE_VERSION
}

function readAll(db: IDBDatabase): Promise<[unknown, unknown, unknown]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const store = tx.objectStore(STORE)
    const current = store.get(CURRENT)
    const previous = store.get(PREVIOUS)
    const beforeImport = store.get(BEFORE_IMPORT)
    tx.oncomplete = () => resolve([current.result, previous.result, beforeImport.result])
    tx.onabort = () => reject(tx.error)
  })
}

function commit(db: IDBDatabase, expected: string | undefined, entry: StoredSave, importing: boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    const current = store.get(CURRENT)
    let conflict: Error | undefined
    current.onsuccess = () => {
      const existing: unknown = current.result
      if (isFuture(existing) || versionOf(existing) !== expected) {
        conflict = new Error('El guardado ha cambiado en otra pestaña o pertenece a una versión posterior.')
        tx.abort()
        return
      }
      if (existing !== undefined) {
        if (savedData(existing)) {
          store.put(existing, PREVIOUS)
          if (importing) store.put(existing, BEFORE_IMPORT)
        } else store.put(existing, `archive-${entry.revision}`)
      }
      store.put(entry, CURRENT)
    }
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(conflict ?? tx.error ?? new Error('No se pudo completar el guardado.'))
  })
}

export class SaveSession {
  private queue = Promise.resolve(true)

  private constructor(
    public data: GameSave,
    public startupNotice: string,
    private db?: IDBDatabase,
    private revision?: string,
    private importBackup?: GameSave,
  ) {}

  static async open(): Promise<SaveSession> {
    try {
      const db = await openDatabase()
      const [current, previous, beforeImport] = await readAll(db)
      if (isFuture(current)) {
        db.close()
        return new SaveSession(legacySave(), 'Hay una partida de una versión posterior. No se sobrescribirá.')
      }
      const active = savedData(current)
      const fallback = savedData(previous)
      const session = new SaveSession(
        active ?? fallback ?? legacySave(),
        !active && fallback ? 'Se recuperó el último guardado válido.' :
          !active && current !== undefined ? 'El guardado dañado se conservó para su recuperación.' : '',
        db, versionOf(current), savedData(beforeImport),
      )
      if (!active && !await session.update(session.data)) {
        session.startupNotice = 'No se pudo guardar en IndexedDB. Puedes exportar una copia.'
      }
      return session
    } catch {
      return new SaveSession(legacySave(), 'IndexedDB no está disponible. Puedes exportar una copia de esta sesión.')
    }
  }

  get durable(): boolean {
    return this.db !== undefined
  }

  update(data: GameSave): Promise<boolean> {
    this.data = data
    return this.enqueue(data, false)
  }

  async import(data: GameSave): Promise<boolean> {
    const before = this.data
    // Keep the working copy available when storage is disabled from the start.
    const committed = this.db ? await this.enqueue(data, true) : true
    if (committed) {
      this.importBackup = before
      this.data = data
    }
    return committed
  }

  beforeImport(): GameSave | undefined {
    return this.importBackup
  }

  private enqueue(data: GameSave, importing: boolean): Promise<boolean> {
    this.queue = this.queue.then(async () => {
      if (!this.db) return false
      try {
        const revision = crypto.randomUUID()
        await commit(this.db, this.revision, { revision, data }, importing)
        this.revision = revision
        return true
      } catch {
        return false
      }
    })
    return this.queue
  }
}
