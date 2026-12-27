import { useModal } from './useModal'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, ChevronRight, GalleryVerticalEnd, Layers3, Search, Swords, X } from 'lucide-react'
import { Jewel, Wordmark } from '../../shared/Identity'
import { ThemeToggle } from '../../shared/ThemeToggle'
import { appUrl, setRouteParameter, viewLabels, type AppView } from './navigation'
import { cardPrice, cardTitle, catalogReprints, isFoilOnlyRarity, loadCatalog, type CatalogCard } from './catalog'
import { findPrintings, indexCatalog, toViewerCard } from './cardLookup'
import { CardViewer, type AddCopy, type OwnershipForCard } from './CardDialog'

type Props = {
  view: AppView
  onNavigate: (view: AppView) => void
  account: ReactNode
  onRequireSignIn?: () => void
  ownershipForCard?: OwnershipForCard
  onAddCopy?: AddCopy
}

const destinations = [
  ['catalog', GalleryVerticalEnd], ['albums', BookOpen], ['collection', Layers3], ['decks', Swords],
] as const

function QuickFind({ onClose, onSelect, ownershipForCard }: {
  onClose: () => void
  onSelect: (card: CatalogCard, printings: CatalogCard[]) => void
  ownershipForCard?: OwnershipForCard
}) {
  const box = useModal()
  const [cards, setCards] = useState<CatalogCard[]>([])
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const [retry, setRetry] = useState(0)
  const index = useMemo(() => indexCatalog(cards), [cards])
  const results = useMemo(() => findPrintings(index, query), [index, query])
  const choose = (card: CatalogCard) => {
    const reprints = catalogReprints(cards).get(card.id) ?? []
    onSelect(card, [card, ...reprints])
  }

  useEffect(() => {
    let active = true
    loadCatalog().then(list => { if (active) setCards(list) }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [retry])
  useEffect(() => {
    box.current?.querySelector('#quick-' + cursor)?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [cursor, results])

  return createPortal(<dialog className="quick-find" ref={box} aria-label="Buscar una carta"
    onCancel={event => { event.preventDefault(); onClose() }}
    onPointerDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <div>
      <header>
        <Search aria-hidden="true" />
        <input role="combobox" aria-expanded={results.length > 0} aria-controls="quick-list"
          aria-activedescendant={results[cursor] ? 'quick-' + cursor : undefined}
          autoComplete="off" autoCapitalize="none" maxLength={100} aria-label="Buscar una carta"
          placeholder="Nombre, edición o #número" value={query} onChange={event => { setCursor(0); setQuery(event.target.value) }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing || !results.length) return
            if (event.key === 'Enter' && results[cursor]) { event.preventDefault(); choose(results[cursor]) }
            else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              setCursor(i => (i + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
            }
          }} />
        <button type="button" aria-label="Cerrar búsqueda" onClick={onClose}><X aria-hidden="true" /></button>
      </header>
      {failed ? <p role="alert">No se pudo cargar el catálogo. <button onClick={() => { setFailed(false); setRetry(n => n + 1) }}>Reintentar</button></p>
        : !query.trim() ? <div className="quick-examples"><span>Prueba con</span>{['Elsa', 'Stitch', 'Mickey Mouse'].map(name =>
          <button key={name} onClick={() => { setQuery(name); setCursor(0); box.current?.querySelector('input')?.focus() }}>{name}</button>)}</div>
        : !cards.length ? <p role="status">Abriendo el catálogo…</p>
        : !results.length ? <p role="status">No hay coincidencias. Prueba con otro nombre o número.</p> : null}
      <div id="quick-list" role="listbox" aria-label="Resultados de cartas">
        {results.map((card, i) => {
          const owned = ownershipForCard?.(toViewerCard(card))
          const total = owned && owned.normal + owned.foil
          const price = cardPrice(card)
          return <button key={card.id} id={'quick-' + i} type="button" role="option" aria-selected={cursor === i} tabIndex={-1}
            onClick={() => choose(card)}>
            {card.image_url ? <img src={card.image_url} width="46" height="64" alt="" /> : <Layers3 />}
            <span><strong>{cardTitle(card)}</strong><small>{card.set_name} · #{card.collector_number}{total ? ' · ×' + total : ''}</small></span>
            {price != null && <b>{price.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</b>}
            <ChevronRight aria-hidden="true" />
          </button>
        })}
      </div>
    </div>
  </dialog>, document.body)
}

export function AppNavigation({ view, onNavigate, account, ownershipForCard, onAddCopy, onRequireSignIn }: Props) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<{ card: CatalogCard; printings: CatalogCard[] } | null>(null)
  const trigger = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const invoke = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k' || event.altKey || event.repeat) return
      if (document.querySelector('[aria-modal="true"], dialog[open]')) return
      event.preventDefault()
      trigger.current = document.activeElement as HTMLElement
      setOpen(true)
    }
    window.addEventListener('keydown', invoke)
    return () => window.removeEventListener('keydown', invoke)
  }, [])

  const end = () => {
    setOpen(false)
    setSelected(null)
    const opener = trigger.current
    requestAnimationFrame(() => { if (opener?.isConnected && document.activeElement === document.body) opener.focus({ preventScroll: true }) })
  }
  const quick = <button type="button" className="quick-launch" title="Buscar una carta (Ctrl + K)"
    aria-label="Búsqueda rápida de cartas" aria-keyshortcuts="Control+k Meta+k" aria-haspopup="dialog"
    onClick={event => { trigger.current = event.currentTarget; setOpen(true) }}>
    <Jewel /><span>Buscar<kbd aria-hidden="true">Ctrl K</kbd></span>
  </button>
  const tabs = destinations.map(([target, Icon]) =>
    <a key={target} href={appUrl(target)} className={target === view ? 'active' : ''} aria-current={target === view ? 'page' : undefined}
      onClick={event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        if (target === view) {
          const detail = target === 'albums' ? 'album' : target === 'decks' ? 'editor' : null
          if (detail && new URLSearchParams(location.search).has(detail)) {
            setRouteParameter(detail, null)
            return
          }
          window.scrollTo({ top: 0, behavior: 'instant' })
          return
        }
        onNavigate(target)
      }}><Icon aria-hidden="true" />{viewLabels[target]}</a>)

  return <>
    <header className="topbar night-nav">
      <Wordmark home={import.meta.env.BASE_URL.replace(/collection\/$/, '')} />
      <nav className="view-tabs desktop-view-tabs" aria-label="Navegación principal">{tabs}</nav>
      <div className="header-actions">{quick}<ThemeToggle />{account}</div>
    </header>
    <nav className="app-bottom-nav night-nav" aria-label="Navegación principal">
      {tabs.slice(0, 2)}{quick}{tabs.slice(2)}
    </nav>
    {open && <QuickFind onClose={end} ownershipForCard={ownershipForCard}
      onSelect={(card, printings) => { setOpen(false); setSelected({ card, printings }) }} />}
    {selected && <CardViewer card={toViewerCard(selected.card)} printings={selected.printings.map(toViewerCard)}
      foil={isFoilOnlyRarity(selected.card.rarity)} canToggleFoil={selected.card.foil_price_eur != null}
      ownershipForCard={ownershipForCard} onAddCopy={onAddCopy} onRequireSignIn={onRequireSignIn} onClose={end} />}
  </>
}
