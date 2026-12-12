import type { Rectangle } from '../maps/types.ts'

/** Tile rectangles are centered; the local x axis always spans the corridor. */
export function candyGateLayout(gate:Rectangle) {
  const vertical=gate.height>gate.width
  const length=vertical?gate.height:gate.width
  const depth=vertical?gate.width:gate.height
  const count=Math.max(1,Math.ceil(length/100))
  return {x:gate.x,y:gate.y,rotation:vertical?Math.PI/2:0,length,depth,
    count,span:length/count,rail:Math.min(depth*.7,74)}
}
