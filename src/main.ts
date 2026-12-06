import Phaser from 'phaser'
import { HEIGHT, WIDTH } from './game/arena.ts'
import { ArenaScene } from './game/arena-scene.ts'
import { Controls, PAD_SLOTS } from './input/controls.ts'
import { setupDiagnostics } from './ui/diagnostics.ts'
import { find } from './ui/dom.ts'
import { createHud } from './ui/hud.ts'
import './style.css'

const host = find('#game')
const controls = new Controls()
const hud = createHud()
const arena = new ArenaScene(controls, hud.show)

new Phaser.Game({
  type: Phaser.AUTO,
  parent: host,
  width: WIDTH,
  height: HEIGHT,
  scene: [arena],
  banner: false,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
  input: { keyboard: false, mouse: false, touch: false },
  backgroundColor: '#111d27',
})

function focusGame(): void {
  host.focus({ preventScroll: true })
}

setupDiagnostics(controls, paused => {
  controls.suspend(paused)
  if (paused) {
    arena.persist()
    arena.scene.pause()
  } else arena.scene.resume()
})

for (const id of ['#restart', '#play-again']) {
  find(id).addEventListener('click', () => {
    arena.restartRound()
    focusGame()
  })
}
host.addEventListener('pointerdown', focusGame)
window.addEventListener('pagehide', () => arena.persist())
document.addEventListener('visibilitychange', () => {
  if (document.hidden) arena.persist()
})

window.setInterval(() => {
  controls.poll()
  hud.showDevices(PAD_SLOTS.map(slot => {
    const pad = controls.pad(slot)
    if (!pad) return false
    const profile = controls.profile(slot, pad)
    if (profile.attacks || profile.stick || profile.dpad) return 'custom'
    return pad.mapping === 'standard' ? 'standard' : 'raw'
  }))
}, 250)

const fullscreen = find<HTMLButtonElement>('#fullscreen')
const fullscreenLabel = find('#fullscreen-label')
fullscreen.disabled = !document.fullscreenEnabled
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    fullscreenLabel.textContent = 'Pantalla completa no disponible'
  }
  focusGame()
})
document.addEventListener('fullscreenchange', () => {
  fullscreenLabel.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'
})
