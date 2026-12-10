import Phaser from 'phaser'
import type { DungeonMap, Point } from '../content/maps/types.ts'
import { walkableTile } from '../domain/map-geometry.ts'
import { qa03Texture } from './qa03-terrain.ts'
import { actorDepth } from './animation.ts'

const basalt = 'meteor-canyon/terrain/basalt-slabs'
const basaltVariants = [basalt, ...['01','02','03'].map(n=>basalt+'-qa03-'+n)]
const categories = ['terrain', 'edges', 'walls', 'props', 'landmarks'] as const
type Category = typeof categories[number]
const assets = import.meta.glob<string>('/art-reference/prehistoria-093/L05B/prehistoria-fase-*/*.{png,json}', {
  eager: true, import: 'default', query: '?url',
})
const base = '/art-reference/prehistoria-093/L05B/'
const key = (phase: string, category: string) => 'prehistoric-scenery:' + phase + ':' + category
function phaseFor(map: DungeonMap): string | undefined {
  // The isolated Tríada mastery borrows the final arena; it is not a sixth campaign phase.
  if (map.id === 'prehistoria-reto-dominio') return 'prehistoria-fase-5'
  return /^(prehistoria-fase-[1-5])(?:-|$)/.exec(map.id)?.[1]
}

interface Layout {
  phase: string
  materials: { ground: string[]; path: string[]; secondary: string[]; water?: string[]; lava?: string[] }
  edgeOverlays: string[]
  wallSegments: string[]
  props: string[]
  landmarks: { frame: string }[]
  lighting: { color: string; strength: number }
  assets: { frame: string; pivot: { x: number; y: number } }[]
}

export function preloadPrehistoricScenery(scene: Phaser.Scene, map: DungeonMap): void {
  const phase = phaseFor(map)
  if (!phase) return
  const path = base + phase + '/'
  const layout = assets[path + 'layout.json']
  if (layout && !scene.cache.json.exists(key(phase, 'layout'))) scene.load.json(key(phase, 'layout'), layout)
  for (const category of categories) {
    const k = key(phase, category), image = assets[path + category + '.png'], data = assets[path + category + '.json']
    if (image && data && !scene.textures.exists(k)) scene.load.atlas(k, image, data)
  }
}

function hash(x: number, y: number): number {
  const n = Math.imul(x + 37, 0x7feb352d) ^ Math.imul(y + 17, 0x846ca68b)
  return Math.imul(n ^ (n >>> 16), 0x9e3779b1) >>> 0
}

function choice<T>(arr: readonly T[], i: number): T | undefined { return arr[i % arr.length] }
function draw(ctx: CanvasRenderingContext2D, frame: Phaser.Textures.Frame | undefined, x: number, y: number, w: number, h: number): void {
  if (!frame) return
  ctx.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, x, y, w, h)
}

interface Decoration {
  image: Phaser.GameObjects.Image
  shadow: Phaser.GameObjects.Ellipse
  alpha: number
  left: number
  top: number
  right: number
  bottom: number
}

/** Rendering only. Walkable tiles, blocked scenery and current hazards remain owned by map/encounter logic. */
export class PrehistoricScenery {
  private readonly atlases = new Map<Category, Phaser.Textures.Texture>()
  private readonly byFrame = new Map<string, Phaser.Textures.Frame>()
  private readonly feathered = new Map<string, HTMLCanvasElement>()
  private readonly pivots = new Map<string, { x: number; y: number }>()
  private readonly layout?: Layout
  private readonly phase?: string
  private readonly props: Decoration[] = []
  private readonly open: Uint8Array
  private readonly path: Uint8Array
  readonly landmarks = new Set<string>()

