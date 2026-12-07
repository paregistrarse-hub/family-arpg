import { ITEMS } from '../content/items.ts'
import { VILLAGE_ALPHA as V } from '../content/village-alpha.ts'
import { FOREST_DUNGEON } from '../content/maps/forest.ts'
import { dungeonWon } from '../domain/dungeon.ts'
import { backpack, characterById, reasonToEquip, replaceCharacter, type Item } from '../domain/inventory.ts'
import { goldOf, merchantStock, openStock, villageOrder, type VillageOrder } from '../domain/village.ts'
import { buyPrice, sellPrice, upgradePrice } from '../domain/village-pricing.ts'
import type { Character } from '../domain/roster.ts'
import { findDungeonCheckpoint, recordEquipment } from '../persistence/schema.ts'
import type { SaveSession } from '../persistence/repository.ts'
import { find } from './dom.ts'
import { displayItem, itemDetail, statDifferences } from './inventory.ts'
import { drawPortrait } from './portraits.ts'
import { mountProgression } from './progression.ts'
import './village.css'

const asset = (path: string) => new URL(import.meta.env.BASE_URL + path, document.baseURI).href

function button(label: string, clicked: (control: HTMLButtonElement) => void) {
  const control = document.createElement('button')
  control.type = 'button'
  control.textContent = label
  control.addEventListener('click', () => clicked(control))
  return control
}

function goldLabel(text: string): DocumentFragment {
  const fragment = document.createDocumentFragment()
  const icon = document.createElement('img')
  icon.src = asset(V.goldIcon)
  icon.alt = ''
  icon.className = 'village-gold-icon'
  fragment.append(icon, text)
  return fragment
}

