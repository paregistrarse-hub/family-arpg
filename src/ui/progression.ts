import { type AttackKind } from '../content/combat.ts'
import { CLASSES, SPECIES, type ClassId, type SpeciesId } from '../content/characters.ts'
import { ATTRIBUTES, ATTRIBUTE_LABELS, PROGRESSION, type Attribute } from '../content/progression.ts'
import { SKILLS } from '../content/skills.ts'
import { activeSkill, allocate, deriveStats, pointBudget, resetAttributes, selectSkill, xpToNext } from '../domain/progression.ts'
import type { Character } from '../domain/roster.ts'

function element<T extends keyof HTMLElementTagNameMap>(tag: T, text?: string): HTMLElementTagNameMap[T] {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  return node
}

function labeledSelect(label: string, options: HTMLOptionElement[]): [HTMLLabelElement, HTMLSelectElement] {
  const field = element('label', label)
  field.className = 'field'
  const select = element('select')
  select.setAttribute('aria-label', label)
  select.replaceChildren(...options)
  field.append(select)
  return [field, select]
}

function button(label: string, action: () => void): HTMLButtonElement {
  const control = element('button', label)
  control.type = 'button'
  control.addEventListener('click', action)
  return control
}

export function mountProgression(
  target: HTMLElement, initial: Character, commit: (character: Character) => void, practice = false,
): void {
  let character = initial
  const summary = element('p')
  const stats = element('p')
  const attributesHeading = element('h3', 'Atributos')
  const attributes = element('div')
  attributes.className = 'attribute-controls'
  const skills = element('div')
  skills.className = 'loadout-controls'
  const catalog = element('details')
  catalog.append(element('summary', 'Catálogo de habilidades'))
  const list = element('ul')
  catalog.append(list)
  const simulation = element('div')
  simulation.className = 'loadout-controls'
  target.replaceChildren(simulation, summary, stats, attributesHeading, attributes, skills, catalog)

  function set(next: Character): void {
    if (next === character) return
    character = next
    commit(next)
    render()
  }

  if (practice) {
    const [levelField, level] = labeledSelect('Nivel simulado', Array.from({ length: PROGRESSION.maxLevel }, (_, index) =>
      new Option(String(index + 1), String(index + 1))))
    const [roleField, role] = labeledSelect('Clase simulada', Object.entries(CLASSES).map(([id, entry]) => new Option(entry.name, id)))
    const [speciesField, species] = labeledSelect('Especie simulada', Object.entries(SPECIES).map(([id, entry]) => new Option(entry.name, id)))
    level.value = String(character.progression.level)
    role.value = character.role
    species.value = character.species
    level.addEventListener('change', () => {
      const currentLevel = Number(level.value)
      const next = { ...character, progression: { level: currentLevel, xp: 0, points: pointBudget(currentLevel) } }
      set({ ...next, skills: { basic: activeSkill(next, 'basic').id, special: activeSkill(next, 'special').id } })
    })
    role.addEventListener('change', () => set({ ...character, role: role.value as ClassId, skills: {} }))
    species.addEventListener('change', () => set({ ...character, species: species.value as SpeciesId }))
    simulation.append(levelField, roleField, speciesField)
  } else simulation.hidden = true

  function adjust(key: Attribute, delta: 1 | -1): void {
    if (!practice) {
      set(allocate(character, key, delta))
    } else {
      const value = (character.attributes[key] ?? 0) + delta
      if (value >= 0 && value <= PROGRESSION.maxAllocation) {
        set({ ...character, attributes: { ...character.attributes, [key]: value } })
      }
    }
  }

  const rows = ATTRIBUTES.map(key => {
    const row = element('div')
    const label = element('span', ATTRIBUTE_LABELS[key])
    const value = element('output')
    const minus = button('−', () => adjust(key, -1))
    const plus = button('+', () => adjust(key, 1))
    minus.setAttribute('aria-label', `Restar punto de ${ATTRIBUTE_LABELS[key]}`)
    plus.setAttribute('aria-label', `Asignar punto a ${ATTRIBUTE_LABELS[key]}`)
    row.append(label, value, minus, plus)
    attributes.append(row)
    return { key, value, minus, plus }
  })
  const reset = button('Redistribuir puntos', () => set(resetAttributes(character)))
  attributes.append(reset)
  const kinds = ['basic', 'special'] as const
  const selectors = kinds.map(kind => {
    const [field, select] = labeledSelect(kind === 'basic' ? 'Ataque básico activo' : 'Ataque especial activo', [])
    select.addEventListener('change', () => set(selectSkill(character, kind, select.value)))
    skills.append(field)
    return { kind, select }
  })

  function render(): void {
    const { level, xp, points } = character.progression
    const toNext = xpToNext(level)
    const derived = deriveStats(character)
    summary.textContent = `Nivel ${level} · ${toNext ? `${xp}/${toNext} XP` : 'Nivel máximo'}${practice ? ' · Práctica' : ` · ${points} puntos disponibles`}`
    stats.textContent = `Vida ${derived.life} · Maná ${derived.mana} · Mitigación ${pct(derived.defense)} · Crítico ${pct(derived.critical)} · Recarga −${pct(derived.haste)}`
    for (const { key, value, minus, plus } of rows) {
      const assigned = character.attributes[key] ?? 0
      value.textContent = `${derived.attributes[key]} (${assigned} asignados)`
      minus.disabled = assigned === 0
      plus.disabled = assigned >= PROGRESSION.maxAllocation || (!practice && points === 0)
    }
    reset.disabled = ATTRIBUTES.every(key => !character.attributes[key])

    for (const { kind, select } of selectors) {
      select.replaceChildren(...SKILLS[character.role].filter(skill => skill.kind === kind).map(skill => {
        const option = new Option(skill.level > level ? `${skill.name} · Nivel ${skill.level}` : skill.name, skill.id)
        option.disabled = skill.level > level
        return option
      }))
      select.value = activeSkill(character, kind).id
    }
    list.replaceChildren(...SKILLS[character.role].map(skill => {
      const row = element('li')
      const kind: AttackKind = skill.kind
      const title = element('strong', `${skill.name} · ${kind === 'basic' ? 'Básico' : 'Especial'} · Nivel ${skill.level}`)
      const stats = element('span', `${skill.level > level ? 'Bloqueada' : 'Desbloqueada'} · Daño ${Math.round(skill.damage * derived.damage[kind])} por impacto · ${skill.cost} PM`)
      row.append(title, stats, element('p', skill.description))
      return row
    }))
  }
  render()
}

const pct = (value: number) => `${(100 * value).toFixed(1).replace('.', ',')} %`
