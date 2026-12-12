import { music, resetSounds } from './audio/game-audio.ts'
import { setupAudioSettings } from './ui/audio-settings.ts'
import { campaignIdentity, DIFFICULTIES, WORLDS } from './content/worlds.ts'
import { findDungeonCheckpoint } from './persistence/schema.ts'
import { campaignCompletionNotice, dungeonRouteUnlocked, nextCampaignMap, portalProgress, type DungeonRoute } from './domain/campaign.ts'
import { ArenaRuntime } from './game/runtime.ts'
import { Controls } from './input/controls.ts'
import { SaveSession } from './persistence/repository.ts'
import type { GameMode, Participant } from './domain/party.ts'
import type { DevicePreference } from './domain/roster.ts'
import { setupDiagnostics } from './ui/diagnostics.ts'
import { find } from './ui/dom.ts'
import { setupNavigation } from './ui/navigation.ts'
import { setupParty } from './ui/party-menu.ts'
import { setupInventory } from './ui/inventory.ts'
import { setupVillage } from './ui/village.ts'
import { characterById } from './domain/inventory.ts'
import { setupProfiles } from './ui/profiles.ts'
import { downloadSave, setupSaveMenu } from './ui/save-menu.ts'
import { setupScreenKeyboard } from './ui/screen-keyboard.ts'
import './style.css'
import './ui/menu.css'
import './ui/presentation.css'
import './ui/qa04.css'
import './ui/laptop-fit.css'

const saves = await SaveSession.open()
const controls = new Controls(saves.data.calibrations, calibrations => saves.update({ ...saves.data, calibrations }))
const arena = new ArenaRuntime(controls, saves, openPause)
const notice = find('#menu-notice')
const pause = find<HTMLDialogElement>('#arena-menu')
const home = find('#open-party')
const internalTools = new URLSearchParams(location.search).get('diagnostico') === '1'
for (const selector of ['#enter-arena', '#enter-laboratory']) find(selector).hidden = !internalTools
let returning = false
let villageParty: Participant[] = []
let inForest = false
let compactPlay = false
let selectedRoute: DungeonRoute | undefined
const returnDialog = find<HTMLDialogElement>('#return-village-dialog')
const pauseVillage = find('#pause-village')
const returnStatus = find('#village-return-status')
const exportUnsaved = find<HTMLButtonElement>('#export-unsaved-expedition')
const leaveUnsaved = find<HTMLButtonElement>('#leave-unsaved-expedition')
const confirmReturn = find<HTMLButtonElement>('#confirm-village-return')
const confirmUnsaved = find<HTMLButtonElement>('#confirm-unsaved-expedition')
type ExitScreen = 'home' | 'party' | 'village'
let unsavedExit: ExitScreen | undefined

function offerUnsavedExit(screen?: ExitScreen): void {
  unsavedExit = screen
  exportUnsaved.hidden = leaveUnsaved.hidden = !screen
  returnStatus.textContent = screen
    ? 'No se pudo guardar la expedición. Puedes exportar una copia, reintentar o salir sin guardar.'
    : ''
}

const temporaryWarning = find('#temporary-save-warning')
if (!saves.durable) {
  temporaryWarning.textContent = 'Sesión temporal: el navegador no puede guardar. Puedes exportar tus perfiles y los datos disponibles.'
  temporaryWarning.hidden = false
}

function announce(message: string): void {
  notice.textContent = message
  notice.hidden = !message
}

const inventory = setupInventory(saves, character => arena.setEquipment(character), () => arena.active)
const profiles = setupProfiles(saves, announce, inventory)
const party = setupParty(controls, saves, (participants, mode) => enterArena(participants, mode), participants => {
  villageParty = participants
  show('village')
}, inventory, participants => {
  const ids = participants.map(({ character }) => character.id)
  if (!selectedRoute || !findDungeonCheckpoint(saves.data, selectedRoute.mapId, ids) ||
      !dungeonRouteUnlocked(saves.data.profiles, ids, selectedRoute)) {
    announce('La expedición guardada ya no está disponible para este equipo.')
    return
  }
  villageParty = participants
  enterArena(participants, 'dungeon', selectedRoute)
})
const village = setupVillage(saves, inventory, enterDungeon, () => show('party', villageParty.map(({ character }) => character.id)))

