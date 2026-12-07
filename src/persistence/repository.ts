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

interface StartupSave {
  current?: unknown
  active?: GameSave
  previous?: GameSave
  beforeImport?: GameSave
  future: boolean
}

function readStartup(db: IDBDatabase): Promise<StartupSave> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const store = tx.objectStore(STORE)
    const result: StartupSave = { future: false }
    const current = store.get(CURRENT)
    current.onsuccess = () => {
      result.current = current.result
      result.future = isFuture(result.current)
      if (result.future) return

      result.active = savedData(result.current)
      if (!result.active) {
        const previous = store.get(PREVIOUS)
        previous.onsuccess = () => { result.previous = savedData(previous.result) }
      }
      // Snapshot the user-exportable backup in the same transaction as the active revision.
      const backup = store.get(BEFORE_IMPORT)
      backup.onsuccess = () => { result.beforeImport = savedData(backup.result) }
    }
    tx.oncomplete = () => resolve(result)
    tx.onabort = () => reject(tx.error)
  })
}

function commit(db: IDBDatabase, expected: string | undefined, validCurrent: boolean, entry: StoredSave, importing: boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    const current = store.get(CURRENT)
    let failure: unknown
    current.onsuccess = () => {
      const existing: unknown = current.result
      if (isFuture(existing) || versionOf(existing) !== expected) {
        failure = new Error('El guardado ha cambiado en otra pestaña o pertenece a una versión posterior.')
        tx.abort()
        return
      }
      try {
        if (existing !== undefined) {
          if (validCurrent) {
            store.put(existing, PREVIOUS)
            if (importing) store.put(existing, BEFORE_IMPORT)
          } else store.put(existing, `archive-${entry.revision}`)
        }
        store.put(entry, CURRENT)
      } catch (error) {
        failure = error
        tx.abort()
      }
    }
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(failure ?? tx.error ?? new Error('No se pudo completar el guardado.'))
  })
}

export class SaveSession {
  private queue = Promise.resolve(true)
  private importing = false

  private constructor(
    public data: GameSave,
    public startupNotice: string,
    private db?: IDBDatabase,
    private revision?: string,
    private importBackup?: GameSave,
    private validCurrent = false,
  ) {}

  static async open(): Promise<SaveSession> {
    let db: IDBDatabase | undefined
    try {
      db = await openDatabase()
      const { current, active, previous, beforeImport: backup, future } = await readStartup(db)
      if (future) {
        db.close()
        return new SaveSession(legacySave(), 'Hay una partida de una versión posterior. No se sobrescribirá.')
      }
      const fallback = previous ?? backup
      const session = new SaveSession(
        active ?? fallback ?? legacySave(),
        !active && fallback ? 'Se recuperó el último guardado válido.' :
          !active && current !== undefined ? 'El guardado dañado se conservó para su recuperación.' : '',
        db, versionOf(current), backup, active !== undefined,
      )
      if (!active && !await session.update(session.data)) {
        session.startupNotice = 'No se pudo guardar en IndexedDB. Puedes exportar una copia.'
      }
      return session
    } catch {
      db?.close()
      return new SaveSession(legacySave(), 'IndexedDB no está disponible. Puedes exportar una copia de esta sesión.')
    }
  }

  get durable(): boolean {
    return this.db !== undefined
  }

  update(data: GameSave): Promise<boolean> {
    if (this.importing || !parseSave(data)) return Promise.resolve(false)
    this.data = data
    return this.enqueue(data, false)
  }

  async import(data: GameSave): Promise<boolean> {
    if (this.importing || !parseSave(data)) return false
    this.importing = true
    const before = this.data
    try {
      const committed = this.db ? await this.enqueue(data, true) : true
      if (committed) {
        this.importBackup = before
        this.data = data
      }
      return committed
    } finally {
      this.importing = false
    }
  }

  beforeImport(): GameSave | undefined {
    return this.importBackup
  }

  private enqueue(data: GameSave, importing: boolean): Promise<boolean> {
    this.queue = this.queue.then(async () => {
      if (!this.db) return false
      try {
        const revision = crypto.randomUUID()
        await commit(this.db, this.revision, this.validCurrent, { revision, data }, importing)
        this.revision = revision
        this.validCurrent = true
        return true
      } catch {
        return false
      }
    })
    return this.queue
  }
}
