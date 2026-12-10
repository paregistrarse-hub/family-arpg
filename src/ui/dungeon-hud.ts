import { tileIndex } from '../domain/dungeon.ts'
import { inTiles, walkableTile } from '../domain/map-geometry.ts'
import type { DungeonView } from '../game/dungeon.ts'
import { find } from './dom.ts'

const directions = ['este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste', 'norte', 'noreste']
const colors = ['#7df1c4', '#91bdff', '#ffd799']

export function createDungeonHud() {
  const panel = find('#dungeon-minimap')
  const canvas = find<HTMLCanvasElement>('#dungeon-map')
  const prompt = find('#dungeon-prompt')
  const objective = find('#forest-objective')
  const progress = find<HTMLProgressElement>('#forest-progress')
  const lootStatus = find('#victory-loot-status')
  lootStatus.hidden = true
  let previous = ''
  let previousSeen: ReadonlySet<number> | undefined

  return function showDungeon(view: DungeonView, victory: boolean): void {
    const { map, zone, completed, cleared, required, goal, players, seen, chests } = view
    const { geometry } = map
    const current = map.zones[zone]!
    const title = victory ? `${map.bestiary === 'prehistoric' ? 'Prehistoria recorrida' : map.bestiary === 'candy' ? 'Mundo de dulces recorrido' : map.bestiary === 'desert' ? 'Desierto recorrido' : map.bestiary === 'water' ? 'Mareas recorridas' : 'Bosque recorrido'} · ${completed}/${map.zones.length} zonas` :
      `Zona ${zone + 1}/${map.zones.length} · ${current.name} · ${cleared}/${required} patrullas`
    if (objective.textContent !== title) objective.textContent = title
    progress.hidden = victory || required === 0
    if (progress.max !== Math.max(required, 1)) progress.max = Math.max(required, 1)
    if (progress.value !== cleared) progress.value = cleared
    const origin = players[0]
    const direction = goal && origin
      ? directions[(8 + Math.round(Math.atan2(goal.y - origin.y, goal.x - origin.x) * 4 / Math.PI)) % 8] : undefined
    const guide = view.lootPrompt ?? view.prompt ?? (direction ? `${current.hint} · Objetivo al ${direction}` : current.hint)
    if (prompt.textContent !== guide) prompt.textContent = guide
    prompt.hidden = victory
    lootStatus.hidden = !victory || !view.lootPrompt
    if (victory && lootStatus.textContent !== (view.lootPrompt ?? '')) lootStatus.textContent = view.lootPrompt ?? ''
    panel.hidden = victory
    if (victory) return

    const signature = `${map.id}:${seen.size}:${completed}:${chests.length}:${players.map(point => tileIndex(geometry, point))}:${goal && tileIndex(geometry, goal)}`
    // New expeditions can have the same number of revealed cells but different contents.
    if (seen === previousSeen && signature === previous) return
    previousSeen = seen
    previous = signature
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const unit = Math.min(canvas.width / geometry.columns, canvas.height / geometry.rows)
    const insetX = (canvas.width - geometry.columns * unit) / 2
    const insetY = (canvas.height - geometry.rows * unit) / 2
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (const tile of seen) {
      const col = tile % geometry.columns
      const row = Math.floor(tile / geometry.columns)
      const palette = (map.regions.find(region => inTiles(col, row, region.bounds)) ?? map.regions[0])!.palette
      ctx.fillStyle = walkableTile(geometry, col, row) ? palette.light : palette.shade
      ctx.fillRect(insetX + col * unit, insetY + row * unit, unit, unit)
    }

    function marker(position: { x: number; y: number }, color: string, radius: number): void {
      const x = insetX + position.x * unit / geometry.tileSize
      const y = insetY + position.y * unit / geometry.tileSize
      ctx!.fillStyle = '#0c1620'
      ctx!.fillRect(x - radius - 1, y - radius - 1, (radius + 1) * 2, (radius + 1) * 2)
      ctx!.fillStyle = color
      ctx!.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }

    for (const chest of map.chests) {
      if (chests.includes(chest.id)) marker(chest.position, '#edbd74', 1.7)
    }
    for (const area of map.zones) {
      if (seen.has(tileIndex(geometry, area.checkpoint))) marker(area.checkpoint, '#c2f0db', 1.3)
    }
    if (goal && seen.has(tileIndex(geometry, goal))) marker(goal, '#ffad7e', 2)
    for (const [index, player] of players.entries()) marker(player, colors[index]!, 1.8)
    panel.dataset.explored = String(seen.size)
    canvas.setAttribute('aria-label', `Minimapa · ${seen.size} casillas exploradas · ${chests.length} cofres abiertos`)
  }
}