function enterDungeon(route: DungeonRoute): void {
  const members = villageParty.flatMap(({ character, device }) => {
    const current = characterById(saves.data.profiles, character.id)
    return current ? [{ character: current, device }] : []
  })
  const ids = members.map(({ character }) => character.id)
  if (members.length !== villageParty.length || !members.length) return
  if (!dungeonRouteUnlocked(saves.data.profiles, ids, route)) return
  selectedRoute = route
  enterArena(members, 'dungeon', route)
}
const pauseInventory = find<HTMLButtonElement>('#pause-inventory')
pauseInventory.addEventListener('click', () => inventory(arena.inventoryCharacters, pauseInventory))

setupAudioSettings()
setupScreenKeyboard()
setupSaveMenu(saves, announce, () => {
  controls.restore(saves.data.calibrations)
  profiles.render()
})

function show(screen: 'home' | 'profiles' | 'party' | 'village' | 'saves' | 'arena', ids?: string[], resumeMode?: GameMode): void {
  if (screen !== 'arena') { resetSounds(); music('village') }
  document.body.classList.toggle('compact-play', screen === 'arena' && compactPlay)
  document.body.classList.toggle('internal-laboratory', screen === 'arena' && !compactPlay)
  if (screen !== 'village') village.hide()
  for (const route of ['home', 'profiles', 'party', 'village', 'saves', 'arena']) find(`#${route}-screen`).hidden = screen !== route
  find('#menu-hints').hidden = screen === 'arena'
  announce('')
  if (screen === 'home') {
    find('#open-legacy').hidden = !internalTools || saves.data.legacyRound === undefined
    const expedition = saves.data.dungeons?.[0]
    find('#resume-dungeon').hidden = !expedition
    const identity = expedition && campaignIdentity(expedition.dungeon.mapId)
    find('#resume-dungeon-summary').textContent = identity
      ? `${WORLDS[identity.world].name} · Fase ${WORLDS[identity.world].phases.findIndex(phase => phase.id === identity.phase) + 1} · ${DIFFICULTIES[identity.difficulty].name}`
      : expedition ? 'Bosque encantado · Expedición original' : ''
    const resume = find('#resume-party')
    const checkpoint = saves.data.arenas.find(entry => entry.forest || internalTools)
    resume.hidden = !checkpoint
    resume.textContent = checkpoint?.forest ? 'Continuar Bosque encantado' : 'Continuar partida'
    home.focus()
  } else if (screen === 'profiles') {
    profiles.render()
    profiles.focus()
  } else if (screen === 'party') party.show(ids, resumeMode)
  else if (screen === 'village') village.show(villageParty.map(({ character }) => character.id), selectedRoute)
  else if (screen === 'saves') find('#export-save').focus()
}

function enterArena(participants?: Participant[], mode: GameMode = 'arena', route?: DungeonRoute): void {
  if (returning || arena.active || !internalTools && (mode === 'arena' || mode === 'laboratory')) return
  if (participants && mode !== 'laboratory' && !route?.star) {
    const preferences = new Map<string, DevicePreference>(participants.map(({ character, device }) => [
      character.id, device.kind === 'keyboard' ? device : { kind: 'pad', fingerprint: device.fingerprint },
    ]))
    const profiles = saves.data.profiles.map(profile => ({
      ...profile,
      characters: profile.characters.map(character => {
        const device = preferences.get(character.id)
        return device ? { ...character, device } : character
      }),
    }))
    void saves.update({ ...saves.data, profiles })
  }
  inForest = mode === 'dungeon'
  compactPlay = mode !== 'laboratory'
  if (!compactPlay) music(undefined)
  find('#play-again').hidden = true
  show('arena')
  arena.start(participants, mode, route)
}

