import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Search, X } from 'lucide-react'
import { AlbumCover } from '../../shared/AlbumCover'
import { albumsFor } from '../../shared/albums'
import { setRouteParameter, useAppLocation } from './navigation'
import type { AddCopy, OwnershipForCard } from './CardViewer'
import { useBrowseValue } from './BrowseSession'
import { normalizeFilterText } from './cardFilters'
import { loadCatalog, type CatalogCard } from './catalog'
import { CatalogBrowser } from './CatalogBrowser'

export function PublicAlbums({ onRequireSignIn, ownershipForCard, onAddCopy }: { onRequireSignIn?: () => void; ownershipForCard?: OwnershipForCard; onAddCopy?: AddCopy }) {
  const [cards, setCards] = useState<CatalogCard[]>([])
  const [query, setQuery] = useBrowseValue('album-query', '')
  const { album: selected } = useAppLocation()
  const setSelected = (value: string | null) => setRouteParameter('album', value)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    loadCatalog().then(data => { if (active) setCards(data) })
      .catch(() => { if (active) setError('No se pudieron cargar los álbumes. Recarga la página para volver a intentarlo.') })
    return () => { active = false }
  }, [])
  const albums = useMemo(() => albumsFor(cards), [cards])
  const sets = albums.filter(set => normalizeFilterText(set.code + ' ' + set.name).includes(normalizeFilterText(query)))
  const album = albums.find(set => set.code === selected)
  if (selected) return <section className="album-page">
    <button className="text-command album-back" onClick={() => setSelected(null)}><ArrowLeft aria-hidden="true" />Todos los álbumes</button>
    {error ? <p className="notice error" role="alert">{error}</p> : cards.length && !album
      ? <p role="status">No se encontró esa edición.</p>
      : <CatalogBrowser key={selected} initialSet={selected} title={album?.name ?? 'Edición ' + selected}
          ownershipForCard={ownershipForCard} onAddCopy={onAddCopy} onRequireSignIn={onRequireSignIn} />}
  </section>
  return <section className="edition-index">
    <header>
      <h1>Álbumes por edición</h1>
      <div className="filter-search">
        <Search aria-hidden="true" />
        <input placeholder="Buscar edición" aria-label="Buscar edición" value={query} onChange={e => setQuery(e.target.value)}
          onKeyDown={e => { if (e.key === 'Escape') setQuery('') }} />
        {query && <button type="button" className="clear-search" onClick={() => setQuery('')} aria-label="Borrar búsqueda"><X /></button>}
      </div>
    </header>
    {error ? <p className="notice error" role="alert">{error}</p>
      : !cards.length ? <p role="status">Preparando los álbumes…</p>
      : sets.length ? <div className="edition-grid">{sets.map(set => <button type="button" className="edition-link" key={set.code} onClick={() => setSelected(set.code)}>
        <AlbumCover album={set} />
      </button>)}</div> : <p role="status">No hay ediciones con esa búsqueda.</p>}
  </section>
}
