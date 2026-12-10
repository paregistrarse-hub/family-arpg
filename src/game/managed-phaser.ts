import Phaser from 'phaser'

/** Phaser 3.90 installs document/window visibility hooks at the end of
 * Game.start but doesn't detach them on destroy. Our arena creates a new Game
 * every visit. Scope the capture to Phaser's synchronous boot and release
 * precisely those hooks when the game is destroyed. */
export class ManagedPhaserGame extends Phaser.Game {
  protected override start(): void {
    const ownAdd = Object.getOwnPropertyDescriptor(document, 'addEventListener')
    const add = document.addEventListener
    const previousBlur = window.onblur
    const previousFocus = window.onfocus
    const listeners: Array<{ type: string; handler: EventListenerOrEventListenerObject; options?: boolean | AddEventListenerOptions }> = []
    const intercept: typeof document.addEventListener = function (this: Document, type: string,
      handler: EventListenerOrEventListenerObject | null, options?: boolean | AddEventListenerOptions): void {
      Reflect.apply(add, this, [type, handler, options])
      if (this === document && handler && /^(?:webkit|moz|ms)?visibilitychange$/.test(type)) {
        listeners.push({ type, handler, options })
      }
    }
    const restoreAdd = () => {
      if (ownAdd) Object.defineProperty(document, 'addEventListener', ownAdd)
      else Reflect.deleteProperty(document, 'addEventListener')
    }
    Object.defineProperty(document, 'addEventListener', { configurable: true, writable: true, value: intercept })
    try {
      super.start()
    } finally {
      restoreAdd()
      const installedBlur = window.onblur
      const installedFocus = window.onfocus
      this.events.once(Phaser.Core.Events.DESTROY, () => {
        for (const { type, handler, options } of listeners) document.removeEventListener(type, handler, options)
        if (window.onblur === installedBlur) window.onblur = previousBlur
        if (window.onfocus === installedFocus) window.onfocus = previousFocus
      })
    }
  }
}
