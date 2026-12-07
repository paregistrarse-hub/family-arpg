import { isRecord } from '../storage.ts'
import { FORMAT, SAVE_VERSION, legacySave, parseSave, type GameSave } from './schema.ts'
import { archiveRefs, cacheParts, partRefs, partitionSave, readDocument, type PartCache } from './partition.ts'

const DATABASE = 'wildverse'
const STORE = 'saves'
const CURRENT = 'current'
const PREVIOUS = 'previous'
const BEFORE_IMPORT = 'before-import'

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

function isFuture(value: unknown): boolean {
  return isRecord(value) && isRecord(value.data) && value.data.format === FORMAT &&
    typeof value.data.version === 'number' && value.data.version > SAVE_VERSION
}

interface StartupSave {
  current?: unknown
  active?: GameSave
  previous?: GameSave
  beforeImport?: GameSave
  backupRefs: string[]
  archivedParts: string[]
  future: boolean
}

function readStartup(db: IDBDatabase): Promise<StartupSave> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const store = tx.objectStore(STORE)
    const result: StartupSave = { future: false, backupRefs: [], archivedParts: [] }
    const current = store.get(CURRENT)
    current.onsuccess = () => {
      result.current = current.result
      result.archivedParts = archiveRefs(result.current)
      result.future = isFuture(result.current)
      if (result.future) return
      readDocument(store, result.current, data => {
        result.active = parseSave(data, true)
        if (!result.active) {
          const previous = store.get(PREVIOUS)
          previous.onsuccess = () => {
            result.archivedParts.push(...archiveRefs(previous.result))
            readDocument(store, previous.result, value => { result.previous = parseSave(value, true) })
          }
        }
      })
      const backup = store.get(BEFORE_IMPORT)
      backup.onsuccess = () => {
        result.backupRefs = partRefs(backup.result)
        readDocument(store, backup.result, data => { result.beforeImport = parseSave(data) })
      }
    }
    tx.oncomplete = () => resolve(result)
    tx.onabort = () => reject(tx.error)
  })
}

function commit(db: IDBDatabase, expected: string | undefined, validCurrent: boolean,
  entry: ReturnType<typeof partitionSave>, importing: boolean, backupRefs: string[], archivedParts: string[]): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    const current = store.get(CURRENT)
    let nextBackup = backupRefs
    let failure: unknown
    current.onsuccess = () => {
      const existing: unknown = current.result
      if (isFuture(existing) || versionOf(existing) !== expected) {
        failure = new Error('El guardado ha cambiado en otra pestaña o pertenece a una versión posterior.')
        tx.abort()
        return
      }
      const write = (retiring: unknown) => {
        try {
          const pinned = new Set(archivedParts)
          if (existing !== undefined) {
            if (validCurrent) {
              store.put(existing, PREVIOUS)
              if (importing) {
                store.put(existing, BEFORE_IMPORT)
                nextBackup = partRefs(existing)
              }
            } else {
              store.put(existing, `archive-${entry.head.revision}`)
              for (const key of partRefs(existing)) pinned.add(key)
            }
          }
          for (const [key, row] of entry.rows) store.put(row, key)
          if (pinned.size) entry.head.archivedParts = [...pinned]
          store.put(entry.head, CURRENT)
          const keep = new Set([...partRefs(entry.head), ...partRefs(existing), ...nextBackup, ...pinned])
          for (const key of [...partRefs(retiring), ...(nextBackup !== backupRefs ? backupRefs : [])]) {
            if (!keep.has(key)) store.delete(key)
          }
        } catch (error) {
          failure = error
          tx.abort()
        }
      }
      if (validCurrent) {
        const previous = store.get(PREVIOUS)
        previous.onsuccess = () => write(previous.result)
      } else write(undefined)
    }
    tx.oncomplete = () => resolve(nextBackup)
    tx.onabort = () => reject(failure ?? tx.error ?? new Error('No se pudo completar el guardado.'))
  })
}

