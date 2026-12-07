import { isRecord } from '../storage.ts'
import type { GameSave } from './schema.ts'

const GROUPS = ['profiles', 'arenas', 'dungeons'] as const
const ROW = 'part-'
type Group = typeof GROUPS[number]
type Parts = Record<Group, string[]>
export type Section = NonNullable<GameSave[Group]>[number]
export type PartCache = Map<Section, string>

export interface Head {
  revision: string
  data: Omit<GameSave, Group>
  parts: Parts
  archivedParts?: string[]
}

export function partRefs(value: unknown): string[] {
  const parts = readParts(value)
  return parts ? GROUPS.flatMap(group => parts[group]) : []
}

export function archiveRefs(value: unknown): string[] {
  if (!isRecord(value) || !Array.isArray(value.archivedParts)) return []
  return value.archivedParts.filter(key => typeof key === 'string' && key.startsWith(ROW))
}

function readParts(value: unknown): Parts | undefined {
  if (!isRecord(value) || !isRecord(value.parts)) return
  const parts = value.parts
  if (!GROUPS.every(group => Array.isArray(parts[group]) && Array.from(parts[group]).every(key =>
    typeof key === 'string' && key.startsWith(ROW)))) return
  const refs = GROUPS.flatMap(group => parts[group] as string[])
  if (new Set(refs).size !== refs.length) return
  return parts as unknown as Parts
}

export function readDocument(store: IDBObjectStore, raw: unknown, accept: (data: unknown) => void): void {
  if (!isRecord(raw) || !isRecord(raw.data)) { accept(undefined); return }
  if (!Object.hasOwn(raw, 'parts')) { accept(raw.data); return }
  const parts = readParts(raw)
  if (!parts) { accept(undefined); return }
  const data = { ...raw.data, profiles: [] as unknown[], arenas: [] as unknown[], dungeons: [] as unknown[] }
  let pending = GROUPS.reduce((count, group) => count + parts[group].length, 0)
  if (!pending) { accept(data); return }
  for (const group of GROUPS) {
    parts[group].forEach((key, index) => {
      const request = store.get(key)
      request.onsuccess = () => {
        data[group][index] = request.result
        if (--pending === 0) accept(data)
      }
    })
  }
}

export function cacheParts(data: GameSave, raw: unknown): PartCache {
  const parts = readParts(raw)
  const cache: PartCache = new Map()
  if (!parts) return cache
  for (const group of GROUPS) for (const [index, section] of (data[group] ?? []).entries()) {
    const key = parts[group][index]
    if (key) cache.set(section, key)
  }
  return cache
}

export function partitionSave(data: GameSave, revision: string, previous: PartCache) {
  const { profiles, arenas, dungeons, ...metadata } = data
  const rows = new Map<string, Section>()
  const cache: PartCache = new Map()
  const parts: Parts = { profiles: [], arenas: [], dungeons: [] }
  let index = 0
  for (const group of GROUPS) for (const section of ({ profiles, arenas, dungeons })[group] ?? []) {
    const known = previous.get(section)
    const key = known ?? `${ROW}${revision}-${index++}`
    if (!known) rows.set(key, section)
    parts[group].push(key)
    cache.set(section, key)
  }
  const head: Head = { revision, data: metadata, parts }
  return { head, rows, cache }
}
