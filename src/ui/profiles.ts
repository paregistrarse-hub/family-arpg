import { CLASSES, COLORS, SPECIES, type ClassId, type SpeciesId } from '../content/characters.ts'
import { addCharacter, addProfile, MAX_CHARACTERS } from '../domain/roster.ts'
import type { SaveSession } from '../persistence/repository.ts'
import { mountProgression } from './progression.ts'
import { find } from './dom.ts'
import { drawPortrait } from './portraits.ts'

export function setupProfiles(saves: SaveSession, announce: (message: string) => void,
  openInventory: (ids: string[], source: HTMLElement) => void) {
  const screen = find('#profiles-screen')
  const select = find<HTMLSelectElement>('#profile-select')
  const profileName = find<HTMLInputElement>('#profile-name')
  const form = find<HTMLFormElement>('#character-form')
  const characterName = find<HTMLInputElement>('#character-name')
  const species = find<HTMLSelectElement>('#species')
  const role = find<HTMLSelectElement>('#role')
  const color = find<HTMLSelectElement>('#color')
  const list = find('#character-list')
  const dialog = find<HTMLDialogElement>('#character-progression')
  let selectedCharacter: string | undefined
  dialog.addEventListener('close', () => {
    render()
    list.querySelector<HTMLButtonElement>(`[data-character="${selectedCharacter}"]`)?.focus()
  })

  species.replaceChildren(...Object.entries(SPECIES).map(([id, entry]) => new Option(entry.name, id)))
  role.replaceChildren(...Object.entries(CLASSES).map(([id, entry]) => new Option(entry.name, id)))
  color.replaceChildren(...COLORS.map(([name, value]) => new Option(name, value)))

  function preview(): void {
    if (screen.hidden || form.hidden) return
    const choice = species.value as SpeciesId
    find('#preview-species').textContent = SPECIES[choice].name
    find('#preview-role').textContent = CLASSES[role.value as ClassId].name
    drawPortrait(find<HTMLCanvasElement>('#character-preview'), choice)
  }
  for (const control of [species, role, color]) control.addEventListener('change', preview)

  function render(preferred = select.value): void {
    select.replaceChildren(...saves.data.profiles.map(profile => new Option(profile.name, profile.id)))
    if (saves.data.profiles.some(profile => profile.id === preferred)) select.value = preferred
    const profile = saves.data.profiles.find(profile => profile.id === select.value)
    select.disabled = !profile
    if (!profile) select.add(new Option('Aún no hay perfiles'))
    const characters = profile?.characters ?? []
    list.replaceChildren(...characters.map(character => {
      const item = document.createElement('li')
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 52
      canvas.setAttribute('aria-hidden', 'true')
      if (!screen.hidden) drawPortrait(canvas, character.species)
      const details = document.createElement('div')
      const name = document.createElement('strong')
      name.textContent = character.name
      const text = document.createElement('span')
      text.textContent = `${SPECIES[character.species].name} · ${CLASSES[character.role].name} · Nivel ${character.progression.level}`
      details.append(name, text)
      const edit = document.createElement('button')
      edit.type = 'button'
      edit.textContent = 'Progresión'
      edit.setAttribute('aria-label', `Progresión de ${character.name}`)
      edit.dataset.character = character.id
      edit.addEventListener('click', () => {
        selectedCharacter = character.id
        find('#character-progression-title').textContent = character.name
        mountProgression(find('#character-progression-panel'), character, next => {
          const profiles = saves.data.profiles.map(profile => profile.characters.some(member => member.id === next.id) ? {
            ...profile, characters: profile.characters.map(member => member.id === next.id ? next : member),
          } : profile)
          void saves.update({ ...saves.data, profiles }).then(saved => {
            if (!saved) announce('No se pudo guardar la progresión. Exporta una copia para conservarla.')
          })
        })
        dialog.showModal()
      })
      const inventory = document.createElement('button')
      inventory.type = 'button'
      inventory.textContent = 'Inventario'
      inventory.setAttribute('aria-label', `Inventario de ${character.name}`)
      inventory.addEventListener('click', () => openInventory([character.id], inventory))
      const actions = document.createElement('div')
      actions.className = 'toolbar'
      actions.append(edit, inventory)
      item.append(canvas, details, actions)
      return item
    }))
    find('#roster-title').textContent = `Personajes · ${characters.length}/${MAX_CHARACTERS}`
    form.hidden = !profile || characters.length >= MAX_CHARACTERS
    preview()
  }

  function store(profiles: typeof saves.data.profiles, message: string): void {
    void saves.update({ ...saves.data, profiles }).then(saved => {
      announce(saved ? message : `${message} Guarda una copia JSON para conservarlo.`)
    })
  }

  select.addEventListener('change', () => render())
  find('#profile-form').addEventListener('submit', event => {
    event.preventDefault()
    try {
      const id = crypto.randomUUID()
      store(addProfile(saves.data.profiles, profileName.value, id), 'Perfil creado.')
      profileName.value = ''
      render(id)
      characterName.focus()
    } catch (error) {
      announce((error as Error).message)
    }
  })
  form.addEventListener('submit', event => {
    event.preventDefault()
    try {
      store(addCharacter(saves.data.profiles, select.value, {
        name: characterName.value, species: species.value as SpeciesId, role: role.value as ClassId, color: color.value,
      }, crypto.randomUUID()), 'Personaje creado.')
      characterName.value = ''
      render()
      if (form.hidden) select.focus()
      else characterName.focus()
    } catch (error) {
      announce((error as Error).message)
    }
  })
  return { render, focus: () => (select.disabled ? profileName : select).focus() }
}
