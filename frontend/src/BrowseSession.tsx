import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUp, ChevronDown } from 'lucide-react'
import { useAppLocation } from './navigation'

// Search, pages and positions belong to the current session, not to the next user of this computer.
const State = createContext<Map<string, unknown> | null>(null)

export function BrowseSession({ children }: { children: ReactNode }) {
  const [values] = useState(() => new Map<string, unknown>())
  return <State.Provider value={values}>{children}</State.Provider>
}

export function useBrowseValue<T>(key: string, initial: T) {
  const values = useContext(State)
  const [value, setValue] = useState<T>(() => values?.has(key) ? values.get(key) as T : initial)
  useLayoutEffect(() => { values?.set(key, value) }, [key, values, value])
  return [value, setValue] as const
}

const batch = 72
export function useCardWindow<T>(cards: T[], key: string, criteria: string) {
  const [page, setPage] = useBrowseValue('window:' + key, { criteria, limit: batch })
  const limit = page.criteria === criteria ? page.limit : batch
  const more = useRef<HTMLButtonElement>(null)
  const hasMore = limit < cards.length
  const advance = () => setPage(current => ({
    criteria, limit: (current.criteria === criteria ? current.limit : batch) + batch,
  }))

  useEffect(() => {
    if (page.criteria !== criteria) setPage({ criteria, limit: batch })
  }, [criteria, page.criteria, setPage])
  useEffect(() => {
    const button = more.current
    if (!button || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect()
        setPage(current => current.criteria === criteria && current.limit === limit
          ? { criteria, limit: limit + batch } : current)
      }
    }, { rootMargin: '640px 0px' })
    observer.observe(button)
    return () => observer.disconnect()
  }, [criteria, hasMore, limit, setPage])

  return {
    items: cards.slice(0, limit),
    loader: hasMore ? <button className="more-cards" type="button" ref={more} onClick={advance}>
      Ver más cartas <ChevronDown aria-hidden="true" />
    </button> : null,
  }
}

export function BrowsePosition({ mode }: { mode?: string }) {
  const positions = useRef(new Map<string, number>())
  const { view, album, editor } = useAppLocation()
  const key = [view, view === 'collection' ? mode : view === 'albums' ? album : view === 'decks' ? editor : ''].join(':')
  const [visible, setVisible] = useState(false)
  useLayoutEffect(() => {
    const original = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    return () => { window.history.scrollRestoration = original }
  }, [])

  useLayoutEffect(() => {
    const target = positions.current.get(key) ?? 0
    let restoring = true
    let observer: ResizeObserver | undefined
    const stop = () => { restoring = false; observer?.disconnect() }
    const save = () => {
      if (!restoring) positions.current.set(key, window.scrollY)
      setVisible(window.scrollY > Math.max(540, window.innerHeight * .85))
    }
    const restore = () => {
      if (!restoring) return
      window.scrollTo({ top: target, behavior: 'instant' })
      if (Math.abs(window.scrollY - target) < 2) stop()
      save()
    }
    if (target > 0) {
      observer = new ResizeObserver(restore)
      observer.observe(document.body)
    }
    restore()
    const timer = window.setTimeout(stop, 2500)
    window.addEventListener('scroll', save, { passive: true })
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchstart', stop, { passive: true })
    window.addEventListener('keydown', stop)
    return () => {
      stop()
      clearTimeout(timer)
      window.removeEventListener('scroll', save)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
      window.removeEventListener('keydown', stop)
    }
  }, [key])
  if (!visible) return null
  return <button type="button" className="back-top" aria-label="Volver arriba" title="Volver arriba" onClick={event => {
    document.querySelector<HTMLElement>('.collection-main')?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: event.detail && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' })
  }}><ArrowUp aria-hidden="true" /></button>
}
