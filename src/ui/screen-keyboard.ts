import { find } from './dom.ts'

export function setupScreenKeyboard(): void {
  const dialog = find<HTMLDialogElement>('#screen-keyboard')
  const keys = find('#screen-keys')
  const display = find('#typed-name')
  let input: HTMLInputElement
  let opener: HTMLButtonElement

  function key(label: string, action: () => void): void {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.addEventListener('click', () => {
      action()
      display.textContent = input.value || 'Escribe un nombre'
    })
    keys.append(button)
  }

  for (const letter of 'abcdefghijklmnopqrstuvwxyzñáéíóúü0123456789-') {
    key(letter, () => {
      if (input.value.length < input.maxLength) input.value += input.value ? letter : letter.toUpperCase()
    })
  }
  key('Espacio', () => { if (input.value.length < input.maxLength) input.value += ' ' })
  key('Borrar', () => { input.value = [...input.value].slice(0, -1).join('') })
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-type-for]')) {
    button.addEventListener('click', () => {
      const target = document.getElementById(button.dataset.typeFor ?? '')
      if (!(target instanceof HTMLInputElement)) return
      input = target
      opener = button
      display.textContent = input.value || 'Escribe un nombre'
      dialog.showModal()
      find('button', keys).focus()
    })
  }
  dialog.addEventListener('close', () => opener.focus())
}
