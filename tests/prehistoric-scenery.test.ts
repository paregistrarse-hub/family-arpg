import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = (path: string) => readFileSync(new URL('../art-reference/prehistoria-093/L05B/' + path, import.meta.url))
const json = (path: string) => JSON.parse(read(path).toString('utf8'))

test('L05B registra 195 recursos de escenario en los cinco biomas de Prehistoria', () => {
  let total = 0
  for (let phase = 1; phase <= 5; phase++) {
    const id = 'prehistoria-fase-' + phase
    const layout = json(id + '/layout.json')
    assert.equal(layout.phase, id)
    const keys = new Set<string>()
    for (const [atlas, refs] of [
      ['terrain', Object.values(layout.materials).flat()], ['edges', layout.edgeOverlays],
      ['walls', layout.wallSegments], ['props', layout.props],
      ['landmarks', layout.landmarks.map((mark: { frame: string }) => mark.frame)],
    ] as [string, string[]][]) {
      const png = read(id + '/' + atlas + '.png')
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
      const w = png.readUInt32BE(16), h = png.readUInt32BE(20)
      assert(w > 0 && h > 0 && w <= 2048 && h <= 2048, id)
      const frames = json(id + '/' + atlas + '.json').frames as Record<string, { frame: { x: number; y: number; w: number; h: number } }>
      for (const k of refs) assert(Object.hasOwn(frames, k), k)
      for (const [k, { frame }] of Object.entries(frames)) {
        assert(k.startsWith(layout.biome + '/'), k)
        assert(!keys.has(k), k)
        const { x, y, w: cw, h: ch } = frame
        assert(x >= 0 && y >= 0 && cw > 0 && ch > 0 && x + cw <= w && y + ch <= h, k)
        keys.add(k)
      }
    }
    assert.equal(keys.size, 39)
    assert.equal(layout.assets.length, keys.size)
    for (const { frame, pivot } of layout.assets) {
      assert(keys.has(frame), frame)
      assert(pivot.x >= 0 && pivot.x <= 1 && pivot.y >= 0 && pivot.y <= 1, frame)
    }
    total += keys.size
  }
  assert.equal(total, 195)
})
