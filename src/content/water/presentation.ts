import type { Rectangle } from '../maps/types.ts'
/** The 92×91 atlas tile must retain its native ratio and fit the physical rectangle. */
export function waterGatePanels(gate:Rectangle){
  const vertical=gate.height>=gate.width,length=vertical?gate.height:gate.width,
    depth=vertical?gate.width:gate.height
  const count=Math.max(1,Math.ceil(length/109)),span=length/count
  const width=Math.min(span*.98,depth*.95*92/91)
  return Array.from({length:count},(_,i)=>{
    const at=((i+.5)/count-.5)*length
    return {x:vertical?0:at,y:vertical?at:0,width,height:width*91/92,
      rotation:vertical?Math.PI/2:0}
  })
}
