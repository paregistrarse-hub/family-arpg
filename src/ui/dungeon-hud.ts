import { tileIndex } from '../domain/dungeon.ts'
import { inTiles, walkableTile } from '../domain/map-geometry.ts'
import type { DungeonView } from '../game/dungeon.ts'
import { find } from './dom.ts'

const victories = { forest: 'Bosque recorrido', water: 'Mareas recorridas', desert: 'Desierto recorrido',
  candy: 'Mundo de dulces recorrido', prehistoric: 'Prehistoria recorrida', planet: 'Planeta recorrido' }

const directions = ['este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste', 'norte', 'noreste']
export function bearing(from: { x: number; y: number }, to: { x: number; y: number }): string {
  return directions[(8 + Math.round(Math.atan2(to.y - from.y, to.x - from.x) * 4 / Math.PI)) % 8]!
}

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
    const title = victory ? `${victories[map.bestiary ?? 'forest']} · ${completed}/${map.zones.length} zonas` :
      `Zona ${zone + 1}/${map.zones.length} · ${current.name} · ${cleared}/${required} patrullas`
    if (objective.textContent !== title) objective.textContent = title
    progress.hidden = victory || required === 0
    if (progress.max !== Math.max(required, 1)) progress.max = Math.max(required, 1)
    if (progress.value !== cleared) progress.value = cleared
    const origin = players.find((_, index) => !view.rescues?.[index])
    const direction = goal && origin ? bearing(origin, goal) : undefined
    const guide = view.lootPrompt ?? view.prompt ?? (direction ? `${current.hint} · Objetivo al ${direction}` : current.hint)
    if (prompt.textContent !== guide) prompt.textContent = guide
    prompt.hidden = victory
    lootStatus.hidden = !victory || !view.lootPrompt
    if (victory && lootStatus.textContent !== (view.lootPrompt ?? '')) lootStatus.textContent = view.lootPrompt ?? ''
    panel.hidden = victory
    if (victory) return

    const signature = `${direction}:${map.id}:${seen.size}:${completed}:${chests.length}:${view.rescues?.map(Boolean)}:${players.map(point => tileIndex(geometry, point))}:${goal && tileIndex(geometry, goal)}`
    // New expeditions can have the same number of revealed cells but different contents.
    if (seen === previousSeen && signature === previous) return
    previousSeen = seen
    previous = signature
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    // Fit explored terrain, not the entire empty world. Include downed players
    // even when a checkpoint was restored without its original visibility mask.
    let left = geometry.columns, right = 0, top = geometry.rows, bottom = 0
    function include(tile: number): void {
      const col = tile % geometry.columns
      const row = Math.floor(tile / geometry.columns)
      left = Math.min(left, col)
      right = Math.max(right, col + 1)
      top = Math.min(top, row)
      bottom = Math.max(bottom, row + 1)
    }
    for (const tile of seen) include(tile)
    for (const player of players) include(tileIndex(geometry, player))
    const compass = direction ? 44 : 0
    const unit = players.length ? Math.min(12, (canvas.width - compass - 16) / (right - left), (canvas.height - 18) / (bottom - top))
      : Math.min(canvas.width / geometry.columns, canvas.height / geometry.rows)
    const insetX = (canvas.width + compass - (players.length ? right + left : geometry.columns) * unit) / 2
    const insetY = (canvas.height - (players.length ? bottom + top : geometry.rows) * unit) / 2
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (const tile of seen) {
      const col = tile % geometry.columns
      const row = Math.floor(tile / geometry.columns)
      const palette = (map.regions.find(region => inTiles(col, row, region.bounds)) ?? map.regions[0])!.palette
      ctx.fillStyle = walkableTile(geometry, col, row) ? palette.light : palette.shade
      const x = Math.round(insetX + col * unit), y = Math.round(insetY + row * unit)
      ctx.fillRect(x, y, Math.round(insetX + (col + 1) * unit) - x, Math.round(insetY + (row + 1) * unit) - y)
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
    if (goal && seen.has(tileIndex(geometry, goal))) marker(goal, '#ffad7e', 3)
    if (direction) {
      // Keep the bearing apart from stacked party markers. Never reveal unseen tiles.
      ctx.save()
      ctx.translate(compass / 2, canvas.height / 2)
      ctx.rotate(directions.indexOf(direction) * Math.PI / 4)
      ctx.beginPath()
      ctx.arc(0, 0, 19, 0, 2 * Math.PI)
      ctx.strokeStyle = '#ad9261'
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(15, 0)
      ctx.lineTo(-10, -11)
      ctx.lineTo(-5, 0)
      ctx.lineTo(-10, 11)
      ctx.closePath()
      ctx.strokeStyle = '#33200e'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = '#ffcd70'
      ctx.fill()
      ctx.restore()
    }
    for (const [index, player] of players.entries()) marker(player, colors[index]!, 2.5)
    view.rescues?.forEach((rescue, index) => {
      if (!rescue) return
      const point = players[index]!
      const x = insetX + point.x * unit / geometry.tileSize
      const y = insetY + point.y * unit / geometry.tileSize
      ctx.fillStyle = '#892f40'
      ctx.fillRect(x - 6, y - 6, 12, 12)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(x - 4, y - 1.5, 8, 3)
      ctx.fillRect(x - 1.5, y - 4, 3, 8)
    })
    panel.dataset.explored = String(seen.size)
    canvas.setAttribute('aria-label', `Minimapa · ${seen.size} casillas exploradas · ${chests.length} cofres abiertos` +
      (direction ? ` · Objetivo al ${direction}` : ''))
  }
}
