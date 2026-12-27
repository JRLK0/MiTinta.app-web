import { catalogSlots, type CatalogSlot } from './catalogSlots'
import { useEffect, useMemo, useRef, useState } from 'react'
import { RefreshCw, Search, Sparkles } from 'lucide-react'
import { useBrowseValue, useCardWindow } from './BrowseSession'
import { toFilterableCard, toViewerCard, cardRarity } from './cardLookup'
import { CardViewer, type AddCopy, type OwnershipForCard } from './CardDialog'
import { cardPrice, cardTitle, catalogReprints, isFoilOnlyRarity, loadCatalog, type CatalogCard } from './catalog'
import { CardFilterBar, COMMON_SORT_OPTIONS } from './CardFilterBar'
import { EMPTY_CARD_FILTERS, filterCards, sortCards, type CardFilterState, type CommonSortMode } from './cardFilters'

export function CatalogBrowser({ ownershipForCard, onAddCopy, onRequireSignIn, initialSet, title = 'Catálogo' }: { ownershipForCard?: OwnershipForCard; onAddCopy?: AddCopy; onRequireSignIn?: () => void; initialSet?: string; title?: string }) {
  const [cards, setCards] = useState<CatalogCard[]>([])
  const key = initialSet ? 'album:' + initialSet : 'catalog'
  const start = useRef(new URLSearchParams(window.location.search))
  const query = initialSet ? '' : start.current.get('q')?.slice(0, 140) ?? ''
  const [filters, setFilters] = useBrowseValue<CardFilterState>(key + ':filters', { ...EMPTY_CARD_FILTERS, query })
  const [sort, setSort] = useBrowseValue<CommonSortMode>(key + ':sort', 'set')
  const [availability, setAvailability] = useBrowseValue<'ALL' | 'PRICED' | 'FOIL' | 'REPRINT'>(key + ':availability', 'ALL')
  const [error, setError] = useState('')
  const [selectedCard, setSelectedCard] = useState<CatalogCard | null>(null)

  useEffect(() => {
    let active = true
    loadCatalog().then(list => {
      if (!active) return
      setCards(list)
      const id = !initialSet && start.current.get('card')
      if (id) setSelectedCard(list.find(card => card.id === id) ?? null)
    }).catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'No se pudo cargar el catálogo.') })
    return () => { active = false }
  }, [initialSet])

  function dropInitialParam(name: 'card' | 'q') {
    if (!start.current.has(name)) return
    const url = new URL(window.location.href)
    url.searchParams.delete(name)
    start.current.delete(name)
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
  }

  const slots = useMemo(() => {
    const list = catalogSlots(cards)
    return initialSet ? list.filter(card => card.set_code === initialSet) : list
  }, [cards, initialSet])
  const reprints = useMemo(() => catalogReprints(cards), [cards])
  const reprintIds = useMemo(() => new Set(reprints.keys()), [reprints])
  const catalogById = useMemo(() => new Map(slots.map((card) => [card.id, card])), [slots])
  const filterableCards = useMemo(() => slots.map(toFilterableCard), [slots])
  const visible = useMemo(() => sortCards(filterCards(filterableCards, filters).filter((card) => {
    const source = catalogById.get(card.id)
    return source != null && (availability === 'ALL' || (availability === 'PRICED' && cardPrice(source) != null) ||
      (availability === 'FOIL' && source.foil_price_eur != null) || (availability === 'REPRINT' && reprintIds.has(source.id)))
  }), sort).map((card) => catalogById.get(card.id)).filter((card): card is CatalogSlot => card != null), [availability, catalogById, filterableCards, filters, reprintIds, sort])

  const pending = visible.reduce((n, card) => n + Number(Boolean(card.pending)), 0)
  const total = initialSet ? cards.filter(card => card.set_code === initialSet).length : cards.length
  const page = useCardWindow(visible, key, JSON.stringify([filters, sort, availability]))

  return <section className="catalog-page">
    <header className="catalog-heading">
      <h1>{title}</h1>
      {pending > 0 && <span className="catalog-status" title="El catálogo reserva los números de las cartas que faltan por publicar">{pending} {pending === 1 ? 'carta pendiente' : 'cartas pendientes'}</span>}
    </header>
    <CardFilterBar cards={filterableCards} filters={filters} fixedAlbum={Boolean(initialSet)} onFiltersChange={next => { if (next.query !== filters.query) dropInitialParam('q'); setFilters(next) }} sort={sort} sortOptions={COMMON_SORT_OPTIONS} onSortChange={(value) => setSort(value as CommonSortMode)} resultCount={visible.length - pending} totalCount={total} extraActiveCount={availability === 'ALL' ? 0 : 1} extraActiveLabel={availability === 'PRICED' ? 'Con precio' : availability === 'FOIL' ? 'Con foil' : 'Reimpresas'} onReset={() => setAvailability('ALL')} specificControls={<div className="specific-filter-control"><span>Disponibilidad</span><div>{(['ALL', 'PRICED', 'FOIL', 'REPRINT'] as const).map((value) => <button key={value} className={availability === value ? 'active' : ''} onClick={() => setAvailability(value)}>{value === 'ALL' ? 'Todas' : value === 'PRICED' ? 'Con precio' : value === 'FOIL' ? 'Con foil' : 'Reimpresas'}</button>)}</div></div>} />

    {error && <p className="notice error">{error}</p>}
    {error ? null : cards.length === 0 ? <div className="catalog-loading"><Sparkles className="pulse" /><span>Preparando el catálogo completo…</span></div> : visible.length === 0 ? <section className="empty-state catalog-empty"><Search /><h2>No hay cartas con estos filtros</h2><p>Prueba a combinar menos opciones o limpia los filtros activos.</p><button className="primary-command" onClick={() => { dropInitialParam('q'); setFilters({ ...EMPTY_CARD_FILTERS }); setAvailability('ALL') }}>{initialSet ? 'Mostrar toda la edición' : 'Mostrar todo el catálogo'}</button></section> : <div className="catalog-grid">{page.items.map((card, index) => {
      if (card.pending) return <article key={card.id} className="catalog-pending" aria-label={`${card.set_name}, carta ${card.collector_number}, pendiente en el catálogo`}>
        <div className="catalog-pending-image" aria-hidden="true">?<small>#{card.collector_number}</small></div>
        <div><small>Ed. {card.set_code} · #{card.collector_number}</small><h2>Pendiente en el catálogo</h2><p>{card.set_name}</p></div>
      </article>
      const otherPrintings = reprints.get(card.id) ?? []
      const price = cardPrice(card)
      return <article key={card.id}><button className="catalog-image" onClick={() => setSelectedCard(card)} aria-label={`Ver ${cardTitle(card)}, edición ${card.set_code}, número ${card.collector_number}`}>{card.image_url ? <img src={card.image_url} alt={cardTitle(card)} loading={index < 7 ? 'eager' : 'lazy'} decoding="async" width="252" height="352" /> : <Sparkles />}{otherPrintings.length > 0 && <b className="catalog-reprint" title={`También en ${otherPrintings.map(printing => printing.set_code).join(', ')}`}><RefreshCw aria-hidden="true" /><span>También en {otherPrintings.map((printing) => printing.set_code).join(', ')}</span></b>}</button><div><small>Ed. {card.set_code} · #{card.collector_number}</small><h2>{card.name}</h2><p>{card.version || card.card_type}</p><footer><span>{cardRarity(card.rarity)}</span><span>{price == null ? card.ink || 'Sin tinta' : price.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</span></footer></div></article>
    })}{page.loader}</div>}
    {selectedCard && <CardViewer
      card={toViewerCard(selectedCard)}
      printings={[selectedCard, ...(reprints.get(selectedCard.id) ?? [])].map(toViewerCard)}
      foil={isFoilOnlyRarity(selectedCard.rarity)}
      canToggleFoil={selectedCard.foil_price_eur != null}
      ownershipForCard={ownershipForCard}
      onAddCopy={onAddCopy}
      onRequireSignIn={onRequireSignIn}
      onClose={() => { dropInitialParam('card'); setSelectedCard(null) }}
    />}
  </section>
}
