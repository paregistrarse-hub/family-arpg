import type Phaser from 'phaser'
import type { Rectangle } from '../content/maps/types.ts'
import { desertGatePanels } from '../content/desert/presentation.ts'
import { desertImage } from '../graphics/campaign-art.ts'

/** Center the gate on its real blocked footprint. Repeat proportionate panels. */
export function desertGate(scene: Phaser.Scene, gate: Rectangle) {
  const group = scene.add.container(gate.x, gate.y).setDepth(1).setName('desert-gate')
  const { width, height } = gate
  const g = scene.add.graphics()
  g.fillStyle(0x30251e, .46).fillRect(-width / 2, -height / 2, width, height)
  g.lineStyle(3, 0xd4a75d, .88).strokeRect(-width / 2 + 2, -height / 2 + 2, width - 4, height - 4)
  group.add(g)
  for (const panel of desertGatePanels(gate)) {
    const image = desertImage(scene, panel, 'gate-bars', panel.width)
    if (image) group.add(image.setRotation(panel.rotation))
    else {
      const rail = scene.add.graphics({ x: panel.x, y: panel.y })
      rail.fillStyle(0x51392a, .95).fillRoundedRect(-panel.width / 2, -panel.width * .35, panel.width, panel.width * .7, 5)
      rail.lineStyle(3, 0xe7be77, .92)
      for (let x = -panel.width * .4; x <= panel.width * .41; x += panel.width * .2)
        rail.lineBetween(x, -panel.width * .3, x, panel.width * .3)
      group.add(rail.setRotation(panel.rotation))
    }
  }
  return group
}
