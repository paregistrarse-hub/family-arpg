import { CLASSES, SPECIES } from '../content/characters.ts'
import { deviceKey, matchesDevice, validParty, type GameMode, type Participant } from '../domain/party.ts'
import type { Controls } from '../input/controls.ts'
import { findCheckpoint } from '../persistence/schema.ts'
import type { SaveSession } from '../persistence/repository.ts'
import { find } from './dom.ts'
import { drawPortrait } from './portraits.ts'

function fill(select: HTMLSelectElement, items: Iterable<[string, string]>, preferred?: string): void {
  const options = [...items].map(([value, name]) => new Option(name, value))
  select.replaceChildren(...options)
  if (preferred && options.some(option => option.value === preferred)) select.value = preferred
}

function field(title: string, control: HTMLSelectElement): HTMLLabelElement {
  const label = document.createElement('label')
  label.className = 'field'
  control.setAttribute('aria-label', title)
  label.append(title, control)
  return label
}

export function setupParty(controls: Controls, saves: SaveSession, start: (participants: Participant[], mode: GameMode) => void,
  openVillage: (party: Participant[]) => void, openInventory: (ids: string[], source: HTMLElement, initial?: string) => void,
  resumeDungeon: (party: Participant[]) => void) {
  const size = find<HTMLSelectElement>('#party-size')
  const container = find('#party-selectors')
  const status = find('#party-status')
  const launch = find<HTMLButtonElement>('#enter-arena')
  const laboratory = find<HTMLButtonElement>('#enter-laboratory')
  const forest = find<HTMLButtonElement>('#enter-forest')
  const village = find<HTMLButtonElement>('#enter-village')
  const resume = find<HTMLButtonElement>('#resume-expedition')
  const resumeHint = find('#party-resume-hint')
  let resumeIds: string[] | undefined
  const launches = [[launch, 'arena'], [forest, 'forest'], [laboratory, 'laboratory']] as const
  let deviceSignature = ''
  let cards: ReturnType<typeof card>[] = []

  const populated = () => saves.data.profiles.filter(profile => profile.characters.length)
  const deviceOptions = () => controls.devices.map(device => [
    deviceKey(device), device.kind === 'keyboard' ? 'Teclado' :
      `Mando #${device.index} · ${controls.connectedPad(device)?.id || 'USB'}`,
  ] as [string, string])

  function selected(card: typeof cards[number]) {
    const character = saves.data.profiles.find(profile => profile.id === card.profile.value)
      ?.characters.find(character => character.id === card.character.value)
    const device = controls.devices.find(device => deviceKey(device) === card.device.value)
    return { character, device }
  }

  function card(index: number, preferredId?: string, preferredDevice?: string) {
    const section = document.createElement('fieldset')
    const legend = document.createElement('legend')
    legend.textContent = `Jugador ${index + 1}`
    const profile = document.createElement('select')
    const character = document.createElement('select')
    const device = document.createElement('select')
    const portrait = document.createElement('canvas')
    portrait.width = portrait.height = 80
    portrait.setAttribute('aria-hidden', 'true')
    const inventory = document.createElement('button')
    inventory.type = 'button'
    inventory.textContent = 'Inventario'
    inventory.addEventListener('click', () => {
      const party = participants()
      const ids = party.length === cards.length && validParty(party) ? party.map(member => member.character.id) : [character.value]
      openInventory(ids, inventory, character.value)
    })
    section.append(legend, portrait, field('Perfil', profile), field('Personaje', character), field('Dispositivo', device), inventory)
    const result = { profile, character, device, section, portrait, inventory }

    function updateCharacter(preferred?: string) {
      const roster = saves.data.profiles.find(item => item.id === profile.value)?.characters ?? []
      fill(character, roster.map(item => [item.id, `${item.name} · ${CLASSES[item.role].name}`]), preferred)
    }

    profile.addEventListener('change', () => { updateCharacter(); validate() })
    character.addEventListener('change', validate)
    device.addEventListener('change', validate)

    const assigned = populated().find(p => p.characters.some(character => character.id === preferredId))
    fill(profile, populated().map(item => [item.id, item.name]), assigned?.id)
    updateCharacter(preferredId)
    const preference = selected(result).character?.device
    const desired = controls.devices.find(device => matchesDevice(preference, device) &&
      !cards.slice(0, index).some(card => card.device.value === deviceKey(device)))
    fill(device, [['', 'Seleccionar dispositivo'], ...deviceOptions()], preferredDevice ?? (desired && deviceKey(desired)))
    if (!preferredDevice && !desired) {
      const firstFree = controls.devices.find(device => !cards.some(card => card.device.value === deviceKey(device)))
      device.value = firstFree ? deviceKey(firstFree) : ''
    }
    return result
  }

  function participants(): Participant[] {
    return cards.flatMap(card => {
      const { character, device } = selected(card)
      return character && device ? [{ character, device }] : []
    })
  }

  function validate(): void {
    const party = participants()
    const message = !populated().length ? 'Crea primero un perfil y un personaje.' :
      party.length !== cards.length ? 'Selecciona un personaje y un dispositivo para cada jugador.' :
      !validParty(party) ? 'Cada jugador necesita un personaje y un dispositivo distintos.' : ''
    if (status.textContent !== message) status.textContent = message
    for (const [button] of launches) button.disabled = !!message
    village.disabled = !!message
    resume.hidden = resumeHint.hidden = !resumeIds
    village.classList.toggle('primary', !resumeIds)
    resume.disabled = !!message || !resumeIds || party.length !== resumeIds.length ||
      party.some(({ character }, index) => character.id !== resumeIds?.[index])
    forest.hidden = !!message || !findCheckpoint(saves.data, party.map(p => p.character.id), true)
    for (const card of cards) {
      const { character } = selected(card)
      card.inventory.disabled = !character
      const name = character?.id ?? ''
      if (card.portrait.dataset.character === name) continue
      card.portrait.dataset.character = name
      if (character) {
        card.portrait.setAttribute('title', SPECIES[character.species].name)
        drawPortrait(card.portrait, character.species)
      } else card.portrait.getContext('2d')?.clearRect(0, 0, 80, 80)
    }
  }

  function render(ids?: string[]): void {
    const previous = cards.map(card => ({ character: card.character.value, device: card.device.value }))
    const defaults = populated().flatMap(profile => profile.characters.map(character => character.id))
    cards = []
    const used = new Set<string>()
    for (let index = 0; index < Number(size.value); index++) {
      const id = ids?.[index] ?? previous[index]?.character
      const preferred = id && defaults.includes(id) ? id : defaults.find(id => !used.has(id))
      if (preferred) used.add(preferred)
      cards.push(card(index, preferred, ids ? undefined : previous[index]?.device))
    }
    container.replaceChildren(...cards.map(card => card.section))
    deviceSignature = JSON.stringify(deviceOptions())
    validate()
  }

  village.addEventListener('click', () => {
    controls.poll()
    const party = participants()
    if (party.length === cards.length && validParty(party)) openVillage(party)
    else validate()
  })
  resume.addEventListener('click', () => {
    controls.poll()
    validate()
    if (!resume.hidden && !resume.disabled) resumeDungeon(participants())
  })
  size.addEventListener('change', () => render())
  for (const [button, mode] of launches) {
    button.addEventListener('click', () => {
      controls.poll()
      const party = participants()
      if (party.length === cards.length && validParty(party)) start(party, mode)
      else validate()
    })
  }


  return {
    show(ids?: string[], resumeMode?: GameMode) {
      controls.poll()
      resumeIds = resumeMode === 'dungeon' && ids?.length ? [...ids] : undefined
      if (ids?.length) size.value = String(ids.length)
      render(ids)
      if (!resume.hidden && !resume.disabled) resume.focus()
      else if (resumeMode === 'forest' && !forest.hidden) forest.focus()
      else size.focus()
    },
    refresh() {
      const signature = JSON.stringify(deviceOptions())
      if (signature === deviceSignature) return
      deviceSignature = signature
      for (const card of cards) {
        const previous = card.device.value
        fill(card.device, [['', 'Seleccionar dispositivo'], ...deviceOptions()], previous)
      }
      validate()
    },
  }
}