function openPause(): void {
  if (!arena.active || returning || document.querySelector('dialog[open]')) return
  arena.pause(true)
  pauseVillage.hidden = !inForest
  find('#pause-restart').hidden = !!selectedRoute?.star && inForest
  offerUnsavedExit(!saves.durable && inForest ? 'village' : undefined)
  pauseInventory.hidden = !arena.inventoryCharacters.length
  const partyInfo = find<HTMLDetailsElement>('#pause-party-info')
  partyInfo.open = false
  find('#pause-party-details').replaceChildren(...Array.from(document.querySelectorAll('#party .player-card'), card => {
    const row = document.createElement('li')
    row.textContent = ['h3', '.device', '.skill-status', '.player-controls'].map(selector =>
      card.querySelector(selector)?.textContent).filter(Boolean).join(' · ')
    return row
  }))
  pause.showModal()
  find('button', pause).focus()
}

async function stopArena(screen: ExitScreen, next?: string, discard = false): Promise<void> {
  if (returning) return
  returning = true
  const completed = !discard && screen === 'village' && !next && selectedRoute && !selectedRoute.star &&
    find('#arena-message').dataset.phase === 'victory' && !nextCampaignMap(selectedRoute.mapId)
    ? campaignIdentity(selectedRoute.mapId) : undefined
  const devices = screen === 'village' ? arena.confirmedDevices : undefined
  const stopped = await arena.stop(discard ? 'discard' : inForest || screen === 'village' ? 'required' : 'best-effort')
  if (returnDialog.open) returnDialog.close()
  if (!stopped) {
    returning = false
    if (!pause.open) openPause()
    offerUnsavedExit(screen)
    if (screen === 'village' && !pauseVillage.hidden) pauseVillage.focus()
    else exportUnsaved.focus()
    return
  }
  offerUnsavedExit()
  pause.close()
  if (devices?.length === villageParty.length) {
    villageParty = villageParty.map((member, index) => ({ ...member, device: devices[index]! }))
  }
  if (next) selectedRoute = { mapId: next }
  show(screen)
  if (discard) announce('Saliste sin guardar en este navegador. La copia guardada anteriormente no se ha sobrescrito.')
  if (completed?.difficulty === 'adventurer') {
    const world = completed.world
    const participants = villageParty.map(({ character }) => character.id)
    if (portalProgress(saves.committed.profiles, participants, world).complete) {
      find('#village-status').textContent = campaignCompletionNotice(world)
    }
  }
  returning = false
  if (next) enterDungeon({ mapId: next })
}

