import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Menu, Play, Search, X } from 'lucide-react'
import { ThemeToggle } from '../shared/ThemeToggle'
import { FanCredit } from '../shared/FanCredit'
import { Glint, InkSky, StoryBook, Wordmark } from '../shared/Identity'
import type { Album } from '../shared/albums'
import { AlbumCover } from '../shared/AlbumCover'
import preview from './escaner.webp'
import film from './escaner.mp4'

declare const __MI_ALBUMS__: Album[]
const CARDS = [
  { name: 'Stitch', version: 'Rock Star', ink: 'amber', image: 'crd_1135ff76d7504441942b3f9e9edae58d' },
  { name: 'Elsa', version: 'Spirit of Winter', ink: 'amethyst', image: 'crd_cbc18e77d7ec4d50bf19650a9a559686' },
  { name: 'Genie', version: 'On the Job', ink: 'emerald', image: 'crd_e910a64a2c12444e9eb34bab151b0428' },
  { name: 'Mickey Mouse', version: 'Brave Little Tailor', ink: 'ruby', image: 'crd_e74ef94562b9440e8dd95ada098728d6' },
  { name: 'Belle', version: 'Strange but Special', ink: 'sapphire', image: 'crd_63c2ca66eeea417b9079d833e0fd88d4' },
  { name: 'Tinker Bell', version: 'Giant Fairy', ink: 'steel', image: 'crd_a77ba07844374c399becfa3d49262642' },
]
const base = import.meta.env.BASE_URL
const collection = base + 'collection/'
const inks = ['Ámbar', 'Amatista', 'Esmeralda', 'Rubí', 'Zafiro', 'Acero']
const navigation = [
  ['Catálogo', collection + '?view=catalog'], ['Álbumes', collection + '?view=albums'],
  ['Mis mazos', collection + '?view=decks'], ['Android', '#android'],
]

function SiteHeader() {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const header = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!open) return
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() }
    }
    const outside = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', escape)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('keydown', escape)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])
  return <header ref={header} className="site-header frame">
    <Wordmark home={base || './'} />
    <div className="header-actions">
      <ThemeToggle />
      <a className="entry" href={collection + '?view=collection'}>Mi colección <ArrowRight aria-hidden="true" /></a>
      <button ref={trigger} className="menu-toggle" aria-label={open ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={open} aria-controls="sections" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
    </div>
    <nav id="sections" className={open ? 'open' : ''} aria-label="Navegación principal">
      {navigation.map(([label, href]) => <a href={href} key={label} onClick={() => setOpen(false)}>{label}</a>)}
    </nav>
  </header>
}

function Showcase() {
  const [selected, setSelected] = useState(1)
  const current = CARDS[selected]
  const href = collection + '?view=catalog&q=' + encodeURIComponent(current.name) + '&card=' + current.image
  return <section className="showcase" aria-label="Cartas destacadas por tinta">
    <div className="stage">
      <div className="fan">
        {CARDS.map((card, i) => {
          const position = (i - selected + CARDS.length) % CARDS.length
          const side = position === 0 ? 'face' : position === 1 ? 'right' : position === CARDS.length - 1 ? 'left' : 'away'
          const title = card.name + ' · ' + card.version
          const art = <img width="252" height="352" alt={title} src={'https://cards.lorcast.io/card/digital/full/' + card.image + '.jpg'} fetchPriority={side === 'away' ? 'low' : 'high'} />
          return <div key={card.image} className={'featured ' + side} aria-hidden={side === 'away'}>
            {side === 'face' ? <a href={href} aria-label={'Ver ' + title}>{art}</a>
              : <button tabIndex={-1} aria-label={'Destacar ' + title} disabled={side === 'away'} onClick={() => setSelected(i)}>{art}</button>}
          </div>
        })}
      </div>
      <StoryBook />
      <Glint /><Glint /><Glint />
    </div>
    <div className="ink-picker" role="group" aria-label="Elegir tinta">
      {CARDS.map((card, i) => <button key={card.ink} type="button" aria-pressed={i === selected} aria-label={inks[i]} title={inks[i]} onClick={() => setSelected(i)}>
        <img src={base + 'ink-icons/' + card.ink + '.png'} alt="" width="31" height="31" />
      </button>)}
    </div>
    <div className="featured-name" aria-live="polite">
      <a href={href}>{current.name} · {current.version}<ArrowUpRight aria-hidden="true" /></a>
    </div>
  </section>
}

