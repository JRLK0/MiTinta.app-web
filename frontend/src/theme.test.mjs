import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'

const source = readFileSync(new URL('../public/theme.js', import.meta.url), 'utf8')

function boot(stored, blocked = false) {
  const handlers = {}
  const meta = {}
  const dataset = {}
  const events = []
  const button = { setAttribute(key, value) { this[key] = value } }
  const listen = (name, handler) => { handlers[name] = handler }
  const localStorage = {
    getItem: () => { if (blocked) throw Error('unavailable'); return stored },
    setItem: (key, value) => { if (blocked) throw Error('unavailable'); stored = value },
  }
  runInNewContext(source, {
    Event, localStorage,
    document: { documentElement: { dataset }, querySelector: () => meta, querySelectorAll: () => [button], addEventListener: listen },
    window: { addEventListener: listen, dispatchEvent: event => events.push(event.type) },
  })
  return { dataset, meta, button, events, saved: () => stored,
    toggle: () => handlers.click({ target: { closest: () => button } }),
    sync: (key, newValue) => handlers.storage({ key, newValue }) }
}

describe('Tema compartido entre portada, privacidad y aplicación', () => {
  it('mantiene una única política en ambas rutas de distribución', () => {
    expect(source).toBe(readFileSync(new URL('../../theme.js', import.meta.url), 'utf8'))
  })
  it('carga Nocturna en la primera visita y descarta preferencias desconocidas', () => {
    for (const choice of [null, undefined, 'auto', 'dark', '']) {
      const first = boot(choice)
      expect(first.dataset.theme).toBe('dark')
      expect(first.meta.content).toBe('#030e24')
      expect(first.button['aria-pressed']).toBe('true')
      expect(first.saved()).toBe(choice)
    }
  })
  it('respeta el tema claro elegido y persiste los cambios en ambos sentidos', () => {
    const page = boot('light')
    expect(page.dataset.theme).toBe('light')
    expect(page.meta.content).toBe('#ffffff')
    page.toggle()
    expect(page.saved()).toBe('dark')
    page.toggle()
    expect(page.saved()).toBe('light')
    expect(page.button['aria-pressed']).toBe('false')
    expect(page.events.at(-1)).toBe('mitinta-theme-change')
  })
  it('sigue la elección de otra pestaña sin escuchar claves ajenas', () => {
    const page = boot()
    page.sync('otra-clave', 'light')
    expect(page.dataset.theme).toBe('dark')
    page.sync('mitinta-theme', 'light')
    expect(page.dataset.theme).toBe('light')
    page.sync(null, null)
    expect(page.dataset.theme).toBe('dark')
  })
  it('permite cambiar de tema aunque el navegador bloquee el almacenamiento', () => {
    const page = boot(null, true)
    expect(page.dataset.theme).toBe('dark')
    page.toggle()
    expect(page.dataset.theme).toBe('light')
  })
})
