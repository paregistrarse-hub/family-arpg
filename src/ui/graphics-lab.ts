import { CLASSES, SPECIES, type ClassId, type SpeciesId } from '../content/characters.ts'
import { FOREST_EFFECTS, FOREST_ENEMY_NAMES, FOREST_POSES, type ForestEffect, type ForestEnemy, type ForestPose } from '../content/forest-enemies.ts'
import { DIRECTIONS, POSES, type Direction, type Pose } from '../graphics/animation.ts'
import type { PreviewOptions } from '../graphics/preview.ts'
import type { EnemyPreviewOptions } from '../graphics/enemy-preview.ts'
import type { GraphicsMode } from '../graphics/resources.ts'
import { find } from './dom.ts'

const LABELS: Record<Pose, string> = {
  idle: 'Reposo y respiración', move: 'Desplazamiento', basic: 'Ataque básico',
  special: 'Ataque especial', hurt: 'Recepción de daño', fall: 'Caída',
  downed: 'Derribado', revive: 'Resurrección', celebrate: 'Celebración',
}

const ORIENTATION: Record<Direction, string> = { north: 'Norte', east: 'Este', south: 'Sur', west: 'Oeste' }

const ENEMY_POSES: Record<ForestPose, string> = { idle: 'Reposo', move: 'Desplazamiento', attack: 'Ataque', death: 'Derrota' }
const EFFECT_LABELS: Record<ForestEffect, string> = {
  'shaman-heal': 'Curación', 'shaman-summon': 'Invocación', 'ent-charge': 'Embestida',
  'spider-impact': 'Impacto', 'spider-web': 'Telaraña (referencia)', 'guardian-pulse': 'Pulso',
  'guardian-beam': 'Rayo', 'guardian-roots': 'Raíces',
}

export function setupGraphicsLab(preview: (options: PreviewOptions | EnemyPreviewOptions) => void) {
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
  const enemy = find<HTMLSelectElement>('#enemy-graphics-species')
  const enemyPose = find<HTMLSelectElement>('#enemy-graphics-pose')
  const enemyDirection = find<HTMLSelectElement>('#enemy-graphics-direction')
  const enemyEffect = find<HTMLSelectElement>('#enemy-graphics-effect')
  const enemyOverlay = find('#enemy-graphics-overlay')
  species.replaceChildren(...Object.entries(SPECIES).map(([id, entry]) => new Option(entry.name, id)))
  role.replaceChildren(...Object.entries(CLASSES).map(([id, entry]) => new Option(entry.name, id)))
  pose.replaceChildren(...POSES.map(id => new Option(LABELS[id], id)))
  direction.replaceChildren(...DIRECTIONS.map(id => new Option(ORIENTATION[id], id)))
  enemy.replaceChildren(...Object.entries(FOREST_ENEMY_NAMES).map(([id, name]) => new Option(name, id)))
  enemyPose.replaceChildren(...FOREST_POSES.map(id => new Option(ENEMY_POSES[id], id)))
  enemyDirection.replaceChildren(...DIRECTIONS.map(id => new Option(ORIENTATION[id], id)))
  const refreshEffects = () => enemyEffect.replaceChildren(new Option('Sin efecto adicional', ''),
    ...FOREST_EFFECTS[enemy.value as ForestEnemy].map(id => new Option(EFFECT_LABELS[id], id)))
  refreshEffects()
  enemy.addEventListener('change', refreshEffects)
  enemyOverlay.addEventListener('click', () =>
    enemyOverlay.setAttribute('aria-pressed', String(enemyOverlay.getAttribute('aria-pressed') !== 'true')))
  find('#enemy-graphics-play').addEventListener('click', () => preview({
    enemy: enemy.value as ForestEnemy, pose: enemyPose.value as ForestPose, direction: enemyDirection.value as Direction,
    effect: (enemyEffect.value || undefined) as ForestEffect | undefined, overlay: enemyOverlay.getAttribute('aria-pressed') === 'true',
  }))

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
      const [source, state, frame, facing] = sample.split('|')
      if (source === 'enemy' || source === 'enemy-fallback') {
        const label = source === 'enemy' ? `Lateral ${facing}` : 'Provisional'
        const detail = `${ENEMY_POSES[state as ForestPose]} · Fotograma ${frame} · ${label}`
        if (status.textContent !== detail) status.textContent = detail
        status.hidden = false
        return
      }
      const label = source === 'reference' ? 'Variante compuesta de referencia' : source === 'modular' ? 'Ataque con respaldo modular' :
        source === 'final' && (facing === 'north' || facing === 'south') && state === 'move' ? 'Pose canónica · marcha vertical provisional' :
        source === 'final' ? 'Definitivo' : 'Provisional'
      const detail = `${LABELS[state as Pose]} · Fotograma ${frame} · ${label}`
      if (status.textContent !== detail) status.textContent = detail
      status.hidden = false
    },
    hide() { status.hidden = true },
  }
}
