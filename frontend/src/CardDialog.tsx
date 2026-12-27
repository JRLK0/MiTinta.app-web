import { useModal } from './useModal'
import { Component, lazy, Suspense, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import type { CardViewerProps } from './CardViewer'

export type { AddCopy, OwnershipForCard, ViewerCard } from './CardViewer'

// Defer the full foil profiles and the per-printing Cardmarket index until a card is opened.
const Details = lazy(() => import('./CardViewer').then(module => ({ default: module.CardViewer })))

class ViewerBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed
      ? <div className="viewer-pending" role="alert">No se pudo abrir la ficha. Comprueba la conexión y vuelve a cargar la página.</div>
      : this.props.children
  }
}

export function CardViewer(props: CardViewerProps) {
  const box = useModal()

  return createPortal(<dialog className="card-viewer-backdrop" ref={box} aria-label={[props.card.name, props.card.version].filter(Boolean).join(', ')}
    onCancel={event => { event.preventDefault(); props.onClose() }}
    onPointerDown={event => { if (event.target === event.currentTarget) props.onClose() }}>
    <section className="card-viewer">
      <button className="viewer-close" type="button" onClick={props.onClose} title="Cerrar" aria-label="Cerrar"><X /></button>
      <ViewerBoundary>
        <Suspense fallback={<div className="viewer-pending" role="status">Abriendo la ficha…</div>}>
          <Details {...props} />
        </Suspense>
      </ViewerBoundary>
    </section>
  </dialog>, document.body)
}
