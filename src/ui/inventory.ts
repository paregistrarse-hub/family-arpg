import { ASTRAL_SET } from '../content/planet/rewards.ts'
import { planetItemIcon, planetLegendary } from '../domain/inventory.ts'
import { PREHISTORIC_SET } from '../content/prehistoric/rewards.ts'
import { prehistoricInventoryIcon, prehistoricItemFrame } from '../graphics/prehistoric-rewards.ts'
import { CANDY_SET } from '../content/candy/rules.ts'
import { WATER_ITEMS } from '../content/water/equipment.ts'
import { crops as desertCrops } from '../content/desert/crops.ts'
import { itemsCrops, itemsSize } from '../content/water/assets.ts'
import { sound } from '../audio/game-audio.ts'
import { COMBAT } from '../content/combat.ts'
import { CLASSES, SPECIES } from '../content/characters.ts'
import { BACKPACK_CAPACITY, DROP_RARITIES, GUARDIAN_SET, ITEMS, LEGENDARY, RARITIES, SLOTS, SLOT_NAMES, isLegendaryKind, type ItemKind, type Slot } from '../content/items.ts'
import { ATTRIBUTES, ATTRIBUTE_LABELS } from '../content/progression.ts'
import { backpack, changeInventory, characterById, itemModifiers, itemName, waterItemIcon, candyLegendary, desertLegendary, waterLegendary, prehistoricLegendary, reasonToEquip, replaceCharacter, transferItem, type InventoryAction, type Item } from '../domain/inventory.ts'
import { deriveStats, equipmentLossPenalty } from '../domain/progression.ts'
import type { Character } from '../domain/roster.ts'
import { CANDY_ITEM_ATLAS, CANDY_ITEM_URL, candyItemFrame } from '../graphics/candy-icons.ts'
import { equipmentLook } from '../graphics/equipment-look.ts'
import type { SaveSession } from '../persistence/repository.ts'
import { recordEquipment } from '../persistence/schema.ts'
import { find } from './dom.ts'
import { drawPortrait } from './portraits.ts'
import './inventory.css'

const art = (path: string) => new URL(`art/items/${path}`, document.baseURI).href

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  node.textContent = text
  if (className) node.className = className
  return node
}

function icon(model: ItemKind, rarity?: Item['rarity'], water?: string): HTMLElement {
  const tile = element('span', '', 'item-icon')
  if (rarity) {
    tile.style.backgroundImage = `url("${art(`rarity/${rarity}.png`)}")`
    tile.style.setProperty('--item-tint', `#${RARITIES[rarity].color.toString(16)}`)
  }
  const fallback = () => {
    const image = element('img')
    image.alt = ''
    image.addEventListener('error', () => {
      tile.replaceChildren(element('span', ITEMS[model].name.slice(0, 3), 'item-icon-fallback'))
    }, { once: true })
    image.src = art(`icons/${model}.png`)
    tile.replaceChildren(image)
  }
  if(water&&(water.startsWith('astral-aegis-')||['ion-edge','quasar-bow','singularity-grimoire','imperial-scepter'].includes(water))){
    const image=element('img');image.alt='';image.src=new URL(import.meta.env.BASE_URL+'art/planet/icons/'+water+'.png',document.baseURI).href;tile.replaceChildren(image);return tile
  }
  if (water) {
    const prehistory = prehistoricInventoryIcon(water)
    const candy = (CANDY_ITEM_ATLAS.frames as Readonly<Record<string, { frame: { x:number;y:number;w:number;h:number } }>>)[water]
    const desert = (desertCrops.items.frames as Readonly<Record<string, { frame: { x: number; y: number; w: number; h: number } }>>)[water]
    const aquatic = (itemsCrops as Readonly<Record<string, readonly [number, number, number, number]>>)[water]
    const cell = prehistory ?? candy?.frame ?? desert?.frame
    const frame = cell ? [cell.x, cell.y, cell.w, cell.h] : aquatic
    if (frame) {
      const [x, y, width, height] = frame as readonly [number, number, number, number]
      const atlasWidth = prehistory?.sheetWidth ?? (candy ? CANDY_ITEM_ATLAS.meta.size.w : desert ? desertCrops.items.meta.size.w : itemsSize[0])
      const crop = element('span', '', 'item-water-icon')
      crop.setAttribute('aria-hidden', 'true')
      crop.style.width = `${Math.min(86, 86 * width / height)}%`
      crop.style.aspectRatio = `${width} / ${height}`
      const image = element('img')
      image.alt = ''
      image.style.width = `${100 * atlasWidth / width}%`
      image.style.left = `${-100 * x / width}%`
      image.style.top = `${-100 * y / height}%`
      image.addEventListener('error', fallback, { once: true })
      image.src = prehistory?.url ?? (candy ? CANDY_ITEM_URL : new URL(`art/${desert ? 'desert' : 'water'}/items.png`, document.baseURI).href)
      crop.append(image)
      tile.append(crop)
      return tile
    }
  }
  fallback()
  return tile
}

