import { sound } from '../audio/game-audio.ts'
import { DIFFICULTIES, WORLDS, campaignIdentity, campaignMapId, campaignStar, type CampaignStar, type Difficulty } from '../content/worlds.ts'
import { desertCrop } from '../graphics/campaign-art.ts'
import { waterCrop } from '../graphics/water-art.ts'
import { dungeonMap } from '../content/maps/index.ts'
import { campaignUnlocked, challengeMapId, challengeUnlocked, participantProfiles, playableWorld, portalProgress, previousWorld, villagePortalId, type DungeonRoute } from '../domain/campaign.ts'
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
import plaza from '../../public/art/village-portals/manifest.json'
import './village.css'

const asset = (path: string) => new URL(import.meta.env.BASE_URL + path, document.baseURI).href
const plazaAsset = (path: string) => asset('art/village-portals/' + path)
const [portalCellWidth = 192, portalCellHeight = 192] = plaza.cell
const previousWorldLabel = { forest: 'el Bosque', water: 'el Reino de las mareas', desert: 'el Desierto perdido', candy: 'el Mundo de dulces', prehistoric: 'Tierra prehistórica', planet: 'Planeta desconocido' } as const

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
  enter: (route: DungeonRoute) => void, changeTeam: () => void) {
  const stations = find('#village-stations')
  const roster = find('#village-party')
  const worlds = find<HTMLSelectElement>('#campaign-world')
  worlds.replaceChildren(...plaza.worlds.map(entry => new Option(entry.name, entry.id)))
  const cards = find('#campaign-cards')
  const phases = find<HTMLSelectElement>('#forest-phase')
  const difficulties = find<HTMLSelectElement>('#forest-difficulty')
  const routeStatus = find('#forest-route-status')
  difficulties.replaceChildren(...Object.entries(DIFFICULTIES).map(([id, difficulty]) => new Option(difficulty.name, id)))
  const repeat = find<HTMLDialogElement>('#repeat-campaign-dialog')
  const portal = find<HTMLButtonElement>('#enter-dungeon')
  portal.addEventListener('click', () => {
    const selection = route()
    const fresh = won()
    if (fresh && campaignIdentity(selection.mapId)) {
      repeat.showModal()
      repeat.focus({ preventScroll: true })
    } else enter({ ...selection, fresh })
  })
  find('#confirm-campaign-repeat').addEventListener('click', () => {
    repeat.close()
    enter({ ...route(), fresh: true })
  })
  repeat.addEventListener('close', () => { if (!find('#village-screen').hidden) portal.focus() })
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
  function route(): DungeonRoute {
    const phase = phases.value
    if (campaignStar(phase)) return { mapId: challengeMapId(phase as CampaignStar), star: phase as CampaignStar }
    return { mapId: phase === FOREST_DUNGEON.id ? phase : campaignMapId(phase, difficulties.value as Difficulty) }
  }
  const won = () => {
    const selected = route()
    const saved = !selected.star && findDungeonCheckpoint(saves.data, selected.mapId, ids)
    const map = dungeonMap(selected.mapId)
    return !!saved && !!map && dungeonWon(map, saved.dungeon)
  }

  function drawRoutes(): void {
    const world = playableWorld(worlds.value)
    const definition = plaza.worlds.find(entry => entry.id === worlds.value)!
    const progress = world && portalProgress(saves.data.profiles, ids, world)
    const enabled = !!progress?.available
    const availableControls = find('#forest-phase-field')
    availableControls.hidden = !enabled
    cards.hidden = !enabled
    const mastery = find('#forest-mastery')
    mastery.textContent = progress?.members.map(member =>
      `${member.name} · ${member.wins}/5 fases · ${member.stars}/3 estrellas${member.tier ? ' · ' + DIFFICULTIES[member.tier].name : ''}${
        member.stars === 3 && world && WORLDS[world].bonus ? ' · ' + WORLDS[world].bonus : ''}`).join(' / ') ?? ''
    const level = `Nivel orientativo ${definition.levels.join('–')}`
    const prerequisite = world && previousWorld[world]
    if (!world || !enabled) {
      portal.hidden = oldLoot.hidden = find('#forest-difficulty-field').hidden = true
      portal.disabled = true
      routeStatus.textContent = world
        ? `${definition.name} · ${level} · Bloqueado. ${prerequisite ? 'Completa ' + previousWorldLabel[prerequisite] + ' en Aventurero.' : 'Selecciona un equipo para entrar.'}${
          progress?.missing.length ? ' Pendiente para ' + progress.missing.join(' y ') + '.' : ''}`
        : `${definition.name} · ${level} · Próximamente`
      return
    }
    portal.hidden = false
    const { mapId, star } = route()
    const teams = participantProfiles(saves.data.profiles, ids)
    const map = dungeonMap(mapId)!
    const identity = campaignIdentity(mapId)
    const available = star ? challengeUnlocked(saves.data.profiles, ids, star) : campaignUnlocked(saves.data.profiles, ids, mapId)
    const checkpoint = !star && findDungeonCheckpoint(saves.data, mapId, ids)
    const catalogue = WORLDS[world]
    const completed = (!!star || !!identity) && teams.length > 0 && teams.every(profile => star
      ? (profile[catalogue.earned] as readonly CampaignStar[] | undefined)?.includes(star)
      : profile[catalogue.victories]?.includes(mapId))
    portal.disabled = !available
    find('#forest-difficulty-field').hidden = !!star || !identity
    const action = star ? 'Iniciar desafío' : won() ? (identity ? 'Repetir fase' : 'Nueva expedición') :
      checkpoint ? 'Continuar' : identity ? 'Entrar en fase' : 'Nueva expedición'
    portal.textContent = `${catalogue.portal} · ${action}`
    oldLoot.hidden = !won() || !checkpoint || !checkpoint.loot?.length
    const summary = star ? campaignStar(star)!.description :
      identity ? `${map.name} · Nivel orientativo ${catalogue.phases.find(entry => entry.id === identity.phase)!.recommended}` : 'Expedición clásica'
    const hint = available ? completed ? 'Completada' : 'Disponible' : star ?
      (star === 'equipo-unido' || star === 'agua-equipo' || star === 'desierto-equipo' || star === 'dulces-equipo' || star === 'prehistoria-cooperacion' || star === 'planeta-cooperacion' ? 'Requiere 2–3 participantes y completar Aventurero en cada perfil' : 'Completa Aventurero en cada perfil') :
      'Bloqueada · Completa las fases anteriores en todos los perfiles'
    const masteryReward = star && (world === 'candy' || world === 'prehistoric' || world === 'planet') ? ' · Recompensa con 3 estrellas: ' + WORLDS[world].bonus : ''
    routeStatus.textContent = `${summary} · ${hint}${masteryReward}`
    for (const control of cards.querySelectorAll<HTMLButtonElement>('button')) {
      const phase = control.dataset.phase!
      const id = campaignMapId(phase, difficulties.value as Difficulty)
      const unlocked = campaignUnlocked(saves.data.profiles, ids, id)
      const cleared = teams.length > 0 && teams.every(profile => profile[catalogue.victories]?.includes(id))
      control.setAttribute('aria-pressed', String(phases.value === phase))
      control.dataset.state = cleared ? 'completed' : unlocked ? 'open' : 'locked'
      control.lastElementChild!.textContent = cleared ? 'Completada' : unlocked ? 'Disponible' : 'Bloqueada'
    }
  }
  function setWorld(preferred?: DungeonRoute): void {
    drawPortals()
    const world = playableWorld(worlds.value)
    if (!world) {
      drawRoutes()
      return
    }
    const catalogue = WORLDS[world]
    phases.replaceChildren(
      ...catalogue.phases.map((phase, index) => new Option(`${index + 1}. ${dungeonMap(phase.id)!.name}`, phase.id)),
      ...(worlds.value === 'forest' ? [new Option('Expedición clásica', FOREST_DUNGEON.id)] : []),
      ...catalogue.stars.map(star => new Option(`Desafío · ${star.name}`, star.id)))
    const identity = preferred && campaignIdentity(preferred.mapId)
    phases.value = preferred?.star ?? identity?.phase ?? (preferred?.mapId === FOREST_DUNGEON.id ? FOREST_DUNGEON.id : catalogue.phases[0].id)
    difficulties.value = identity?.difficulty ?? 'adventurer'
    cards.replaceChildren(...catalogue.phases.map((phase, index) => {
      const control = button('', () => { phases.value = phase.id; drawRoutes() })
      control.dataset.phase = phase.id
      if (world === 'water' || world === 'desert') {
        const image = document.createElement('span')
        image.setAttribute('aria-hidden', 'true')
        image.className = 'campaign-card-art'
        const crop = world === 'desert' ? desertCrop : waterCrop
        crop(image, 'ui', `phase-card-${index + 1}`)
        control.append(image)
      }
      const title = document.createElement('strong')
      title.textContent = `${index + 1}. ${dungeonMap(phase.id)!.name}`
      const status = document.createElement('small')
      control.append(title, status)
      return control
    }))
    drawRoutes()
  }

  const member = () => characterById(saves.data.profiles, actor.value)
  const kind = () => forge ? 'upgrade' : mode.value === 'sell' ? 'sell' : 'buy'
  const controls = {
    merchant: button('Mercader', control => void openShop(control, false)),
    forge: button('Herrero', control => void openShop(control, true)),
  }
  const { width, height, path } = plaza.background
  stations.style.backgroundImage = `url("${plazaAsset(path)}")`
  stations.style.aspectRatio = `${width} / ${height}`
  const portalGrid = document.createElement('div')
  portalGrid.dataset.portalGrid = ''
  portalGrid.setAttribute('role', 'group')
  portalGrid.setAttribute('aria-label', 'Portales de los mundos')
  const portals = plaza.worlds.map(({ id, name, levels, position }) => {
    const control = button('', () => {
      if (worlds.value === id) return
      worlds.value = id
      setWorld()
    })
    control.dataset.portal = id
    control.style.left = `${100 * position.x / width}%`
    control.style.top = `${100 * (position.groundY - position.displaySize) / height}%`
    control.style.width = `${100 * position.displaySize / width}%`
    const art = document.createElement('span')
    art.className = 'portal-art'
    art.setAttribute('aria-hidden', 'true')
    const label = document.createElement('strong')
    label.textContent = name
    const status = document.createElement('small')
    const range = document.createElement('span')
    range.textContent = `Nivel ${levels.join('–')}`
    const plate = document.createElement('span')
    plate.className = 'portal-plate'
    plate.style.marginTop = `${100 * (position.labelY - position.groundY) / position.displaySize}%`
    plate.append(label, range, status)
    control.append(art, plate)
    portalGrid.append(control)
    return { control, art, status }
  })
  stations.append(portalGrid)
  for (const { id, x, labelY } of plaza.shops) {
    const control = controls[id as keyof typeof controls]
    control.dataset.station = id
    control.style.left = `${100 * x / width}%`
    control.style.top = `${100 * labelY / height}%`
    stations.append(control)
  }
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const activePortals = new Map<HTMLElement, { sprite: HTMLImageElement; context: CanvasRenderingContext2D }>()
  let villageVisible = false
  let portalTimer: number | undefined
  let portalFrame = 0

  function paintPortal(sprite: HTMLImageElement, context: CanvasRenderingContext2D): void {
    // Crop in native pixels before CSS scales the canvas. Moving the full
    // sheet at a fractional display scale makes even identical stone pixels shimmer.
    context.clearRect(0, 0, portalCellWidth, portalCellHeight)
    context.drawImage(sprite, portalFrame * portalCellWidth, 0, portalCellWidth, portalCellHeight,
      0, 0, portalCellWidth, portalCellHeight)
  }

  function syncPortalMotion(): void {
    if (portalTimer !== undefined) window.clearInterval(portalTimer)
    portalTimer = undefined
    if (!villageVisible || document.hidden) return
    const paint = () => {
      for (const { sprite, context } of activePortals.values()) paintPortal(sprite, context)
    }
    if (motion.matches) {
      portalFrame = 0
      paint()
    } else {
      portalTimer = window.setInterval(() => {
        portalFrame = (portalFrame + 1) % plaza.frames
        paint()
      }, plaza.frameMs)
    }
  }

  document.addEventListener('visibilitychange', syncPortalMotion)
  motion.addEventListener('change', syncPortalMotion)

  function drawPortals(): void {
    for (const [index, { id, active, locked }] of plaza.worlds.entries()) {
      const { control, art, status } = portals[index]!
      const world = playableWorld(id)
      const progress = world && portalProgress(saves.data.profiles, ids, world)
      const enabled = !!progress?.available
      const state = !world ? 'future' : !enabled ? 'locked' : progress.mastered ? 'mastered' : progress.complete ? 'completed' : 'open'
      control.setAttribute('aria-pressed', String(worlds.value === id))
      control.dataset.state = state
      status.textContent = state === 'future' ? 'Próximamente' : state === 'locked' ? '🔒 Bloqueado' : state === 'mastered'
        ? '✓ Completado · ★★★' : state === 'completed' ? '✓ Completado' : 'Disponible'
      if (art.dataset.active === String(enabled)) continue
      art.dataset.active = String(enabled)
      const sprite = document.createElement('img')
      sprite.alt = ''
      sprite.decoding = 'async'
      sprite.src = plazaAsset(enabled ? active : locked)
      activePortals.delete(art)
      art.replaceChildren(sprite)
      if (!enabled) continue

      const canvas = document.createElement('canvas')
      canvas.width = portalCellWidth
      canvas.height = portalCellHeight
      canvas.setAttribute('aria-hidden', 'true')
      const context = canvas.getContext('2d')
      // The unanimated first cell is also the fallback while loading.
      if (!context) continue
      void sprite.decode().then(() => {
        if (sprite.parentElement !== art) return
        paintPortal(sprite, context)
        activePortals.set(art, { sprite, context })
        art.replaceChildren(canvas)
      }).catch(() => {
        if (sprite.parentElement !== art) return
        sprite.src = plazaAsset(locked)
        art.dataset.active = 'false'
      })
    }
  }
  worlds.addEventListener('change', () => setWorld())
  oldLoot.addEventListener('click', () => enter(route()))
  phases.addEventListener('change', drawRoutes)
  difficulties.addEventListener('change', drawRoutes)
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
      drawPortrait(portrait, character.species)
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
    dialog.dataset.station = smith ? 'forge' : 'merchant'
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
      sound('trade', { priority: 3, gain: .55 })
      status.textContent = order.kind === 'buy' ? 'Pieza comprada.' : order.kind === 'sell' ? 'Pieza vendida.' : 'Pieza mejorada.'
    } catch (error) {
      sound('ui-denied', { priority: 3, gain: .42 })
      status.textContent = error instanceof Error ? error.message : 'No se pudo completar la operación.'
    } finally {
      setBusy(false)
      draw(order.id)
      listing.focus()
    }
  })

  return {
    hide() {
      if (!villageVisible) return
      villageVisible = false
      syncPortalMotion()
    },
    show(characters: string[], preferred?: DungeonRoute) {
      ids = characters
      const world = preferred && campaignIdentity(preferred.mapId)?.world
      worlds.value = world ? villagePortalId(world) : 'forest'
      setWorld(preferred)
      villageVisible = true
      syncPortalMotion()
      drawParty()
      find('#village-status').textContent = ''
      if (portal.hidden) worlds.focus()
      else if (portal.disabled) phases.focus()
      else portal.focus()
    },
  }
}
