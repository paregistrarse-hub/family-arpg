import { CLASSES, SPECIES, type ClassId, type SpeciesId } from '../content/characters.ts'
import { DIRECTIONS, POSES, type Direction, type Pose } from '../graphics/animation.ts'
import type { PreviewOptions } from '../graphics/preview.ts'
import type { GraphicsMode } from '../graphics/resources.ts'
import { find } from './dom.ts'

const LABELS: Record<Pose, string> = {
  idle: 'Reposo y respiración', move: 'Desplazamiento', basic: 'Ataque básico',
  special: 'Ataque especial', hurt: 'Recepción de daño', fall: 'Caída',
  downed: 'Derribado', revive: 'Resurrección', celebrate: 'Celebración',
}

const ORIENTATION: Record<Direction, string> = { north: 'Norte', east: 'Este', south: 'Sur', west: 'Oeste' }

export function setupGraphicsLab(preview: (options: PreviewOptions) => void) {
  const species = find<HTMLSelectElement>('#graphics-species')
  const role = find<HTMLSelectElement>('#graphics-class')
  const pose = find<HTMLSelectElement>('#graphics-pose')
  const direction = find<HTMLSelectElement>('#graphics-direction')
  const speed = find<HTMLSelectElement>('#graphics-speed')
  const design = find<HTMLSelectElement>('#graphics-design')
  const effect = find<HTMLSelectElement>('#graphics-effect')
  const mode = find<HTMLSelectElement>('#graphics-mode')
  const overlay = find('#graphics-overlay')
  const status = find('#graphics-preview-status')
  species.replaceChildren(...Object.entries(SPECIES).map(([id, entry]) => new Option(entry.name, id)))
  role.replaceChildren(...Object.entries(CLASSES).map(([id, entry]) => new Option(entry.name, id)))
  pose.replaceChildren(...POSES.map(id => new Option(LABELS[id], id)))
  direction.replaceChildren(...DIRECTIONS.map(id => new Option(ORIENTATION[id], id)))

  overlay.addEventListener('click', () => overlay.setAttribute('aria-pressed', String(overlay.getAttribute('aria-pressed') !== 'true')))
  find('#graphics-play').addEventListener('click', () => preview({
    species: species.value as SpeciesId, role: role.value as ClassId, pose: pose.value as Pose,
    reference: design.value === 'reference', effect: effect.value || undefined,
    direction: direction.value as Direction, speed: Number(speed.value), overlay: overlay.getAttribute('aria-pressed') === 'true',
  }))

  return {
    effects(ids: string[]) {
      const previous = effect.value
      if (effect.options.length === ids.length + 1) return
      effect.replaceChildren(new Option('Sin efecto adicional', ''), ...ids.map(id => new Option(id, id)))
      if (ids.includes(previous)) effect.value = previous
    },
    mode: (): GraphicsMode => mode.value === 'provisional' ? 'provisional' : 'final',
    show(sample: string) {
      const [source, state, frame] = sample.split('|')
      const label = source === 'reference' ? 'Variante compuesta de referencia' : source === 'modular' ? 'Ataque con respaldo modular' :
        source === 'final' ? 'Definitivo' : 'Provisional'
      const detail = `${LABELS[state as Pose]} · Fotograma ${frame} · ${label}`
      if (status.textContent !== detail) status.textContent = detail
      status.hidden = false
    },
    hide() { status.hidden = true },
  }
}
