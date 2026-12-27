import type { CSSProperties } from 'react'
import type { Album } from './albums'
import { ChevronRight } from 'lucide-react'
import './albumCover.css'

// Vertical focal points keep faces in the shallow crop of each album.
const focus: Record<string, number> = {
  '1': 13, '2': 9, '3': 12, '4': 18, '5': 14, '6': 17, '7': 11,
  '8': 19, '9': 15, '10': 10, '11': 20, '12': 12, '13': 16, '14': 18,
}

export function AlbumCover({ album }: { album: Album }) {
  return <span className="edition-cover" style={{ '--cover-y': (focus[album.code] ?? 14) + '%' } as CSSProperties}>
    {album.image && <img src={album.image} alt="" loading="lazy" decoding="async" />}
    <span className="edition-copy">
      <small>Edición {album.code}</small>
      <strong>{album.name}</strong>
      <span>{album.count.toLocaleString('es-ES')} cartas</span>
    </span>
    <ChevronRight className="edition-arrow" aria-hidden="true" />
  </span>
}