export function displayItem(item: Item): string {
  return `${itemName(item)}${item.upgrade ? ` +${item.upgrade}` : ''} · ${RARITIES[item.rarity].name} · Niv. ${item.level}`
}

export function itemDetail(title: string, item?: Item): HTMLElement {
  const section = element('section', '', 'item-detail-card')
  section.append(element('h4', title))
  if (!item) {
    section.append(element('p', 'Ranura vacía'))
    return section
  }
  section.append(icon(item.kind, item.rarity, planetItemIcon(item) ?? prehistoricItemFrame(item) ?? candyItemFrame(item) ?? waterItemIcon(item)), element('strong', displayItem(item)))
  const bonuses = itemModifiers(item)
  const values = element('ul')
  for (const key of ATTRIBUTES) if (bonuses[key]) values.append(element('li', `+${bonuses[key]} ${ATTRIBUTE_LABELS[key]}`))
  section.append(values)
  if (item.rarity === 'legendary' && isLegendaryKind(item.kind)) {
    const water = waterLegendary(item)
    const desert = desertLegendary(item)
    const candy = candyLegendary(item)
    const descriptions = {
      sugarblade: 'El primer impacto del básico inflige un 25 % de daño adicional. Recarga: 1,8 s.',
      'royal-licorice-bow': 'El tercer básico consecutivo sobre el mismo enemigo inflige un 35 % de daño adicional. Ventana: 2,5 s. Recarga: 1,8 s.',
      'abyssal-cocoa-grimoire': 'El primer impacto del especial añade un 15 % de daño al objetivo y alcanza hasta dos enemigos visibles cercanos. Recarga: 2,2 s.',
      'nightmare-scepter': 'El básico prepara el siguiente golpe de una criatura: +25 % de daño durante 1,8 s. Recarga tras el golpe: 2 s.',
      'solar-sword': 'El básico causa un 20 % del daño a otro enemigo cercano. Se recarga en 2,5 s.',
      'horizon-bow': 'El básico perfora un objetivo adicional con un 45 % del daño si lo alcanza.',
      'dune-grimoire': 'El básico ralentiza un 15 % a enemigos comunes durante 1,5 s.',
      'ra-scepter': 'Las invocaciones infligen un 12 % más de daño.',
      'tide-sword': 'El básico tiene un 25 % de probabilidad de crear una onda de 78 px con un 40 % del daño.',
      'coral-bow': 'El primer impacto de un proyectil básico alcanza un objetivo adicional visible con un 45 % del daño.',
      'abyss-grimoire': 'El primer impacto del básico crea un pulso de 65 px con un 35 % del daño a enemigos secundarios.',
      'current-scepter': 'Las invocaciones se mueven un 15 % más rápido y su intervalo de ataque se multiplica por 0,88.',
    }
    const exclusive = water ?? desert ?? candy
    section.append(element('p', planetLegendary(item)?.description ?? prehistoricLegendary(item)?.description ?? (exclusive ? descriptions[exclusive.id] : LEGENDARY[item.kind].description)))
  }
  if(item.set==='astral-aegis')section.append(element('p','Égida astral · 2: +10 vida; 3: +2,5 puntos de defensa; 5: +4 % daño especial.'))
  if (item.set === PREHISTORIC_SET.id) section.append(element('p', PREHISTORIC_SET.name + ' · ' + PREHISTORIC_SET.description))
  return section
}

const number = new Intl.NumberFormat('es', { maximumFractionDigits: 1 })
const percent = (value: number) => `${number.format(value * 100)} %`

