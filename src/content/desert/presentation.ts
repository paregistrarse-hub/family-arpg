import type { Rectangle } from '../maps/types.ts'

/** Gate coordinates are the center of the collision rectangle. */
export function desertGatePanels(gate: Rectangle) {
  const vertical = gate.height >= gate.width
  const length = vertical ? gate.height : gate.width
  const depth = vertical ? gate.width : gate.height
  const count = Math.max(1, Math.ceil(length / 104))
  const span = length / count
  const width = Math.min(span * .96, depth * .88 * 82 / 100)
  return Array.from({ length: count }, (_, i) => {
    const at = (i + .5) * span - length / 2
    return { x: vertical ? 0 : at, y: vertical ? at : 0, width,
      rotation: vertical ? Math.PI / 2 : 0 }
  })
}
