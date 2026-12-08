import { appAudio, sound } from '../audio/game-audio.ts'
import { find } from './dom.ts'

export function setupAudioSettings(): void {
  const audio = appAudio()
  const dialog = find<HTMLDialogElement>('#audio-settings')
  const unlock = find<HTMLButtonElement>('#audio-unlock')
  const status = find('#audio-status')
  let opener: HTMLElement
  const muted = find<HTMLInputElement>('#audio-muted')
  const buses = ['master', 'music', 'sfx'] as const
  const values = audio.values
  for (const bus of buses) {
    const input = find<HTMLInputElement>(`#audio-${bus}`)
    input.value = String(Math.round(values[bus] * 100))
    input.addEventListener('input', () => audio.setSettings({ [bus]: Number(input.value) / 100 }))
  }
  muted.checked = values.muted
  muted.addEventListener('change', () => audio.setSettings({ muted: muted.checked }))

  function refresh(): void {
    unlock.disabled = audio.running
    status.textContent = audio.running ? 'Audio disponible.' :
      'Pulsa una tecla o haz clic en Activar sonido si el navegador requiere permiso de reproducción.'
  }

  for (const id of ['#open-audio', '#pause-audio']) {
    const button = find<HTMLButtonElement>(id)
    button.addEventListener('click', () => {
      opener = button
      refresh()
      dialog.showModal()
      find<HTMLInputElement>('#audio-master').focus()
    })
  }
  dialog.addEventListener('close', () => opener?.focus())
  unlock.addEventListener('click', () => void audio.unlock().then(refresh))
  const gesture = (event: Event) => {
    if (!event.isTrusted || audio.running || event instanceof KeyboardEvent && event.repeat) return
    void audio.unlock().then(() => { if (dialog.open) refresh() })
  }
  window.addEventListener('pointerdown', gesture, { capture: true })
  window.addEventListener('keydown', gesture, { capture: true })
  const visibility = () => void audio.setHidden(document.hidden || !document.hasFocus())
    .then(() => { if (dialog.open) refresh() })
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('blur', visibility)
  window.addEventListener('focus', visibility)
  document.addEventListener('focusin', event => {
    if (event.target instanceof HTMLElement && event.target.matches('button, select, summary, input')) {
      sound('ui-focus', { cooldownMs: 110, gain: .23 })
    }
  })
  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest('button:not(:disabled)')
    if (!button) return
    const back = button.matches('[data-home]') || button.closest('form[method="dialog"]')
    sound(back ? 'ui-back' : 'ui-confirm', { cooldownMs: 110, gain: .36 })
  })
}