function stats(stat: ReturnType<typeof deriveStats>) {
  return [
    { name: 'Vida máxima', value: stat.life, format: number.format },
    { name: 'Maná máximo', value: stat.mana, format: number.format },
    { name: 'Daño básico', value: stat.basic.damage * stat.damage.basic, format: number.format },
    { name: 'Daño especial', value: stat.special.damage * stat.damage.special, format: number.format },
    { name: 'Defensa', value: stat.defense, format: percent },
    { name: 'Velocidad de movimiento', value: stat.speed, format: number.format },
    { name: 'Recuperación de vida/s', value: stat.recovery, format: number.format },
    { name: 'Crítico', value: stat.critical, format: percent },
    { name: 'Recarga', value: stat.haste, format: percent },
    { name: 'Regeneración de maná/s', value: COMBAT.manaPerSecond * stat.manaRegen, format: number.format },
  ]
}

export function statDifferences(before: Character, after: Character, baseline = stats(deriveStats(before))) {
  return stats(deriveStats(after)).flatMap((stat, index) => {
    const diff = stat.value - baseline[index]!.value
    return Math.abs(diff) >= 0.00001 ? [`${stat.name} ${diff > 0 ? '+' : '−'}${stat.format(Math.abs(diff))}`] : []
  })
}

const ORDERS = ['Recientes', 'Ranura', 'Rareza', 'Nivel', 'Mejora orientativa'] as const

function compareStats(member: Character, projected: Character) {
  const before = deriveStats(member)
  const after = deriveStats(projected)
  const table = element('table', '', 'inventory-stat-table')
  const header = element('tr')
  for (const label of ['Atributo', 'Actual', 'Con la pieza', 'Cambio']) {
    const cell = element('th', label)
    cell.scope = 'col'
    header.append(cell)
  }
  table.append(header)
  const current = stats(before)
  const changes = element('div', '', 'inventory-deltas')
  let positive = false
  let negative = false
  for (const [index, row] of stats(after).entries()) {
    const original = current[index]!.value
    const change = Math.abs(row.value - original) < 0.00001 ? 0 : row.value - original
    positive ||= change > 0
    negative ||= change < 0
    if (change) changes.append(element('span',
      `${row.name} ${change > 0 ? '+' : '−'}${row.format(Math.abs(change))}`, change > 0 ? 'gain' : 'loss'))
    const line = element('tr')
    const label = element('th', row.name)
    label.scope = 'row'
    line.append(label, element('td', row.format(original)), element('td', row.format(row.value)),
      element('td', change ? `${change > 0 ? '+' : '−'}${row.format(Math.abs(change))}` : '—',
        change > 0 ? 'gain' : change < 0 ? 'loss' : ''))
    table.append(line)
  }
  const panel = element('div', '', 'inventory-stats-comparison')
  if (positive && negative) panel.append(element('p', 'Resultado mixto · mejoras y pérdidas'))
  if (before.guardian.count !== after.guardian.count) {
    panel.append(element('p', `◆ Guardián ancestral ${before.guardian.count}/5 → ${after.guardian.count}/5`))
  }
  if (before.reef.count !== after.reef.count) {
    panel.append(element('p', `◆ ${WATER_ITEMS.set.name} ${before.reef.count}/5 → ${after.reef.count}/5`))
  }
  if (before.dynasty !== after.dynasty) panel.append(element('p', `◆ Dinastía eterna ${before.dynasty}/5 → ${after.dynasty}/5`))
  if (before.sugarCourt !== after.sugarCourt) panel.append(element('p', `◆ ${CANDY_SET.name} ${before.sugarCourt}/5 → ${after.sugarCourt}/5`))
  if (before.primeval.count !== after.primeval.count) {
    panel.append(element('p', `◆ ${PREHISTORIC_SET.name} ${before.primeval.count}/5 → ${after.primeval.count}/5`))
    if (after.primeval.environmentDamage > before.primeval.environmentDamage) panel.append(element('p', 'Pierdes un 15 % de reducción de daño ambiental.', 'loss'))
    if (after.primeval.environmentDamage < before.primeval.environmentDamage) panel.append(element('p', 'Ganas un 15 % de reducción de daño ambiental.', 'gain'))
  }
  if (before.astral !== after.astral) {
    panel.append(element('p', `◆ ${ASTRAL_SET.name} ${before.astral}/5 → ${after.astral}/5`))
  }
  if (before.planetLegendary !== after.planetLegendary) {
    if (after.planetLegendary) panel.append(element('p', `Ganas el efecto de ${after.planetLegendary.name}`, 'gain'))
    if (before.planetLegendary) panel.append(element('p', `Pierdes el efecto de ${before.planetLegendary.name}`, 'loss'))
  }
  if (before.prehistoricLegendary !== after.prehistoricLegendary) {
    if (after.prehistoricLegendary) panel.append(element('p', `Ganas el efecto de ${after.prehistoricLegendary.name}`, 'gain'))
    if (before.prehistoricLegendary) panel.append(element('p', `Pierdes el efecto de ${before.prehistoricLegendary.name}`, 'loss'))
  }
  if (after.candyLegendary && before.candyLegendary !== after.candyLegendary) {
    panel.append(element('p', `Ganas el efecto de ${after.candyLegendary.name}`, 'gain'))
  }
  if (after.sunLegendary && before.sunLegendary !== after.sunLegendary) {
    panel.append(element('p', `Ganas el efecto de ${after.sunLegendary.name}`, 'gain'))
  }
  if (after.tideLegendary && before.tideLegendary !== after.tideLegendary) {
    panel.append(element('p', `Ganas el efecto de ${after.tideLegendary.name}`, 'gain'))
  }
  if (after.legendary && before.legendary !== after.legendary && isLegendaryKind(after.legendary)) {
    panel.append(element('p', `Ganas el efecto de ${LEGENDARY[after.legendary].name}`, 'gain'))
  }
  if (before.candyLegendary && before.candyLegendary !== after.candyLegendary) {
    panel.append(element('p', `Pierdes el efecto de ${before.candyLegendary.name}`, 'loss'))
  }
  if (before.sunLegendary && before.sunLegendary !== after.sunLegendary) {
    panel.append(element('p', `Pierdes el efecto de ${before.sunLegendary.name}`, 'loss'))
  }
  if (before.tideLegendary && before.tideLegendary !== after.tideLegendary) {
    panel.append(element('p', `Pierdes el efecto de ${before.tideLegendary.name}`, 'loss'))
  }
  if (before.legendary && before.legendary !== after.legendary && isLegendaryKind(before.legendary)) {
    panel.append(element('p', `Pierdes el efecto de ${LEGENDARY[before.legendary].name}`, 'loss'))
  }
  if (changes.childElementCount) panel.prepend(changes)
  else if (!panel.childElementCount) panel.append(element('p', 'Sin cambios en los atributos de combate'))
  return { panel, table }
}