export class SaveSession {
  private queue = Promise.resolve(true)
  private importing = false
  private confirmations = 0
  private parts: PartCache = new Map()
  private committedData: GameSave

  private constructor(
    public data: GameSave,
    public startupNotice: string,
    private db?: IDBDatabase,
    private revision?: string,
    private importBackup?: GameSave,
    private validCurrent = false,
    private backupRefs: string[] = [],
    private archivedParts: string[] = [],
  ) { this.committedData = data }

  static async open(): Promise<SaveSession> {
    let db: IDBDatabase | undefined
    try {
      db = await openDatabase()
      const { current, active, previous, beforeImport: backup, backupRefs, archivedParts, future } = await readStartup(db)
      if (future) {
        db.close()
        return new SaveSession(legacySave(), 'Hay una partida de una versión posterior. No se sobrescribirá.')
      }
      const fallback = previous ?? backup
      const session = new SaveSession(
        active ?? fallback ?? legacySave(),
        !active && fallback ? 'Se recuperó el último guardado válido.' :
          !active && current !== undefined ? 'El guardado dañado se conservó para su recuperación.' : '',
        db, versionOf(current), backup, active !== undefined, backupRefs, archivedParts,
      )
      if (active && isRecord(current) && isRecord(current.data) && current.data.version === SAVE_VERSION) {
        session.parts = cacheParts(active, current)
      }
      if (!active && !await session.update(session.data)) {
        session.startupNotice = 'No se pudo guardar en IndexedDB. Puedes exportar una copia.'
      }
      return session
    } catch {
      db?.close()
      return new SaveSession(legacySave(), 'IndexedDB no está disponible. Puedes exportar una copia de esta sesión.')
    }
  }

  get durable(): boolean { return this.db !== undefined }
  get committed(): GameSave { return this.committedData }

  update(data: GameSave): Promise<boolean> {
    if (this.importing || this.confirmations) return Promise.resolve(false)
    const parsed = parseSave(data, true)
    if (!parsed) return Promise.resolve(false)
    this.data = parsed
    this.queue = this.queue.then(() => this.write(parsed, false))
    return this.queue
  }

  progress(change: (save: GameSave) => GameSave): Promise<boolean> {
    // A combat snapshot captured while a pickup/equipment write is pending must compose with that write.
    return this.confirmations ? this.confirm(change) : this.update(change(this.data))
  }

  async confirm(change: (save: GameSave) => GameSave | undefined): Promise<boolean> {
    if (this.importing || !this.db) return false
    this.confirmations++
    const transaction = this.queue.then(async () => {
      const next = parseSave(change(this.data), true)
      if (!next || !await this.write(next, false)) return false
      this.data = next
      return true
    })
    this.queue = transaction.catch(() => false)
    try { return await transaction } finally { this.confirmations-- }
  }

  async import(data: GameSave): Promise<boolean> {
    if (this.importing || this.confirmations) return false
    const parsed = parseSave(data, true)
    if (!parsed) return false
    this.importing = true
    try {
      await this.queue
      const before = this.db ? this.committedData : this.data
      const committed = this.db ? await this.write(parsed, true) : true
      if (committed) {
        this.importBackup = before
        this.data = parsed
      }
      return committed
    } finally {
      this.importing = false
    }
  }

  beforeImport(): GameSave | undefined { return this.importBackup }

  private async write(data: GameSave, importing: boolean): Promise<boolean> {
    if (!this.db) return false
    try {
      const revision = crypto.randomUUID()
      const entry = partitionSave(data, revision, this.parts)
      this.backupRefs = await commit(this.db, this.revision, this.validCurrent, entry, importing, this.backupRefs, this.archivedParts)
      this.archivedParts = entry.head.archivedParts ?? []
      this.parts = entry.cache
      this.revision = revision
      this.validCurrent = true
      this.committedData = data
      return true
    } catch {
      return false
    }
  }
}