home.addEventListener('click', () => { selectedRoute = undefined; show('party') })
find('#open-profiles').addEventListener('click', () => show('profiles'))
find('#party-profiles').addEventListener('click', () => show('profiles'))
find('#open-saves').addEventListener('click', () => show('saves'))
find('#open-legacy').addEventListener('click', () => enterArena())
find('#resume-dungeon').addEventListener('click', () => {
  const checkpoint = saves.data.dungeons?.[0]
  if (!checkpoint) return
  selectedRoute = { mapId: checkpoint.dungeon.mapId }
  show('party', checkpoint.characters, 'dungeon')
})
find('#resume-party').addEventListener('click', () => {
  const checkpoint = saves.data.arenas.find(entry => entry.forest || internalTools)
  show('party', checkpoint?.characters, checkpoint?.forest ? 'forest' : undefined)
})
for (const button of document.querySelectorAll('[data-home]')) button.addEventListener('click', () => show('home'))
find('#pause-arena').addEventListener('click', openPause)
function openReturnDialog(discard: boolean): void {
  find('#village-return-title').textContent = discard ? 'Salir sin guardar' : 'Volver a la aldea'
  find('#village-return-description').textContent = discard
    ? 'El progreso no guardado de esta expedición puede perderse. Puedes cancelar para exportar los datos disponibles; la copia puede no incluir este intento.'
    : selectedRoute?.star ? 'Salir termina este intento del desafío.'
      : 'Se guardará la expedición y podrás reanudarla desde el portal.'
  confirmReturn.hidden = discard
  confirmUnsaved.hidden = !discard
  returnDialog.showModal()
  find('button', returnDialog).focus()
}
pauseVillage.addEventListener('click', () => {
  if (!saves.durable) offerUnsavedExit('village')
  openReturnDialog(!saves.durable)
})
exportUnsaved.addEventListener('click', () => {
  if (!unsavedExit) return
  downloadSave(saves.data, 'sesion')
})
leaveUnsaved.addEventListener('click', () => { if (unsavedExit) openReturnDialog(true) })
returnDialog.addEventListener('close', () => {
  if (pause.open && !returning) (confirmUnsaved.hidden ? pauseVillage : leaveUnsaved).focus()
})
async function finishReturn(screen: ExitScreen, discard = false): Promise<void> {
  if (returning) return
  returnDialog.dataset.capturing = 'true'
  const controls = [...returnDialog.querySelectorAll('button')]
  for (const control of controls) control.disabled = true
  try { await stopArena(screen, undefined, discard) } finally {
    delete returnDialog.dataset.capturing
    for (const control of controls) control.disabled = false
  }
}
confirmReturn.addEventListener('click', () => void finishReturn('village'))
confirmUnsaved.addEventListener('click', () => { if (unsavedExit) void finishReturn(unsavedExit, true) })
returnDialog.addEventListener('cancel', event => { if (returning) event.preventDefault() })
find('#victory-next').addEventListener('click', () => {
  const next = arena.nextMapId
  if (next) void stopArena('village', next)
})
find('#victory-village').addEventListener('click', () => void stopArena('village'))
find('#change-team').addEventListener('click', () => void stopArena('party'))
find('#leave-arena').addEventListener('click', () => void stopArena('home'))
pause.addEventListener('close', () => {
  if (arena.active && !returning && !document.querySelector('dialog[open]')) {
    arena.pause(false)
    arena.focus()
  }
})
setupDiagnostics(controls, paused => {
  arena.pause(paused || pause.open)
  if (!paused && pause.open) requestAnimationFrame(() => find('#pause-diagnostics').focus())
})

setupNavigation(controls, () => arena.active && !['victory', 'defeat', 'checkpoint'].includes(find('#arena-message').dataset.phase ?? ''),
  () => {
    if (arena.active) openPause()
    else if (!find('#village-screen').hidden) show('party', villageParty.map(({ character }) => character.id))
    else show('home')
  }, openPause)
window.setInterval(() => {
  if (!find('#party-screen').hidden) party.refresh()
}, 200)

const fullscreen = find<HTMLButtonElement>('#fullscreen')
const pauseFullscreen = find<HTMLButtonElement>('#pause-fullscreen')
pauseFullscreen.addEventListener('click', () => fullscreen.click())
find('#pause-diagnostics').addEventListener('click', () => find('#open-diagnostics').click())
find('#pause-restart').addEventListener('click', () => { pause.close(); find('#restart').click() })
const fullscreenLabel = find('#fullscreen-label')
fullscreen.disabled = pauseFullscreen.disabled = !document.fullscreenEnabled
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    fullscreenLabel.textContent = pauseFullscreen.textContent = 'Pantalla completa no disponible'
  }
  if (arena.active && !pause.open) arena.focus()
})
document.addEventListener('fullscreenchange', () => {
  fullscreenLabel.textContent = pauseFullscreen.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'
})

show('home')
announce(saves.startupNotice)
