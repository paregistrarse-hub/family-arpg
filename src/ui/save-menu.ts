import type { SaveSession } from '../persistence/repository.ts'
import { checkImportSize, exceedsTextLimit, MAX_PASTE_BYTES, parseImport, type GameSave } from '../persistence/schema.ts'
import { find } from './dom.ts'

export function downloadSave(data: GameSave, label: string): void {
  const file = new Blob([JSON.stringify(data)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = `wildverse-${label}.json`
  link.click()
  // Keep the URL valid while the browser starts saving the file.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function setupSaveMenu(saves: SaveSession, announce: (message: string) => void, restored: () => void): void {
  const dialog = find<HTMLDialogElement>('#import-dialog')
  const open = find<HTMLButtonElement>('#import-save')
  const file = find<HTMLInputElement>('#import-file')
  const content = find<HTMLTextAreaElement>('#import-content')
  const status = find('#import-status')
  const confirm = find<HTMLButtonElement>('#apply-import')
  const review = find<HTMLButtonElement>('#validate-import')
  const cancel = find<HTMLButtonElement>('form[method="dialog"] button', dialog)
  let staged: ReturnType<typeof parseImport> | undefined

  find('#export-save').addEventListener('click', () => downloadSave(saves.data, 'partida'))
  find('#export-before-import').addEventListener('click', () => {
    const backup = saves.beforeImport()
    if (backup) downloadSave(backup, 'anterior')
    else announce('Todavía no hay una copia anterior a una importación.')
  })

  function reset(): void {
    staged = undefined
    confirm.hidden = true
    status.textContent = ''
  }
  open.addEventListener('click', () => {
    file.value = ''
    content.value = ''
    reset()
    dialog.showModal()
    file.focus()
  })
  file.addEventListener('change', () => { content.value = ''; reset() })
  content.addEventListener('input', () => { file.value = ''; reset() })
  review.addEventListener('click', async () => {
    const chosen = file.files?.[0]
    review.disabled = true
    reset()
    try {
      if (chosen) checkImportSize(chosen.size)
      if (!chosen && exceedsTextLimit(content.value, MAX_PASTE_BYTES)) {
        throw new Error('Para copias de más de 4 MiB, selecciona el archivo JSON.')
      }
      const text = chosen ? await chosen.text() : content.value
      if (!dialog.open || (chosen ? file.files?.[0] !== chosen : content.value !== text)) return
      staged = parseImport(text, saves.data)
      status.textContent = staged.legacy
        ? 'Copia v0.1 válida. Se restaurará la arena del prototipo y se conservarán tus perfiles.'
        : `Copia válida · ${staged.data.profiles.length} perfiles. Al restaurarla se reemplazarán los datos actuales. Podrás exportar una copia de los datos anteriores.`
      confirm.hidden = false
      confirm.focus()
    } catch (error) {
      status.textContent = (error as Error).message
    } finally {
      review.disabled = false
    }
  })
  dialog.addEventListener('cancel', event => {
    if (confirm.disabled) event.preventDefault()
  })
  confirm.addEventListener('click', async () => {
    if (!staged || confirm.disabled) return
    dialog.dataset.capturing = 'true'
    confirm.disabled = review.disabled = file.disabled = content.disabled = cancel.disabled = true
    try {
      const done = await saves.import(staged.data)
      if (!done) {
        status.textContent = 'No se pudo restaurar la copia en IndexedDB. Tus datos actuales se conservan.'
        return
      }
      restored()
      dialog.close()
      announce(saves.durable ? 'Copia restaurada.' : 'Copia restaurada para esta sesión. IndexedDB no está disponible.')
    } finally {
      delete dialog.dataset.capturing
      confirm.disabled = review.disabled = file.disabled = content.disabled = cancel.disabled = false
    }
  })
  dialog.addEventListener('close', () => open.focus())
}