export function setupInventory(saves: SaveSession, refreshCombat: (character: Character) => void, allowDestroy = () => false) {
  const dialog = find<HTMLDialogElement>('#inventory-dialog')
  const participants = find<HTMLSelectElement>('#inventory-participant')
  const close = find<HTMLButtonElement>('#inventory-close')
  const capacity = find('#inventory-capacity')
  const fieldset = find('#inventory-slots')
  const grid = find('#inventory-grid')
  const comparison = find('#inventory-comparison')
  const action = find<HTMLButtonElement>('#inventory-action')
  const favorite = find<HTMLButtonElement>('#inventory-favorite')
  const slot = find<HTMLSelectElement>('#inventory-slot-filter')
  const rarity = find<HTMLSelectElement>('#inventory-rarity-filter')
  const order = find<HTMLButtonElement>('#inventory-order')
  const destroy = find<HTMLButtonElement>('#inventory-destroy')
  const destruction = find<HTMLDialogElement>('#destroy-item-dialog')
  let destroyId: string | undefined
  let orderMode = 0
  let shownItems = new Set<string>()
  const remembered = new Map<string, string>()
  const favorites = find<HTMLInputElement>('#inventory-favorites')
  const status = find('#inventory-status')
  const trade = find('#inventory-trade')
  const recipient = find<HTMLSelectElement>('#inventory-recipient')
  const send = find<HTMLButtonElement>('#inventory-send')
  let pendingTransfer = false
  let selected: string | undefined
  let source: HTMLElement | null = null
  let busy = false
  let animation: Animation | undefined
  const character = () => characterById(saves.data.profiles, participants.value)

  slot.replaceChildren(new Option('Todas', ''), ...SLOTS.map(id => new Option(SLOT_NAMES[id], id)))
  rarity.replaceChildren(new Option('Todas', ''), ...DROP_RARITIES.map(id => new Option(RARITIES[id].name, id)))

  function selectItem(id: string): void {
    if (busy || selected === id) return
    if (pendingTransfer) status.textContent = ''
    pendingTransfer = false
    selected = id
    remembered.set(participants.value, id)
    for (const control of dialog.querySelectorAll<HTMLElement>('[data-item]')) {
      control.setAttribute('aria-pressed', String(control.dataset.item === id))
    }
    const member = character()
    if (member) drawSelection(member)
  }

  function draw(): void {
    const member = character()
    if (!member) return
    find('#inventory-owner').textContent = `${member.name} · ${SPECIES[member.species].name} ${CLASSES[member.role].name.toLowerCase()} · Niv. ${member.progression.level}`
    drawPortrait(find<HTMLCanvasElement>('#inventory-portrait'), member.species)
    find('#inventory-appearance').replaceChildren(...equipmentLook(member).map(layer => {
      const marker = icon(layer.model)
      marker.style.borderColor = `#${layer.color.toString(16)}`
      return marker
    }))
    const derived = deriveStats(member)
    const baseline = stats(derived)
    find('#inventory-stats').replaceChildren(...baseline.slice(0, 2).map(stat => element('span', `${stat.name} ${stat.format(stat.value)}`)))
    if (derived.primeval.count > 0) {
      find('#inventory-stats').append(element('span', `◆ ${PREHISTORIC_SET.name} ${derived.primeval.count}/5 · ${PREHISTORIC_SET.description}`))
    }
    if (derived.sugarCourt > 0) {
      const [life, defense, speed] = CANDY_SET.bonuses
      find('#inventory-stats').append(element('span', `◆ ${CANDY_SET.name} ${derived.sugarCourt}/5 · ${life.pieces}: +${life.life} vida · ${defense.pieces}: +${percent(defense.defense)} defensa · ${speed.pieces}: +${percent(speed.moveMultiplier - 1)} velocidad`))
    }
    if (derived.dynasty > 0) {
      find('#inventory-stats').append(element('span', `◆ Dinastía eterna ${derived.dynasty}/5 · 2: +3 % defensa · 3: +8 % regeneración de maná · 5: +10 % daño especial`))
    }
    for (const [count, set] of [[derived.guardian.count, GUARDIAN_SET],
      [derived.reef.count, { ...GUARDIAN_SET, name: WATER_ITEMS.set.name }]] as const) {
      if (!count) continue
      find('#inventory-stats').append(element('span', `◆ ${set.name} · ${count}/5 · ` + [
      [set.lifePieces, `+${set.life} vida`],
      [set.defensePieces, `+${percent(set.defense)} defensa`],
      [set.recoveryPieces, `+${number.format(set.recovery)} vida/s al recuperarse`],
    ].map(([pieces, bonus]) => `${pieces}: ${bonus} (${count >= Number(pieces) ? 'activo' : 'pendiente'})`).join(' · ')))
    }
    const gear = new Map((member.items ?? []).map(item => [item.id, item]))
    fieldset.replaceChildren(...SLOTS.map(id => {
      const item = gear.get(member.equipment[id] ?? '')
      const control = element('button', '', 'inventory-slot')
      control.type = 'button'
      control.disabled = !item || busy
      control.setAttribute('aria-label', `${SLOT_NAMES[id]}: ${item ? displayItem(item) : 'vacío'}`)
      control.append(item ? icon(item.kind, item.rarity, planetItemIcon(item) ?? prehistoricItemFrame(item) ?? candyItemFrame(item) ?? waterItemIcon(item)) : element('span', '·', 'item-icon empty-slot'), element('span', item?.set ? `◆ ${SLOT_NAMES[id]}` : SLOT_NAMES[id]))
      if (item) {
        control.dataset.item = item.id
        control.setAttribute('aria-pressed', String(item.id === selected))
        control.addEventListener('focus', () => selectItem(item.id))
        control.addEventListener('click', () => selectItem(item.id))
      }
      return control
    }))
    const bag = backpack(member)
    capacity.textContent = `Mochila · ${bag.length}/${BACKPACK_CAPACITY}`
    const shown = bag.slice().reverse().filter(item => (!slot.value || ITEMS[item.kind].slot === slot.value) &&
      (!rarity.value || item.rarity === rarity.value) && (!favorites.checked || item.favorite))
    if (orderMode === 1) shown.sort((a, b) => SLOTS.indexOf(ITEMS[a.kind].slot) - SLOTS.indexOf(ITEMS[b.kind].slot))
    if (orderMode === 2) shown.sort((a, b) => DROP_RARITIES.indexOf(b.rarity) - DROP_RARITIES.indexOf(a.rarity))
    if (orderMode === 3) shown.sort((a, b) => b.level - a.level)
    if (orderMode === 4) {
      const score = new Map(shown.map(item => {
        if (reasonToEquip(member, item)) return [item.id, -100]
        const next = deriveStats(changeInventory(member, { kind: 'equip', id: item.id }))
        const total = stats(next).reduce((sum, row, index) => sum + Math.sign(row.value - baseline[index]!.value), 0)
        return [item.id, total - equipmentLossPenalty(derived, next) + equipmentLossPenalty(next, derived)]
      }))
      shown.sort((a, b) => score.get(b.id)! - score.get(a.id)! || DROP_RARITIES.indexOf(b.rarity) - DROP_RARITIES.indexOf(a.rarity) || b.level - a.level)
    }
    order.textContent = `Ordenar · ${ORDERS[orderMode]}`
    order.title = orderMode === 4 ? 'Más atributos que mejoran que empeoran. Ganar o perder efectos legendarios o piezas de conjunto cambia la prioridad.' : 'Cambiar criterio de ordenación'
    shownItems = new Set([...Object.values(member.equipment), ...shown.map(item => item.id)])
    const cells = shown.map(item => {
      const control = element('button', '', 'inventory-cell')
      control.type = 'button'
      control.disabled = busy
      control.dataset.item = item.id
      control.dataset.rarity = item.rarity
      control.title = displayItem(item)
      control.setAttribute('aria-label', `${displayItem(item)}${item.favorite ? ' · Favorito' : ''}`)
      control.setAttribute('aria-pressed', String(item.id === selected))
      control.append(icon(item.kind, item.rarity, planetItemIcon(item) ?? prehistoricItemFrame(item) ?? candyItemFrame(item) ?? waterItemIcon(item)), element('span',
        `N${item.level}${item.upgrade ? ` +${item.upgrade}` : ''}`, 'item-level'))
      if (item.set || item.favorite) control.append(element('span', `${item.set ? '◆' : ''}${item.favorite ? '★' : ''}`, 'favorite-star'))
      control.addEventListener('focus', () => selectItem(item.id))
      control.addEventListener('click', () => selectItem(item.id))
      return control
    })
    const filtering = slot.value || rarity.value || favorites.checked
    grid.replaceChildren(...cells, ...(filtering ? [] : Array.from({ length: BACKPACK_CAPACITY - bag.length }, () => element('span', '', 'inventory-cell empty-cell'))))
    if (filtering && !cells.length) grid.append(element('p', 'Ninguna pieza coincide.'))
    if (selected && !shownItems.has(selected)) selected = undefined
    drawSelection(member)
  }

  function drawSelection(member: Character): void {
    const bag = backpack(member)
    const item = selected ? member.items?.find(piece => piece.id === selected) : undefined
    destroy.hidden = true
    action.hidden = favorite.hidden = !item
    comparison.replaceChildren()
    comparison.toggleAttribute('data-menu-focus', !!item)
    comparison.scrollTop = 0
    find('#inventory-selected').textContent = item ? 'Comparación' : 'Selecciona una pieza'
    trade.hidden = true
    if (!item) return
    const worn = member.items?.find(piece => piece.id === member.equipment[ITEMS[item.kind].slot])
    const isEquipped = item === worn
    destroy.hidden = isEquipped || !allowDestroy()
    destroy.disabled = busy || !!item.favorite
    destroy.title = item.favorite ? 'Quita la marca de favorito antes de destruir' : 'Elimina esta pieza de la mochila'
    trade.hidden = isEquipped || participants.options.length < 2
    recipient.disabled = busy
    send.disabled = busy || !recipient.value || !!item.favorite
    send.textContent = pendingTransfer ? 'Confirmar transferencia' : 'Transferir pieza'
    if (!trade.hidden && item.favorite) comparison.append(element('p', 'Quita la marca de favorito para transferir.'))
    if (!isEquipped) comparison.append(itemDetail('Equipada', worn))
    comparison.append(itemDetail('Seleccionada', item))
    const reason = isEquipped ? bag.length >= BACKPACK_CAPACITY ? 'Mochila llena' : undefined : reasonToEquip(member, item)
    if (reason) comparison.prepend(element('p', isEquipped ? reason : `No compatible · ${reason}`, 'inventory-restriction'))
    else if (!isEquipped) {
      const next = changeInventory(member, { kind: 'equip', id: item.id })
      const { panel, table } = compareStats(member, next)
      comparison.prepend(panel)
      const more = element('details', '', 'inventory-more')
      more.append(element('summary', 'Ver atributos completos'), table)
      comparison.append(more)
    }
    action.textContent = isEquipped ? 'Desequipar' : 'Equipar'
    action.disabled = !!reason || busy
    favorite.disabled = busy
    favorite.setAttribute('aria-pressed', String(!!item.favorite))
    favorite.textContent = item.favorite ? 'Quitar favorito' : 'Marcar favorito'
  }

  function flash(effect: 'equip' | 'unequip'): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    animation?.cancel()
    const view = element('span', '', 'inventory-flash')
    view.style.backgroundImage = `url("${art(`effects/${effect}.png`)}")`
    find('.inventory-portrait', dialog).append(view)
    animation = view.animate(Array.from({ length: 12 }, (_, frame) => ({
      backgroundPosition: `${(frame % 6) * 20}% ${frame < 6 ? 0 : 100}%`, easing: 'steps(1, end)',
    })), { duration: 1000 })
    void animation.finished.catch(() => {}).then(() => view.remove())
  }

  async function apply(change: InventoryAction | { kind: 'transfer'; id: string; to: string }): Promise<void> {
    if (busy) return
    const id = participants.value
    const party = Array.from(participants.options, option => option.value)
    const focus = document.activeElement as HTMLElement | null
    busy = true
    pendingTransfer = false
    close.disabled = participants.disabled = true
    dialog.dataset.capturing = 'true'
    status.textContent = 'Guardando…'
    draw()
    try {
      const ok = await saves.confirm(data => {
        const member = characterById(data.profiles, id)
        if (!member) return
        if (change.kind === 'transfer') return { ...data, profiles: transferItem(data.profiles, party, id, change.to, change.id) }
        const next = changeInventory(member, change)
        if (next === member) return
        return change.kind === 'destroy' ? { ...data, profiles: replaceCharacter(data.profiles, next) } : recordEquipment(data, member, next)
      })
      if (!ok) throw new Error('El cambio no se guardó. Si hay otra pestaña abierta, recarga la partida.')
      const member = characterById(saves.data.profiles, id)!
      refreshCombat(member)
      if (change.kind === 'transfer') {
        refreshCombat(characterById(saves.data.profiles, change.to)!)
        selected = undefined
        sound('trade', { priority: 3, gain: .5 })
        status.textContent = 'Pieza transferida.'
        return
      }
      if (change.kind === 'destroy') {
        selected = undefined
        remembered.delete(id)
        sound('destroy', { priority: 3, gain: .5 })
        status.textContent = 'Pieza destruida.'
        return
      }
      if (change.kind === 'equip' || change.kind === 'unequip') {
        flash(change.kind)
        sound('equip', { priority: 3, gain: .5 })
      }
      status.textContent = change.kind === 'equip' ? 'Pieza equipada.' : change.kind === 'unequip' ? 'Pieza devuelta a la mochila.' : 'Favoritos guardados.'
    } catch (error) {
      sound('ui-denied', { priority: 3, gain: .42 })
      status.textContent = error instanceof Error ? error.message : 'No se pudo guardar el cambio.'
    } finally {
      busy = false
      close.disabled = participants.disabled = false
      delete dialog.dataset.capturing
      draw()
      if (focus?.isConnected && !focus.closest('[hidden]') && !focus.matches(':disabled')) focus.focus()
      else if (!favorite.hidden) favorite.focus()
      else (grid.querySelector<HTMLElement>('button') ?? order).focus()
    }
  }

  function recipients(): void {
    recipient.replaceChildren(new Option('Seleccionar', ''), ...Array.from(participants.options)
      .filter(option => option.value !== participants.value).map(option => new Option(option.text, option.value)))
  }

  recipient.addEventListener('change', () => {
    pendingTransfer = false
    status.textContent = ''
    draw()
  })
  send.addEventListener('click', () => {
    const item = character()?.items?.find(piece => piece.id === selected)
    if (!item || !recipient.value || busy) return
    if (pendingTransfer) {
      pendingTransfer = false
      void apply({ kind: 'transfer', id: item.id, to: recipient.value })
    } else {
      pendingTransfer = true
      status.textContent = `¿Transferir ${itemName(item)} a ${recipient.selectedOptions[0]!.text}?`
      draw()
    }
  })

  action.addEventListener('click', () => {
    const item = character()?.items?.find(entry => entry.id === selected)
    if (!item) return
    const target = ITEMS[item.kind].slot as Slot
    void apply(character()?.equipment[target] === item.id ? { kind: 'unequip', slot: target } : { kind: 'equip', id: item.id })
  })
  favorite.addEventListener('click', () => { if (selected) void apply({ kind: 'favorite', id: selected }) })
  for (const filter of [slot, rarity, favorites]) filter.addEventListener('change', () => {
    pendingTransfer = false
    status.textContent = ''
    draw()
  })
  participants.addEventListener('change', () => {
    selected = remembered.get(participants.value)
    pendingTransfer = false
    recipients()
    status.textContent = ''
    draw()
  })
  order.addEventListener('click', () => {
    orderMode = (orderMode + 1) % ORDERS.length
    draw()
  })
  destroy.addEventListener('click', () => {
    const item = character()?.items?.find(piece => piece.id === selected)
    if (!item || destroy.disabled || destroy.hidden) return
    destroyId = item.id
    find('#destroy-item-label').textContent = `¿Destruir ${displayItem(item)}? La pieza se perderá.`
    destruction.showModal()
    find('button', destruction).focus()
  })
  destruction.addEventListener('close', () => {
    destroyId = undefined
    if (!destroy.hidden && !destroy.disabled) destroy.focus()
  })
  find('#destroy-item-confirm').addEventListener('click', () => {
    const id = destroyId
    if (!id) return
    destruction.close()
    void apply({ kind: 'destroy', id })
  })
  dialog.addEventListener('inventory-navigation', event => {
    const direction = (event as CustomEvent<string>).detail
    const focus = document.activeElement as HTMLElement | null
    const more = comparison.querySelector<HTMLDetailsElement>('.inventory-more')
    const summary = more?.querySelector<HTMLElement>('summary')
    if (focus === comparison || summary && focus === summary) {
      event.preventDefault()
      const end = comparison.scrollHeight - comparison.clientHeight
      const selectedControl = dialog.querySelector<HTMLElement>('[data-item][aria-pressed=true]')
      const nextAction = action.disabled ? favorite : action
      const step = Math.max(32, comparison.clientHeight * .65)
      if (direction === 'right') nextAction.focus()
      else if (direction === 'left' || direction === 'up' && focus === comparison && comparison.scrollTop <= 1) selectedControl?.focus()
      else if (direction === 'down' && focus === comparison && summary && !more?.open && comparison.scrollTop >= end - 1) summary.focus()
      else if (direction === 'down' && (focus === summary && !more?.open || comparison.scrollTop >= end - 1)) nextAction.focus()
      else {
        if (focus === summary) comparison.focus({ preventScroll: true })
        comparison.scrollTop += direction === 'down' ? step : -step
      }
      return
    }
    if (!focus || !focus.matches('.inventory-cell[data-item], .inventory-slot[data-item]')) return
    const area = focus.parentElement!
    const controls = [...area.children]
    const columns = getComputedStyle(area).gridTemplateColumns.split(' ').length
    const index = controls.indexOf(focus)
    const horizontal = direction === 'left' || direction === 'right'
    const step = direction === 'up' ? -columns : direction === 'down' ? columns : direction === 'left' ? -1 : 1
    let at = index + step
    while (controls[at] && (!horizontal || Math.floor(at / columns) === Math.floor(index / columns))) {
      const candidate = controls[at] as HTMLElement
      if (candidate.matches('button:not(:disabled)')) {
        event.preventDefault()
        candidate.focus()
        return
      }
      at += step
    }
    event.preventDefault()
    if (direction === 'up') order.focus()
    else if (direction === 'right' && (comparison.scrollHeight > comparison.clientHeight || comparison.querySelector('.inventory-more'))) comparison.focus()
    else if (direction === 'right' || direction === 'down') (action.disabled ? favorite : action).focus()
    else fieldset.querySelector<HTMLElement>('button:not(:disabled)')?.focus()
  })
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault() })
  dialog.addEventListener('close', () => { animation?.cancel(); source?.focus() })

  return function open(ids: readonly string[], from?: HTMLElement, initial?: string): void {
    if (dialog.open) return
    const members = ids.flatMap(id => {
      const member = characterById(saves.data.profiles, id)
      return member ? [member] : []
    })
    if (!members.length) return
    source = from ?? document.activeElement as HTMLElement | null
    participants.replaceChildren(...members.map(member => new Option(member.name, member.id)))
    if (initial && members.some(member => member.id === initial)) participants.value = initial
    pendingTransfer = false
    recipients()
    find('#inventory-participant-field').hidden = members.length === 1
    selected = remembered.get(participants.value)
    slot.value = rarity.value = ''
    favorites.checked = false
    status.textContent = ''
    draw()
    dialog.showModal()
    if (members.length > 1) participants.focus()
    else (dialog.querySelector<HTMLElement>(`[data-item="${selected ?? ''}"]`) ?? grid.querySelector<HTMLElement>('button') ?? order).focus()
  }
}