function Editions() {
  const rail = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ first: true, last: false })
  useEffect(() => {
    const row = rail.current!
    const update = () => {
      const first = row.scrollLeft <= 2
      const last = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2
      setEdges(prev => prev.first === first && prev.last === last ? prev : { first, last })
    }
    const resize = new ResizeObserver(update)
    resize.observe(row)
    row.addEventListener('scroll', update)
    return () => { resize.disconnect(); row.removeEventListener('scroll', update) }
  }, [])
  const move = (sign: number) => {
    const row = rail.current!
    const width = row.children[1]?.getBoundingClientRect().left - row.children[0]?.getBoundingClientRect().left
    if (width > 0) row.scrollBy({ left: sign * width * Math.max(1, Math.floor(row.clientWidth / width)), behavior: 'auto' })
  }
  return <section className="editions" id="funciones" aria-labelledby="edition-title">
    <header>
      <h2 id="edition-title">Álbumes por edición</h2>
      <a className="more-link" href={collection + '?view=albums'}>Ver todos <ArrowRight aria-hidden="true" /></a>
      <button aria-label="Ediciones anteriores" disabled={edges.first} onClick={() => move(-1)}><ChevronLeft /></button>
      <button aria-label="Más ediciones" disabled={edges.last} onClick={() => move(1)}><ChevronRight /></button>
    </header>
    <div className="album-rail" ref={rail}>
      {__MI_ALBUMS__.map(album => <a className="edition-link" key={album.code} href={collection + '?view=albums&album=' + encodeURIComponent(album.code)}>
        <AlbumCover album={album} />
      </a>)}
    </div>
  </section>
}

function AndroidPreview() {
  const video = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)
  const [error, setError] = useState(false)
  function play() {
    setStarted(true)
    video.current?.play().catch(() => setError(true))
  }
  return <section className="android" id="android" aria-labelledby="scanner-title">
    <div className="phone">
      <video ref={video} controls={started} playsInline muted preload="none" poster={preview} src={film}
        aria-label="Demostración del escáner con tres lecturas" onEnded={() => setStarted(false)} />
      {!started && <button className="play-demo" onClick={play} aria-label="Ver tres lecturas del escáner"><Play fill="currentColor" /> Ver escáner</button>}
    </div>
    <div className="android-copy">
      <h2 id="scanner-title">Escanea en Android.<br/><em>Continúa en la web.</em></h2>
      <p>Enfoca una carta para ver su precio y el total de la sesión. Entra con la misma cuenta en la web para consultar tus copias normales y foil, preparar listas de faltantes y crear mazos.</p>
      <p>El reconocimiento se hace en tu móvil. MiTinta no guarda ni envía la imagen de la cámara.</p>
      <a className="entry" href="https://play.google.com/store/apps/details?id=com.jorge.lorcanalector" target="_blank" rel="noreferrer">Descargar en Google Play <ArrowUpRight aria-hidden="true" /></a>
      <small>Vídeo grabado en un emulador con cartas y precios de prueba.</small>
      {error && <a className="more-link" href={film}>Abrir vídeo</a>}
    </div>
  </section>
}

export function Landing() {
  return <div className="site">
    <InkSky /><SiteHeader />
    <main className="frame">
      <section className="hero" aria-labelledby="hero-title">
        <div className="intro">
          <h1 id="hero-title">Tu colección<br/><em>de Lorcana</em></h1>
          <p>Encuentra cartas, completa tus álbumes y crea mazos con las cartas que ya tienes.</p>
          <form className="portal-search" action={collection} role="search">
            <Search aria-hidden="true" />
            <input type="hidden" name="view" value="catalog"/>
            <input name="q" type="search" maxLength={100} placeholder="Nombre, texto o #número" aria-label="Buscar en el catálogo" />
            <button type="submit" aria-label="Buscar cartas"><ArrowRight aria-hidden="true" /></button>
          </form>
          <div className="shortcuts">
            <a className="more-link" href={collection + '?view=catalog'}>Explorar catálogo <ArrowRight aria-hidden="true" /></a>
            <a href="#android">Ver el escáner</a>
          </div>
        </div>
        <Showcase />
      </section>
      <Editions />
      <AndroidPreview />
    </main>
    <footer className="site-footer frame">
      <div><Wordmark home={base || './'} /><a href={collection + '?view=decks'}>Mis mazos</a><a href={base + 'privacy/'}>Privacidad</a></div>
      <p>MiTinta es una herramienta gratuita de fans, sin publicidad ni suscripciones. No está afiliada a Disney ni a Ravensburger. Las imágenes de las cartas proceden de Lorcast. Los precios de Cardmarket son orientativos.</p>
      <FanCredit />
    </footer>
  </div>
}