export function setupVillage(saves: SaveSession, openInventory: (ids: string[], source: HTMLElement, initial: string) => void,
  enter: (fresh: boolean) => void, changeTeam: () => void) {
  const stations = find('#village-stations')
  const roster = find('#village-party')
  const portal = button('Portal al Bosque', () => enter(won()))
  const oldLoot = find<HTMLButtonElement>('#village-victory')
  const dialog = find<HTMLDialogElement>('#village-shop')
  const actor = find<HTMLSelectElement>('#shop-character')
  const mode = find<HTMLSelectElement>('#shop-mode')
  const listing = find<HTMLSelectElement>('#shop-item')
  const close = find<HTMLButtonElement>('#close-village-shop')
  const commit = find<HTMLButtonElement>('#shop-commit')
  const status = find('#shop-status')
  let ids: string[] = []
  let currentStation: HTMLButtonElement
  let forge = false
  let busy = false
  let confirming = false
  let choices: Item[] = []
  const won = () => {
    const saved = findDungeonCheckpoint(saves.data, FOREST_DUNGEON.id, ids)
    return !!saved && dungeonWon(FOREST_DUNGEON, saved.dungeon)
  }
  const member = () => characterById(saves.data.profiles, actor.value)
  const kind = () => forge ? 'upgrade' : mode.value === 'sell' ? 'sell' : 'buy'
  const controls = {
    merchant: button('Mercader', control => void openShop(control, false)),
    portal,
    forge: button('Herrero', control => void openShop(control, true)),
  }
  stations.style.backgroundImage = `url("${asset(V.background.path)}")`
  for (const { id, x, y } of V.stations) {
    const control = controls[id]
    if (id === 'portal') control.id = 'enter-dungeon'
    control.style.left = `${100 * x / V.background.width}%`
    control.style.top = `${100 * y / V.background.height}%`
    stations.append(control)
  }
  oldLoot.addEventListener('click', () => enter(false))
  find('#village-team').addEventListener('click', changeTeam)

  function progression(character: Character, source: HTMLElement): void {
    const dialog = find<HTMLDialogElement>('#character-progression')
    find('#character-progression-title').textContent = character.name
    dialog.addEventListener('close', () => source.focus(), { once: true })
    mountProgression(find('#character-progression-panel'), character, next => {
      const current = characterById(saves.data.profiles, character.id)
      if (!current) return
      void saves.update(recordEquipment(saves.data, current, next)).then(saved => {
        find('#village-status').textContent = saved ? '' : 'No se pudo guardar la progresión.'
      })
    })
    dialog.showModal()
  }

  function drawParty(): void {
    roster.replaceChildren(...ids.flatMap(id => {
      const character = characterById(saves.data.profiles, id)
      if (!character) return []
      const card = document.createElement('fieldset')
      const title = document.createElement('legend')
      title.textContent = character.name
      const portrait = document.createElement('canvas')
      portrait.width = portrait.height = 52
      portrait.setAttribute('aria-hidden', 'true')
      drawPortrait(portrait, character.species, character.color)
      const details = document.createElement('p')
      details.append(`Nivel ${character.progression.level} · `, goldLabel(`${goldOf(character)} oro`))
      const actions = document.createElement('div')
      actions.className = 'toolbar'
      actions.append(button('Inventario', source => openInventory(ids, source, id)), button('Atributos', source => progression(characterById(saves.data.profiles, id)!, source)))
      card.append(title, portrait, details, actions)
      return [card]
    }))
  }

  function setBusy(value: boolean): void {
    busy = value
    actor.disabled = mode.disabled = listing.disabled = close.disabled = value
    if (value) dialog.dataset.capturing = 'true'
    else delete dialog.dataset.capturing
    if (value) commit.disabled = true
  }

  function details(): void {
    const character = member()
    const item = choices.find(entry => entry.id === listing.value)
    const panel = find('#shop-detail')
    panel.replaceChildren()
    if (!character) return
    const balance = goldOf(character)
    const order = kind()
    commit.hidden = !item
    let change = 0
    let failure = ''
    if (item) {
      panel.append(itemDetail(order === 'buy' ? 'Oferta' : 'Seleccionada', item))
      const slot = ITEMS[item.kind].slot
      const worn = character.items?.find(piece => piece.id === character.equipment[slot])
      if (worn !== item) panel.append(itemDetail('Equipada', worn))
      change = order === 'buy' ? -buyPrice(item) : order === 'sell' ? sellPrice(item) :
        (item.upgrade ?? 0) < V.forge.maxUpgrade ? -upgradePrice(item.level, item.upgrade ?? 0) : 0
      try {
        villageOrder(character, { kind: order, id: item.id, confirmed: true })
      } catch (error) { failure = error instanceof Error ? error.message : 'Operación no disponible.' }
      const preview = order === 'upgrade' && change < 0 ? { ...item, upgrade: (item.upgrade ?? 0) + 1 } : item
      if (order === 'upgrade' && preview !== item) panel.append(itemDetail('Tras la mejora', preview))
      if (order !== 'sell' && !reasonToEquip(character, preview)) {
        const next = {
          ...character, equipment: { ...character.equipment, [slot]: item.id },
          items: [...(character.items ?? []).filter(piece => piece.id !== item.id), preview],
        }
        const differences = statDifferences(character, next)
        if (differences.length) {
          const note = document.createElement('p')
          note.textContent = `${worn !== item ? 'Al equipar · ' : ''}${differences.join(' · ')}`
          panel.append(note)
        }
      }
    }
    const label = item && !failure ? `${balance} → ${balance + change} oro` : `${balance} oro`
    const price = item && change ? ` · ${order === 'sell' ? 'Venta' : 'Coste'} ${Math.abs(change)} oro` : ''
    find('#shop-balance').replaceChildren(goldLabel(label + price))
    if (failure) {
      const note = document.createElement('p')
      note.textContent = failure
      panel.append(note)
    }
    commit.disabled = busy || !!failure || !item
    commit.textContent = confirming ? 'Confirmar venta' : order === 'buy' ? 'Comprar pieza' : order === 'sell' ? 'Vender pieza' : 'Mejorar pieza'
  }

  function draw(preferred = ''): void {
    const character = member()
    if (!character) return
    const order = kind()
    choices = order === 'buy' ? merchantStock(character).map(entry => entry.item) :
      order === 'sell' ? backpack(character) : character.items ?? []
    listing.replaceChildren(...choices.map(item => new Option(displayItem(item), item.id)))
    if (!choices.length) listing.add(new Option('Sin piezas'))
    if (choices.some(item => item.id === preferred)) listing.value = preferred
    details()
  }

  async function prepareStock(): Promise<void> {
    const character = member()
    if (!character || character.stock || forge || kind() !== 'buy') return
    setBusy(true)
    try {
      const ok = await saves.confirm(data => {
        const current = characterById(data.profiles, character.id)
        return current ? { ...data, profiles: replaceCharacter(data.profiles, openStock(current)) } : undefined
      })
      if (!ok) status.textContent = 'No se pudo preparar el stock. Vuelve a abrir el mercader o recarga la partida.'
    } finally { setBusy(false) }
  }

  async function openShop(source: HTMLButtonElement, smith: boolean): Promise<void> {
    if (dialog.open) return
    currentStation = source
    forge = smith
    confirming = false
    status.textContent = ''
    find('#village-shop-title').textContent = smith ? 'Herrero' : 'Mercader'
    find('#shop-mode-field').hidden = smith
    actor.replaceChildren(...ids.map(id => new Option(characterById(saves.data.profiles, id)!.name, id)))
    mode.value = 'buy'
    draw()
    dialog.showModal()
    await prepareStock()
    draw()
    actor.focus()
  }

  for (const picker of [actor, mode, listing]) picker.addEventListener('change', async () => {
    if (busy) return
    confirming = false
    status.textContent = ''
    if (picker === listing) { details(); return }
    await prepareStock()
    draw()
    picker.focus()
  })
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault() })
  dialog.addEventListener('close', () => { drawParty(); currentStation.focus() })
  commit.addEventListener('click', async () => {
    const character = member()
    const item = choices.find(entry => entry.id === listing.value)
    if (!character || !item || busy) return
    const order: VillageOrder = { kind: kind(), id: item.id, confirmed: confirming }
    if (order.kind === 'sell' && !V.merchant.stockRarities.some(rarity => rarity === item.rarity) && !confirming) {
      confirming = true
      status.textContent = `¿Vender ${displayItem(item)} por ${sellPrice(item)} oro?`
      details()
      return
    }
    confirming = false
    setBusy(true)
    status.textContent = 'Guardando…'
    try {
      const ok = await saves.confirm(data => {
        const before = characterById(data.profiles, character.id)
        if (!before || !ids.includes(before.id)) return
        const after = villageOrder(before, order)
        return order.kind === 'upgrade' ? recordEquipment(data, before, after) : { ...data, profiles: replaceCharacter(data.profiles, after) }
      })
      if (!ok) throw new Error('No se guardó la operación. Si hay otra pestaña abierta, recarga la partida.')
      status.textContent = order.kind === 'buy' ? 'Pieza comprada.' : order.kind === 'sell' ? 'Pieza vendida.' : 'Pieza mejorada.'
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'No se pudo completar la operación.'
    } finally {
      setBusy(false)
      draw(order.id)
      listing.focus()
    }
  })

  return {
    show(characters: string[]) {
      ids = characters
      const checkpoint = findDungeonCheckpoint(saves.data, FOREST_DUNGEON.id, ids)
      portal.textContent = `Portal al Bosque · ${!checkpoint || won() ? 'Nueva expedición' : 'Continuar'}`
      oldLoot.hidden = !won() || !checkpoint?.loot?.length
      drawParty()
      find('#village-status').textContent = ''
      portal.focus()
    },
  }
}