  constructor(private readonly scene: Phaser.Scene, private readonly map: DungeonMap) {
    this.phase = phaseFor(map)
    const { columns, rows, tileSize } = map.geometry
    this.open = new Uint8Array(columns * rows)
    this.path = new Uint8Array(columns * rows)
    const phase = this.phase
    if (!phase) return
    const layout = scene.cache.json.get(key(phase, 'layout')) as Layout | undefined
    if (layout?.phase === phase) {
      this.layout = layout
      for (const a of layout.assets) this.pivots.set(a.frame, a.pivot)
      for (const category of categories) {
        const k = key(phase, category)
        if (!scene.textures.exists(k)) continue
        const texture = scene.textures.get(k)
        this.atlases.set(category, texture)
        texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
        for (const name of texture.getFrameNames()) this.byFrame.set(name, texture.get(name))
      }
    }
    const supplemental = qa03Texture(scene,map)
    if(supplemental) for(const name of supplemental.getFrameNames()) this.byFrame.set(name,supplemental.get(name))
    for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
      const o = row * columns + col
      this.open[o] = Number(walkableTile(map.geometry, col, row))
      if (this.open[o]) {
        const x = (col + .5) * tileSize, y = (row + .5) * tileSize
        this.path[o] = Number(map.paths.some(path => path.some((b, i) => {
          const a = path[i - 1]
          if (!a) return false
          const dx = b.x - a.x, dy = b.y - a.y
          const ratio = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / ((dx * dx + dy * dy) || 1)))
          return (x - a.x - ratio * dx) ** 2 + (y - a.y - ratio * dy) ** 2 < (.82 * tileSize) ** 2
        })))
      }
    }
    if (!this.layout) return
    for (const landmark of map.landmarks) {
      const id = landmark.assetId
      if (!id || !this.layout.landmarks.some(a => a.frame === id)) continue
      // An active portal is visually owned by the portal state, not by scenery.
      if (id.endsWith('/bone-portal')) continue
      if (this.decorate('landmarks', id, landmark.position, tileSize * 2.5, .95)) this.landmarks.add(id)
    }
    // Place vegetation/ruins against blocked terrain, never in the clear combat lane.
    // Stable variation across zooms/restarts; cap scene object count independently of map size.
    let index = 0
    const countLimit = Math.min(84, Math.ceil(columns * rows / 9))
    const candidates: { col: number; row: number; seed: number }[] = []
    for (let row = 1; row < rows - 1; row++) for (let col = 1; col < columns - 1; col++) {
      if (this.isOpen(col, row) || !this.edge(col, row)) continue
      const x = (col + .5) * tileSize, y = (row + .7) * tileSize
      if (map.landmarks.some(a => Math.hypot(a.position.x - x, a.position.y - y) < tileSize * 1.65)) continue
      candidates.push({ col, row, seed: hash(col, row) })
    }
    const selected = new Set<string>()
    for (const { col, row, seed } of candidates.sort((a, b) => a.seed - b.seed)) {
      if (index >= countLimit) break
      if (selected.has((col - 1) + ':' + row) || selected.has((col + 1) + ':' + row) ||
          selected.has(col + ':' + (row - 1)) || selected.has(col + ':' + (row + 1))) continue
      const walls = this.isOpen(col, row + 1) && index % 4 === 0
      const pool = walls ? this.layout.wallSegments.filter(f => !/(bridge|stairs|steps|arch)/.test(f)) :
        this.layout.props.filter(f => !/(pool|vent|bridge|nest|crater|fence|pond)/.test(f))
      const id = choice(pool, index)
      if (!id) continue
      const at = { x: (col + .5 + ((seed >>> 12) % 17 - 8) * .012) * tileSize, y: (row + .75) * tileSize }
      if (this.decorate(walls ? 'walls' : 'props', id, at, tileSize * (walls ? 1.05 : .72), walls ? .9 : .87)) {
        selected.add(col + ':' + row)
        index++
      }
    }
  }

  private isOpen(col: number, row: number): boolean {
    const { columns, rows } = this.map.geometry
    return col >= 0 && col < columns && row >= 0 && row < rows && this.open[row * columns + col] === 1
  }

  private edge(col: number, row: number): boolean {
    return this.isOpen(col, row - 1) || this.isOpen(col, row + 1) || this.isOpen(col - 1, row) || this.isOpen(col + 1, row)
  }

  private decorate(category: Category, id: string, { x, y }: Point, width: number, alpha: number): boolean {
    const texture = this.atlases.get(category), pivot = this.pivots.get(id)
    if (!texture?.has(id) || !pivot) return false
    const frame = texture.get(id)
    const height = width * frame.realHeight / frame.realWidth
    const image = this.scene.add.image(x, y, texture.key, id).setName('prehistoric-scenery:' + id)
      .setOrigin(pivot.x, pivot.y).setDisplaySize(width, height)
      .setAlpha(alpha).setDepth(actorDepth(y) - .0003)
    const shadow = this.scene.add.ellipse(x, y + 3, width * .74, width * .19, 0x110e10, .31).setDepth(-2.2)
    const left = x - width * pivot.x, top = y - height * pivot.y
    this.props.push({ image, shadow, alpha, left, top, right: left + width, bottom: top + height })
    return true
  }

  private variation(frame: Phaser.Textures.Frame, side: number): HTMLCanvasElement | undefined {
    const key = side + ':' + frame.name
    const old = this.feathered.get(key)
    if (old) return old
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = side
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    draw(ctx,frame,0,0,side,side)
    ctx.globalCompositeOperation = 'destination-in'
    for (const vertical of [false,true]) {
      const ramp = ctx.createLinearGradient(0,0,vertical?0:side,vertical?side:0)
      ramp.addColorStop(0,'rgba(0,0,0,0)')
      ramp.addColorStop(.24,'rgba(0,0,0,1)')
      ramp.addColorStop(.76,'rgba(0,0,0,1)')
      ramp.addColorStop(1,'rgba(0,0,0,0)')
      ctx.fillStyle = ramp
      ctx.fillRect(0,0,side,side)
    }
    this.feathered.set(key,canvas)
    return canvas
  }

  paint(ctx: CanvasRenderingContext2D, startX: number, startY: number, width: number, height: number, side: number): void {
    const { geometry, regions } = this.map
    const palette = regions[0]?.palette
    const layout = this.layout
    ctx.imageSmoothingEnabled = false
    for (let row = startY; row < startY + height / side; row++) for (let col = startX; col < startX + width / side; col++) {
      const x = (col - startX) * side, y = (row - startY) * side
      const seed = hash(col, row)
      const open = this.isOpen(col, row), onPath = this.path[row * geometry.columns + col] === 1
      const edge = this.edge(col, row)
      ctx.fillStyle = (open ? onPath ? palette?.path : palette?.ground : palette?.shade) ?? '#191719'
      ctx.fillRect(x, y, side, side)
      if (layout) {
        const useLiquid = layout.materials.water && (seed & 3) < 3
        // Never paint lava-looking tiles in an unrelated walkable area; animated lava is placed by hazard logic.
        const group = open
          ? onPath && (seed & 3) !== 1 ? layout.materials.path : layout.materials.ground
          : useLiquid ? layout.materials.water! : layout.materials.secondary
        const id = choice(group, seed >>> 3)
        const common = open ? layout.materials.path[0] ?? layout.materials.ground[0] :
          (useLiquid ? layout.materials.water : layout.materials.secondary)?.[0]
        const variationId = common === basalt && this.map.id === 'prehistoria-fase-3'
          ? basaltVariants[(seed >>> 12) & 3] : common
        const baseId = variationId && this.byFrame.has(variationId) ? variationId : common
        const baseFrame = baseId && this.byFrame.get(baseId)
        // Mirror the same base at shared edges rather than juxtaposing unrelated crops.
        const flipX = col % 2 === 1, flipY = row % 2 === 1
        ctx.save()
        ctx.translate(x + (flipX ? side : 0),y + (flipY ? side : 0))
        ctx.scale(flipX ? -1 : 1,flipY ? -1 : 1)
        if (baseFrame) draw(ctx,baseFrame,0,0,side,side)
        const detail = id && id !== common && id !== baseId && this.byFrame.get(id)
        if (detail) {
          const variation = this.variation(detail,side)
          if (variation) {
            ctx.globalAlpha = onPath ? .29 : .60
            ctx.drawImage(variation,0,0)
          }
        }
        ctx.restore()
        if (open && !onPath && (seed & 7) === 0 &&
          (!this.isOpen(col - 1, row) || !this.isOpen(col + 1, row) || !this.isOpen(col, row - 1) || !this.isOpen(col, row + 1))) {
          const overlay = choice(layout.edgeOverlays, seed >>> 5)
          if (overlay) {
            ctx.globalAlpha = .5
            draw(ctx, this.byFrame.get(overlay), x, y, side, side)
            ctx.globalAlpha = 1
          }
        }
        ctx.fillStyle = open ? layout.lighting.color : palette?.shade ?? '#141119'
        ctx.globalAlpha = open ? layout.lighting.strength : edge ? .43 : .65
        ctx.fillRect(x, y, side, side)
        ctx.globalAlpha = 1
      }
      if (open) {
        // A reliable visual edge marks blocked neighbours even with missing/cropped decorative art.
        ctx.fillStyle = palette?.shade ?? '#191519'
        ctx.globalAlpha = .45
        const rim = Math.max(2, Math.round(side * .075))
        if (!this.isOpen(col, row - 1)) ctx.fillRect(x, y, side, rim)
        if (!this.isOpen(col, row + 1)) ctx.fillRect(x, y + side - rim, side, rim)
        if (!this.isOpen(col - 1, row)) ctx.fillRect(x, y, rim, side)
        if (!this.isOpen(col + 1, row)) ctx.fillRect(x + side - rim, y, rim, side)
        ctx.globalAlpha = 1
      }
    }
  }

  update(camera: Phaser.Cameras.Scene2D.Camera, _elapsed: number, players: readonly Point[]): void {
    const view = camera.worldView
    if (view.width <= 0 || view.height <= 0) return
    for (const { image, shadow, alpha, left, right, top, bottom } of this.props) {
      const visible = view.right >= left && view.left <= right && view.bottom >= top && view.top <= bottom
      if (image.visible !== visible) { image.setVisible(visible); shadow.setVisible(visible) }
      if (visible) {
        const clear = players.some(({ x, y }) => x > left - 12 && x < right + 12 && y > top - 8 && y < image.y + 4)
        const target = clear ? .24 : alpha
        if (image.alpha !== target) image.setAlpha(target)
      }
    }
  }

  destroy(): void {
    for (const { image, shadow } of this.props) { image.destroy(); shadow.destroy() }
    this.props.length = 0
    this.byFrame.clear()
    this.feathered.clear()
    this.atlases.clear()
    if (!this.phase) return
    for (const category of categories) {
      const k = key(this.phase, category)
      if (this.scene.textures.exists(k)) this.scene.textures.remove(k)
    }
    this.scene.cache.json.remove(key(this.phase, 'layout'))
  }
}
