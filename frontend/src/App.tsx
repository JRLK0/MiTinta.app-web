import { StoryBook, Wordmark } from '../../shared/Identity'
import { BrowseSession, BrowsePosition, useCardWindow } from './BrowseSession'
import { cardRarity } from './cardLookup'
import { AppNavigation } from './AppNavigation'
import { navigate, cancelSignIn, readView, appUrl, useAppLocation, viewLabels, type AppView } from './navigation'
import { PublicAlbums } from './PublicAlbums'
import { checkedQuantity, externalCsvCell as csvCell, storageError } from './importSecurity'
import { collectionCopyTarget } from './collectionCopyTarget'
import { ThemeToggle } from '../../shared/ThemeToggle'
import { AIConnections } from './AIConnections'
import { FanCredit } from '../../shared/FanCredit'
import { GuestDashboard } from './GuestDashboard'
import { CSSProperties, FormEvent, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  CircleUserRound,
  Bot,
  Cloud,
  Layers3,
  Rows3,
  LogOut,
  Minus,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { forgetGoogleAttempt } from './googleAuth'
import googleIcon from './google-signin.png'
import { canUseGoogle, signInWithGoogle, googleMessage, initialAuthCallback, isConfigured, supabase, initializeBackend, subscribeBackend, getBackendState } from './supabase'
import { authCallbackMessage } from './authCallback'
import { CatalogBrowser } from './CatalogBrowser'
import { CardFilterBar, COMMON_SORT_OPTIONS } from './CardFilterBar'
import { CardViewer, type AddCopy, type OwnershipForCard } from './CardDialog'
import { cardPrice, effectiveCardFinish, loadCatalog, type CatalogCard } from './catalog'
import { collectionCardForFilters, EMPTY_CARD_FILTERS, filterCards, sortCards, type CardFilterState, type CommonSortMode } from './cardFilters'
import { DeckStudio, PublicDeck } from './DeckStudio'
import { playValuableCardSound, prepareValuableCardSound, valuableCardSoundFor } from './valuableCardSound'
import { parsePriceHistory, priceTrendFor, updatePriceHistory, type PriceHistory } from './priceHistory'
import { clearPrivateLocalData, setPrivateLocalDataOwner, writePrivateLocalData } from './privateLocalData'
import { loadAllPages } from './pagination'
import { SetCollectionView } from './SetCollectionView'
import { CollectionActions } from './CollectionActions'
import { StarterDeckImporter } from './StarterDeckImporter'
import { starterDeckTotals, type StarterDeck } from './starterDecks'
import { collectionQuantitiesByPrinting, printingKey } from './setCollection'

export type CollectionEntry = {
  user_id: string
  card_id: string
  language: string
  finish: 'NORMAL' | 'FOIL'
  quantity: number
  card_name: string
  card_version: string
  set_code: string
  set_name: string
  collector_number: string
  image_url: string | null
  ink: string | null
  rarity: string
  normal_price_eur: number | null
  foil_price_eur: number | null
  updated_at: string
}

type FinishFilter = 'ALL' | 'NORMAL' | 'FOIL'
type CollectionSortMode = CommonSortMode | 'recent' | 'quantity'
type CollectionMode = 'cards' | 'sets'

const CARD_SIZE_MIN = 135
const CARD_SIZE_MAX = 280
const CARD_SIZE_STEP = 10
const COLLECTION_SORT_OPTIONS = [
  { value: 'recent', label: 'Últimas añadidas' },
  { value: 'quantity', label: 'Cantidad' },
  ...COMMON_SORT_OPTIONS,
]

function collectionEntryKey(entry: Pick<CollectionEntry, 'card_id' | 'language' | 'finish'>) {
  return `${entry.card_id}-${entry.language}-${entry.finish}`
}

export default function App() {
  const backend = useSyncExternalStore(subscribeBackend, getBackendState)
  const [session, setSession] = useState<Session | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [passwordRecovery, setPasswordRecovery] = useState(initialAuthCallback.recovery && !initialAuthCallback.error)
  const [callbackMessage, setCallbackMessage] = useState('')
  const location = useAppLocation()
  const showAuth = location.auth || initialAuthCallback.error && Boolean(callbackMessage)
  const setShowAuth = (open: boolean) => navigate(readView(window.location.search), open, !open)

  useEffect(() => {
    if (backend.status !== 'ready') { setSession(null); setCheckingSession(false); return }
    let active = true
    setCheckingSession(true)
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setPrivateLocalDataOwner(data.session?.user.id ?? null)
      setSession(data.session)
      const message = googleMessage || authCallbackMessage(initialAuthCallback, Boolean(data.session))
      if (message) {
        setCallbackMessage(message)
        setPasswordRecovery(false)
        if (!new URLSearchParams(window.location.search).has('auth')) navigate(readView(window.location.search), true, true)
      }
      setCheckingSession(false)
    }).catch(() => { if (active) { setSession(null); setCheckingSession(false) } })
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setPrivateLocalDataOwner(nextSession?.user.id ?? null)
      if (event === 'PASSWORD_RECOVERY') { setPasswordRecovery(true); setCallbackMessage('') }
      else if (event === 'SIGNED_IN') { setCallbackMessage(''); setShowAuth(false) }
      else if (event === 'SIGNED_OUT') { setPasswordRecovery(false); navigate('catalog', false, true) }
      setSession(nextSession)
      setCheckingSession(false)
    })
    return () => { active = false; data.subscription.unsubscribe() }
  }, [backend])

  useEffect(() => {
    document.title = `MiTinta · ${!session && (showAuth || location.view === 'collection' || location.view === 'decks') ? 'Iniciar sesión' : viewLabels[location.view]}`
  }, [location.view, showAuth, session])

  const requireSignIn = () => setShowAuth(true)
  const goToView = (view: AppView) => navigate(view, !session && (view === 'collection' || view === 'decks'))
  const sharedDeckId = new URLSearchParams(window.location.search).get('deck')
  if (backend.status !== 'ready') return <>
    <div className="backend-notice" role="status">
      <span>{backend.status === 'checking' ? 'Comprobando conexión. Puedes consultar el catálogo.' : backend.message}</span>
      {backend.status !== 'checking' && <button onClick={() => void initializeBackend()}>Volver a intentar</button>}
    </div>
    <GuestDashboard onSignIn={() => { setShowAuth(true); void initializeBackend() }} /><FanCredit />
  </>
  if (checkingSession) return <LoadingScreen />
  if (callbackMessage && showAuth) return <><AuthScreen initialMessage={callbackMessage} onBack={() => { setCallbackMessage(''); if (session) setShowAuth(false); else cancelSignIn() }} /><FanCredit /></>
  if (passwordRecovery && session) return <><PasswordRecoveryScreen onComplete={() => setPasswordRecovery(false)} /><FanCredit /></>
  if (sharedDeckId) return <><PublicDeck deckId={sharedDeckId} /><FanCredit /></>
  if (!session) return <>{showAuth || location.view === 'collection' || location.view === 'decks' ? <AuthScreen onBack={cancelSignIn} /> : <GuestDashboard onSignIn={requireSignIn} />}<FanCredit /></>
  return <><BrowseSession key={session.user.id}><CollectionDashboard session={session} activeView={location.view} setActiveView={goToView} /></BrowseSession><FanCredit /></>
}

function LoadingScreen() {
  return <main className="center-screen" aria-live="polite"><Cloud className="pulse" aria-hidden="true" /><span>Abriendo tu colección</span></main>
}

function AuthScreen({ onBack, initialMessage = '' }: { onBack: () => void; initialMessage?: string }) {
  const [createAccount, setCreateAccount] = useState(false)
  const [email, setEmail] = useState(() => new URLSearchParams(window.location.search).get('email') ?? '')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(initialMessage)
  const [messageIsSuccess, setMessageIsSuccess] = useState(false)

  const [offerGoogle, setOfferGoogle] = useState<boolean | null>(null)
  const [openingGoogle, setOpeningGoogle] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => { controller.abort(); setOfferGoogle(false) }, 8000)
    void canUseGoogle(controller.signal).then(available => {
      window.clearTimeout(timeout)
      if (!controller.signal.aborted) setOfferGoogle(available)
    })
    function restored(event: PageTransitionEvent) {
      if (!event.persisted) return
      forgetGoogleAttempt()
      setOpeningGoogle(false)
    }
    window.addEventListener('pageshow', restored)
    return () => { window.clearTimeout(timeout); controller.abort(); window.removeEventListener('pageshow', restored) }
  }, [])

  async function openGoogle() {
    if (busy || openingGoogle || !offerGoogle) return
    setOpeningGoogle(true)
    setMessage('')
    setMessageIsSuccess(false)
    try {
      await signInWithGoogle()
    } catch {
      setOpeningGoogle(false)
      setMessage('No se pudo abrir Google. Vuelve a intentarlo o entra con tu correo.')
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy || openingGoogle) return
    setBusy(true)
    setMessage('')
    setMessageIsSuccess(false)
    const result = createAccount
      ? await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}${appUrl(readView(window.location.search))}` },
        })
      : await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (result.error) setMessage(result.error.message)
    else if (createAccount && !result.data.session) {
      setMessage('Cuenta creada. Revisa tu correo para confirmar el acceso.')
      setMessageIsSuccess(true)
    }
  }

  async function requestPasswordReset() {
    if (!email.trim()) {
      setMessage('Introduce primero el correo de tu cuenta.')
      setMessageIsSuccess(false)
      return
    }
    setBusy(true)
    setMessage('')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}${appUrl(readView(window.location.search))}`,
    })
    setBusy(false)
    setMessage(error ? error.message : 'Te hemos enviado un enlace para cambiar la contraseña.')
    setMessageIsSuccess(!error)
  }

  return (
    <main className="auth-shell">
      <div className="auth-theme"><ThemeToggle /></div>
      <section className="auth-panel" aria-labelledby="auth-title">
        <h1 id="auth-title"><Wordmark home={import.meta.env.BASE_URL.replace(/collection\/$/, '') || '/'} /></h1>
        <p className="auth-intro">{readView(window.location.search) === 'decks' ? 'Inicia sesión para crear y editar tus mazos.' : readView(window.location.search) === 'collection' ? 'Inicia sesión para ver y gestionar tu colección.' : 'Inicia sesión para añadir cartas y sincronizar tus dispositivos.'}</p>
        {!isConfigured && (
          <p className="notice error">Falta configurar la conexión pública con Supabase.</p>
        )}
        {offerGoogle !== false && isConfigured && <>
          <button type="button" className="google-signin" onClick={() => void openGoogle()}
            aria-busy={openingGoogle || offerGoogle === null} aria-describedby="google-hint" disabled={busy || openingGoogle || !offerGoogle}>
            <img src={googleIcon} alt="" width="20" height="20" />
            {openingGoogle ? 'Abriendo Google…' : 'Continuar con Google'}
          </button>
          <p className="google-hint" id="google-hint">Si ya usas MiTinta, elige el mismo correo.</p>
          <div className="signin-divider">o con tu correo</div>
        </>}
        {message && <p role="status" className={messageIsSuccess ? 'notice success' : 'notice error'}>{message}</p>}
        <div className="segmented" aria-label="Modo de acceso">
          <button type="button" className={!createAccount ? 'active' : ''} aria-pressed={!createAccount} disabled={busy || openingGoogle} onClick={() => setCreateAccount(false)}>Entrar</button>
          <button type="button" className={createAccount ? 'active' : ''} aria-pressed={createAccount} disabled={busy || openingGoogle} onClick={() => setCreateAccount(true)}>Crear cuenta</button>
        </div>
        <form onSubmit={submit}>
          <label>
            Correo electrónico
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
          </label>
          <label>
            Contraseña
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={createAccount ? 'new-password' : 'current-password'} minLength={6} required />
          </label>
          <button className="primary-command" disabled={busy || openingGoogle || !isConfigured}>
            {busy ? 'Conectando…' : createAccount ? 'Crear mi cuenta' : 'Entrar y continuar'}
          </button>
          {!createAccount && <button type="button" className="text-command" onClick={() => void requestPasswordReset()} disabled={busy || openingGoogle || !isConfigured}>He olvidado mi contraseña</button>}
        </form>
        <button type="button" className="text-command signin-back" onClick={onBack} disabled={openingGoogle}>Volver a explorar</button>
      </section>
      <aside className="auth-art" aria-hidden="true">
        <StoryBook />
        <p>MiTinta</p>
        <span>Tu colección de Lorcana en Android y en la web.</span>
      </aside>
    </main>
  )
}

function PasswordRecoveryScreen({ onComplete }: { onComplete: () => void }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function updatePassword(event: FormEvent) {
    event.preventDefault()
    if (password.length < 6) return setMessage('La contraseña debe tener al menos 6 caracteres.')
    if (password !== confirmation) return setMessage('Las contraseñas no coinciden.')
    setBusy(true)
    setMessage('')
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) setMessage(error.message)
    else onComplete()
  }

  return <main className="recovery-shell">
    <div className="auth-theme"><ThemeToggle /></div>
    <section className="recovery-panel" aria-labelledby="recovery-title">
      <div className="brand-lockup"><span className="brand-mark"><img src={`${import.meta.env.BASE_URL}ink-icons/amethyst.png`} alt="" width="30" height="30" /></span><div><h1 id="recovery-title">Nueva contraseña</h1><p className="recovery-brand">MiTinta</p></div></div>
      <form onSubmit={updatePassword}>
        <label>Nueva contraseña<input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required /></label>
        <label>Confirmar contraseña<input type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} minLength={6} required /></label>
        {message && <p className="notice error">{message}</p>}
        <button className="primary-command" disabled={busy}>{busy ? 'Actualizando…' : 'Guardar contraseña'}</button>
        <button type="button" className="text-command" onClick={() => void supabase.auth.signOut()}>Cancelar y cerrar sesión</button>
      </form>
    </section>
  </main>
}

function CollectionDashboard({ session, activeView, setActiveView }: { session: Session; activeView: AppView; setActiveView: (view: AppView) => void }) {
  const [aiConnectionsOpen, setAIConnectionsOpen] = useState(false)
  const [entries, setEntries] = useState<CollectionEntry[]>([])
  const [catalogMetadata, setCatalogMetadata] = useState<CatalogCard[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState<CardFilterState>({ ...EMPTY_CARD_FILTERS })
  const [finish, setFinish] = useState<FinishFilter>('ALL')
  const [sort, setSort] = useState<CollectionSortMode>('recent')
  const [collectionMode, setCollectionMode] = useState<CollectionMode>('cards')
  const [starterImporterOpen, setStarterImporterOpen] = useState(false)
  const [starterImportBusy, setStarterImportBusy] = useState(false)
  const [starterImportMessage, setStarterImportMessage] = useState('')
  const [cardSize, setCardSize] = useState(() => {
    let saved = 170
    try { saved = Number(window.localStorage.getItem('lorcana-card-size')) } catch { /* Optional display preference. */ }
    return Number.isFinite(saved) && saved >= CARD_SIZE_MIN && saved <= CARD_SIZE_MAX ? saved : 170
  })
  const [newEntryKeys, setNewEntryKeys] = useState<Set<string>>(() => new Set())
  const [selectedEntry, setSelectedEntry] = useState<CollectionEntry | null>(null)
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try { return window.localStorage.getItem('lorcana-valuable-sound') !== 'off' } catch { return true }
  })
  const priceHistoryKey = `lorcana-price-history:${session.user.id}`
  const [priceHistory, setPriceHistory] = useState<PriceHistory>(() => parsePriceHistory(window.localStorage.getItem(priceHistoryKey)))
  const [arrivalCelebration, setArrivalCelebration] = useState<{ entry: CollectionEntry; jackpot: boolean; nonce: number } | null>(null)
  const entriesRef = useRef<CollectionEntry[]>([])
  const soundEnabledRef = useRef(soundEnabled)
  const arrivalTimers = useRef<Map<string, number>>(new Map())
  const localQuantityUpdates = useRef<Map<string, number>>(new Map())
  const starterImportInFlight = useRef(false)
  const collectionRequestId = useRef(0)

  useEffect(() => {
    loadCatalog().then(setCatalogMetadata).catch(() => undefined)
  }, [])

  useEffect(() => {
    try { window.localStorage.setItem('lorcana-card-size', String(cardSize)) } catch { /* Optional display preference. */ }
  }, [cardSize])

  useEffect(() => {
    soundEnabledRef.current = soundEnabled
    try { window.localStorage.setItem('lorcana-valuable-sound', soundEnabled ? 'on' : 'off') } catch { /* Session only. */ }
    if (!soundEnabled) return
    const unlockAudio = () => { void prepareValuableCardSound() }
    window.addEventListener('pointerdown', unlockAudio, { once: true })
    window.addEventListener('keydown', unlockAudio, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
    }
  }, [soundEnabled])

  useEffect(() => {
    if (!arrivalCelebration) return
    const timer = window.setTimeout(() => setArrivalCelebration(null), arrivalCelebration.jackpot ? 3200 : 2200)
    return () => window.clearTimeout(timer)
  }, [arrivalCelebration])

  async function loadCollection() {
    const requestId = ++collectionRequestId.current
    const { data, error: requestError } = await loadAllPages<CollectionEntry>(async (from, to) => {
      const { data: page, error } = await supabase
        .from('collection_entries')
        .select('*')
        .eq('user_id', session.user.id)
        .gt('quantity', 0)
        .order('updated_at', { ascending: false })
        .order('card_id', { ascending: true })
        .order('language', { ascending: true })
        .order('finish', { ascending: true })
        .range(from, to)
      return { data: page as CollectionEntry[] | null, error }
    })
    if (requestId !== collectionRequestId.current) return
    if (requestError) setError(requestError.message)
    else {
      const nextEntries = (data ?? []) as CollectionEntry[]
      setPriceHistory((current) => {
        const next = updatePriceHistory(current, nextEntries.map((entry) => ({
          key: collectionEntryKey(entry),
          price: cardPrice(entry, entry.finish),
        })))
        writePrivateLocalData(session.user.id, priceHistoryKey, JSON.stringify(next))
        return next
      })
      entriesRef.current = nextEntries
      setEntries(nextEntries)
      setError('')
    }
    setLoading(false)
  }

  useEffect(() => {
    void loadCollection()
    const channel = supabase
      .channel(`collection:${session.user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'collection_entries', filter: `user_id=eq.${session.user.id}` },
        (payload) => {
          const incoming = payload.new as CollectionEntry
          if (incoming?.card_id && incoming.quantity > 0) {
            const key = collectionEntryKey(incoming)
            const previous = entriesRef.current.find((entry) => collectionEntryKey(entry) === key)
            const isLocalUpdate = localQuantityUpdates.current.get(key) === incoming.quantity
            if (isLocalUpdate) localQuantityUpdates.current.delete(key)
            if (!previous || incoming.quantity > previous.quantity) {
              const price = cardPrice(incoming, incoming.finish)
              const arrivalSound = valuableCardSoundFor(price)
              if (!isLocalUpdate && soundEnabledRef.current && arrivalSound !== 'none') void playValuableCardSound(arrivalSound)
              if (!isLocalUpdate && arrivalSound !== 'none') {
                setArrivalCelebration({ entry: incoming, jackpot: arrivalSound === 'jackpot', nonce: Date.now() })
              }
              const currentTimer = arrivalTimers.current.get(key)
              if (currentTimer) window.clearTimeout(currentTimer)
              setNewEntryKeys((current) => new Set(current).add(key))
              const timer = window.setTimeout(() => {
                setNewEntryKeys((current) => {
                  const next = new Set(current)
                  next.delete(key)
                  return next
                })
                arrivalTimers.current.delete(key)
              }, 2800)
              arrivalTimers.current.set(key, timer)
            }
          }
          void loadCollection()
        },
      )
      .subscribe()
    return () => {
      collectionRequestId.current += 1
      void supabase.removeChannel(channel)
      arrivalTimers.current.forEach((timer) => window.clearTimeout(timer))
      arrivalTimers.current.clear()
    }
  }, [session.user.id])

  const catalogById = useMemo(() => new Map(catalogMetadata.map((card) => [card.id, card])), [catalogMetadata])
  const quantitiesByPrinting = useMemo(() => collectionQuantitiesByPrinting(entries), [entries])
  const ownershipForCard: OwnershipForCard = (card) => {
    const quantity = quantitiesByPrinting.get(printingKey({ set_code: card.setCode ?? '', collector_number: card.collectorNumber ?? '' }))
    return { normal: quantity?.normal ?? 0, foil: quantity?.foil ?? 0 }
  }
  const collectionFilterCards = useMemo(() => entries.map((entry) => collectionCardForFilters(entry, catalogById.get(entry.card_id))), [catalogById, entries])
  const entryByKey = useMemo(() => new Map(entries.map((entry) => [collectionEntryKey(entry), entry])), [entries])
  const visibleEntries = useMemo(() => {
    const filtered = filterCards(collectionFilterCards, filters).filter((card) => {
      const entry = entryByKey.get(card.id)
      return finish === 'ALL' || (entry != null && effectiveCardFinish(entry.rarity, entry.finish) === finish)
    })
    if (sort === 'recent' || sort === 'quantity') return filtered.map((card) => entryByKey.get(card.id)).filter((entry): entry is CollectionEntry => entry != null).sort((a, b) => sort === 'quantity' ? b.quantity - a.quantity : new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    return sortCards(filtered, sort).map((card) => entryByKey.get(card.id)).filter((entry): entry is CollectionEntry => entry != null)
  }, [collectionFilterCards, entryByKey, filters, finish, sort])

  function downloadDreambornCsv() {
    try {
    const rows = entries.map((entry) => [
      entry.set_code,
      entry.collector_number,
      effectiveCardFinish(entry.rarity, entry.finish) === 'FOIL' ? 'foil' : 'normal',
      entry.quantity,
    ])
    const csv = [
      'Set Number,Card Number,Variant,Count',
      ...rows.map((row) => row.map(csvCell).join(',')),
    ].join('\r\n') + '\r\n'
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `lorcana-dreamborn-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    } catch (error) { setError((error as Error).message) }
  }

  const stats = useMemo(() => {
    const copies = entries.reduce((sum, entry) => sum + entry.quantity, 0)
    const unique = new Set(entries.map((entry) => entry.card_id)).size
    const value = entries.reduce((sum, entry) => {
      const price = cardPrice(entry, entry.finish)
      return sum + (price ?? 0) * entry.quantity
    }, 0)
    return { copies, unique, value }
  }, [entries])

  async function changeQuantity(entry: CollectionEntry, delta: number) {
    const next = Math.max(0, entry.quantity + delta)
    try { checkedQuantity(next, entry.quantity) } catch (error) { setError((error as Error).message); return }
    const key = collectionEntryKey(entry)
    if (delta > 0) localQuantityUpdates.current.set(key, next)
    setEntries((current) => current.map((item) => item === entry ? { ...item, quantity: next } : item).filter((item) => item.quantity > 0))
    const { error: updateError } = await supabase
      .from('collection_entries')
      .update({ quantity: next })
      .eq('user_id', entry.user_id)
      .eq('card_id', entry.card_id)
      .eq('language', entry.language)
      .eq('finish', entry.finish)
    if (updateError) {
      localQuantityUpdates.current.delete(key)
      setError(storageError(updateError))
      void loadCollection()
    }
  }

  async function importStarterDeck(deck: StarterDeck, language: string) {
    if (starterImportInFlight.current) return
    if (deck.missing.length || starterDeckTotals(deck).copies !== 60) throw new Error('El mazo no está completo en el catálogo.')
    starterImportInFlight.current = true
    setStarterImportBusy(true)
    try {
      const cardIds = deck.cards.map(({ card }) => card.id)
      const { data: stored, error: readError } = await supabase
        .from('collection_entries')
        .select('card_id,language,finish,quantity')
        .eq('user_id', session.user.id)
        .eq('language', language)
        .in('card_id', cardIds)
      if (readError) throw readError
      const existing = new Map((stored ?? []).map((entry) => [`${entry.card_id}-${entry.language}-${entry.finish}`, entry.quantity as number]))
      const rows = deck.cards.map(({ card, quantity, finish }) => ({
        user_id: session.user.id,
        card_id: card.id,
        language,
        finish,
        quantity: checkedQuantity((existing.get(`${card.id}-${language}-${finish}`) ?? 0) + quantity),
        card_name: card.name,
        card_version: card.version,
        set_code: card.set_code,
        set_name: card.set_name,
        collector_number: card.collector_number,
        image_url: card.image_url,
        ink: card.ink,
        rarity: card.rarity,
        normal_price_eur: card.normal_price_eur,
        foil_price_eur: card.foil_price_eur,
      }))
      const { error: writeError } = await supabase.from('collection_entries').upsert(rows, { onConflict: 'user_id,card_id,language,finish' })
      if (writeError) throw new Error(storageError(writeError))
      setStarterImportMessage(`${deck.name}: ${starterDeckTotals(deck).copies} cartas añadidas, incluidas ${starterDeckTotals(deck).foil} foil.`)
      setStarterImporterOpen(false)
      await loadCollection()
    } finally {
      starterImportInFlight.current = false
      setStarterImportBusy(false)
    }
  }

  const addCopy: AddCopy = async (card, requestedFinish, delta = 1) => {
    if (!card.id || !card.setCode || !card.collectorNumber) throw new Error('Faltan datos para actualizar esta carta.')
    const source = catalogById.get(card.id)
    const finish = effectiveCardFinish(source?.rarity ?? card.rarity, requestedFinish)
    const identity = collectionCopyTarget(entries, card, finish, delta)
    if (!identity) { await loadCollection(); throw new Error('No quedan copias de este acabado para restar.') }
    const { language } = identity
    const { data: existing, error: readError } = await supabase
      .from('collection_entries')
      .select('quantity')
      .eq('user_id', session.user.id)
      .eq('card_id', identity.card_id)
      .eq('language', language)
      .eq('finish', identity.finish)
      .maybeSingle()
    if (readError) throw readError
    if (delta === -1 && (!existing || existing.quantity <= 0)) {
      await loadCollection()
      throw new Error('No quedan copias de este acabado para restar.')
    }
    const quantity = checkedQuantity(Math.max(0, (existing?.quantity ?? 0) + delta), existing?.quantity ?? 0)
    const key = collectionEntryKey(identity)
    localQuantityUpdates.current.set(key, quantity)
    const { error: writeError } = existing
      ? await supabase.from('collection_entries').update({ quantity })
        .eq('user_id', session.user.id)
        .eq('card_id', identity.card_id)
        .eq('language', language)
        .eq('finish', identity.finish)
      : await supabase.from('collection_entries').insert({
        user_id: session.user.id,
        ...identity,
        quantity,
        card_name: source?.name ?? card.name,
        card_version: source?.version ?? card.version,
        set_code: source?.set_code ?? card.setCode,
        set_name: source?.set_name ?? card.setName ?? card.setCode,
        collector_number: source?.collector_number ?? card.collectorNumber,
        image_url: source?.image_url ?? card.imageUrl,
        ink: source?.ink ?? card.ink ?? null,
        rarity: source?.rarity ?? card.rarity ?? '',
        normal_price_eur: source?.normal_price_eur ?? card.normalPriceEur ?? null,
        foil_price_eur: source?.foil_price_eur ?? card.foilPriceEur ?? null,
      })
    if (writeError) {
      localQuantityUpdates.current.delete(key)
      throw new Error(storageError(writeError))
    }
    await loadCollection()
  }

  async function deleteAccount() {
    const confirmed = window.confirm(
      'Se eliminarán permanentemente tu cuenta y toda la colección sincronizada. Esta acción no se puede deshacer.',
    )
    if (!confirmed) return
    const { error: deleteError } = await supabase.rpc('delete_own_account')
    if (deleteError) {
      setError(deleteError.message)
      return
    }
    clearPrivateLocalData()
    await supabase.auth.signOut({ scope: 'local' })
  }

  const page = useCardWindow(activeView === 'collection' && collectionMode === 'cards' ? visibleEntries : [], 'collection', JSON.stringify([filters, sort, finish]))

  return (
    <div className="app-shell">
      <AppNavigation view={activeView} onNavigate={setActiveView} onAddCopy={addCopy}
        ownershipForCard={ownershipForCard}
        account={<AccountMenu
          email={session.user.email ?? ''}
          onAIConnections={() => setAIConnectionsOpen(true)}
          soundEnabled={soundEnabled}
          onToggleSound={() => {
            const next = !soundEnabled
            setSoundEnabled(next)
            if (next) void playValuableCardSound()
          }}
          onDeleteAccount={() => void deleteAccount()}
          onSignOut={() => void supabase.auth.signOut()}
        />} />
      <BrowsePosition mode={collectionMode} />
      <main className={`collection-main view-${activeView}`} tabIndex={-1}>
        {error && <p className="notice error">No se pudo actualizar la colección: {error}</p>}
        {activeView === 'collection' && starterImportMessage && <p className="notice success" role="status">{starterImportMessage}</p>}
        {loading && activeView === 'collection' ? <LoadingScreen /> : activeView === 'collection' ? <>
          <header className="shelf-summary">
            <div className="shelf-heading"><h1>Mi colección</h1><StoryBook /></div>
          <section className="collection-overview" aria-label="Resumen de la colección">
            <Stat label="Cartas distintas" value={stats.unique.toLocaleString('es-ES', { useGrouping: true })} />
            <Stat label="Copias totales" value={stats.copies.toLocaleString('es-ES', { useGrouping: true })} />
            <Stat label="Valor estimado" value={stats.value.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })} />
          </section>

          </header>
          <div className="collection-modebar">
            <div className="collection-mode-switch" role="group" aria-label="Organizar colección">
              <button className={collectionMode === 'cards' ? 'active' : ''} aria-pressed={collectionMode === 'cards'} onClick={() => setCollectionMode('cards')}><Layers3 aria-hidden="true" />Cartas</button>
              <button className={collectionMode === 'sets' ? 'active' : ''} aria-pressed={collectionMode === 'sets'} onClick={() => setCollectionMode('sets')}><Rows3 aria-hidden="true" />Por edición</button>
            </div>
            <CollectionActions canImport={catalogMetadata.length > 0} canExport={entries.length > 0}
            onImport={() => { setStarterImportMessage(''); setStarterImporterOpen(true) }} onExport={downloadDreambornCsv} />
          </div>

          {collectionMode === 'cards' ? <>
          <section className="collection-tools" aria-label="Filtros de colección">
          <CardFilterBar tools={<div className="display-strip">
            <span><SlidersHorizontal aria-hidden="true" />Tamaño</span>
            <div className="zoom-control" aria-label="Tamaño de las cartas">
              <button type="button" onClick={() => setCardSize((current) => Math.max(CARD_SIZE_MIN, current - CARD_SIZE_STEP))} disabled={cardSize === CARD_SIZE_MIN} title="Reducir cartas" aria-label="Reducir cartas"><ZoomOut /></button>
              <input type="range" min={CARD_SIZE_MIN} max={CARD_SIZE_MAX} step={5} value={cardSize} onChange={(event) => setCardSize(Number(event.target.value))} aria-label="Tamaño de las cartas" aria-valuetext={`${cardSize} píxeles de referencia`} />
              <button type="button" onClick={() => setCardSize((current) => Math.min(CARD_SIZE_MAX, current + CARD_SIZE_STEP))} disabled={cardSize === CARD_SIZE_MAX} title="Aumentar cartas" aria-label="Aumentar cartas"><ZoomIn /></button>
            </div>
          </div>}
            cards={collectionFilterCards} filters={filters} onFiltersChange={setFilters} sort={sort} sortOptions={COLLECTION_SORT_OPTIONS} onSortChange={(value) => setSort(value as CollectionSortMode)} resultCount={visibleEntries.length} totalCount={entries.length} extraActiveCount={finish === 'ALL' ? 0 : 1} extraActiveLabel={finish === 'FOIL' ? 'Acabado: Foil' : 'Acabado: Normal'} onReset={() => setFinish('ALL')} specificControls={<div className="specific-filter-control"><span>Acabado</span><div>{(['ALL', 'NORMAL', 'FOIL'] as FinishFilter[]).map((value) => <button key={value} className={finish === value ? 'active' : ''} onClick={() => setFinish(value)}>{value === 'ALL' ? 'Todos' : value === 'NORMAL' ? 'Normal' : 'Foil'}</button>)}</div></div>} />

          </section>

          {visibleEntries.length === 0 ? (
            <section className="empty-state"><Sparkles aria-hidden="true" /><h2>{entries.length ? 'No hay cartas con estos filtros' : 'Tu colección está esperando'}</h2><p>{entries.length ? 'Prueba otras opciones o limpia los filtros activos.' : 'Escanea una carta desde la aplicación Android para verla aquí.'}</p></section>
          ) : (
            <section className="card-grid" aria-label="Cartas de la colección" style={{ '--card-size': `${cardSize}px` } as CSSProperties}>
              {page.items.map((entry) => {
                const key = collectionEntryKey(entry)
                return <CollectionCard key={key} entry={entry} onChange={changeQuantity} onOpen={setSelectedEntry} isNew={newEntryKeys.has(key)} trend={priceTrendFor(priceHistory[key])} />
              })}
              {page.loader}
            </section>
          )}
          </> : <SetCollectionView entries={entries} ownershipForCard={ownershipForCard} onAddCopy={addCopy} />}
        </> : activeView === 'catalog' ? <CatalogBrowser ownershipForCard={ownershipForCard} onAddCopy={addCopy} /> : activeView === 'albums' ? <PublicAlbums ownershipForCard={ownershipForCard} onAddCopy={addCopy} /> : null}
        <div hidden={activeView !== 'decks'}><DeckStudio session={session} collection={entries} ownershipForCard={ownershipForCard} onAddCopy={addCopy} /></div>
      </main>
      {selectedEntry && <CardViewer card={{ id: selectedEntry.card_id, name: selectedEntry.card_name, version: selectedEntry.card_version, imageUrl: selectedEntry.image_url, setCode: selectedEntry.set_code, setName: selectedEntry.set_name, collectorNumber: selectedEntry.collector_number, rarity: selectedEntry.rarity, ink: selectedEntry.ink, normalPriceEur: selectedEntry.normal_price_eur, foilPriceEur: selectedEntry.foil_price_eur, language: selectedEntry.language }} foil={effectiveCardFinish(selectedEntry.rarity, selectedEntry.finish) === 'FOIL'} canToggleFoil ownershipForCard={ownershipForCard} onAddCopy={addCopy} onClose={() => setSelectedEntry(null)} />}
      {arrivalCelebration && <ScanArrivalCelebration key={arrivalCelebration.nonce} entry={arrivalCelebration.entry} jackpot={arrivalCelebration.jackpot} />}
      {starterImporterOpen && <StarterDeckImporter catalog={catalogMetadata} busy={starterImportBusy} onClose={() => setStarterImporterOpen(false)} onImport={importStarterDeck} />}
      {aiConnectionsOpen && <AIConnections onClose={() => setAIConnectionsOpen(false)} />}
    </div>
  )
}

function AccountMenu({
  email,
  onAIConnections,
  soundEnabled,
  onToggleSound,
  onDeleteAccount,
  onSignOut,
}: {
  email: string
  onAIConnections: () => void
  soundEnabled: boolean
  onToggleSound: () => void
  onDeleteAccount: () => void
  onSignOut: () => void
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false) }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <div className={`account-menu${open ? ' open' : ''}`} ref={root}>
      <button className="account-menu-trigger" aria-label={`Menú de cuenta: ${email}`} onClick={() => setOpen((current) => !current)} aria-expanded={open} aria-haspopup="menu">
        <CircleUserRound aria-hidden="true" />
        <span>Cuenta</span>
      </button>
      {open && (
        <div className="account-menu-panel" role="menu">
          <div className="account-identity">{email}</div>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onAIConnections() }}><Bot aria-hidden="true" />Conexiones de IA</button>
          <button type="button" role="menuitem" onClick={() => { onToggleSound(); }}>
            {soundEnabled ? <Volume2 /> : <VolumeX />}
            {soundEnabled ? 'Silenciar cartas valiosas' : 'Sonido de cartas valiosas'}
          </button>
          <button type="button" role="menuitem" className="danger" onClick={onDeleteAccount}><Trash2 />Eliminar cuenta</button>
          <button type="button" role="menuitem" onClick={onSignOut}><LogOut />Cerrar sesión</button>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="stat"><span>{label}</span><strong>{value}</strong></div>
}

function CollectionCard({ entry, onChange, onOpen, isNew, trend }: { entry: CollectionEntry; onChange: (entry: CollectionEntry, delta: number) => void; onOpen: (entry: CollectionEntry) => void; isNew: boolean; trend: { amount: number; percent: number } | null }) {
  const effectiveFinish = effectiveCardFinish(entry.rarity, entry.finish)
  const price = cardPrice(entry, entry.finish)
  return (
    <article className={`collection-card${isNew ? ' is-new' : ''}`}>
      {isNew && <span className="arrival-badge"><Sparkles aria-hidden="true" />Nueva</span>}
      <button className="card-image-wrap" onClick={() => onOpen(entry)} aria-label={`Ver ${entry.card_name}, ${entry.card_version}`}>
        {entry.image_url ? <img src={entry.image_url} alt={`${entry.card_name}, ${entry.card_version}`} loading="lazy" /> : <div className="image-placeholder"><Sparkles aria-hidden="true" /></div>}
        <span className={`finish-badge ${effectiveFinish.toLowerCase()}`}>{effectiveFinish === 'FOIL' ? 'Foil' : 'Normal'}</span>
      </button>
      <div className="card-copy">
        <p className="card-set">Ed. {entry.set_code} · #{entry.collector_number}</p>
        <h2>{entry.card_name}</h2>
        <p className="card-version">{entry.card_version || entry.set_name}</p>
        <div className="card-meta"><span>{cardRarity(entry.rarity)}</span><span>{entry.ink || 'Sin tinta'}</span></div>
        <div className="card-footer">
          <span className="price-stack"><span className="price">{price == null ? 'Sin precio' : price.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</span>{trend && <small className={trend.amount > 0 ? 'price-up' : 'price-down'}>{trend.amount > 0 ? '▲' : '▼'} {Math.abs(trend.percent).toLocaleString('es-ES', { maximumFractionDigits: 1 })}%</small>}</span>
          <div className="stepper" aria-label={`Cantidad de ${entry.card_name}`}>
            <button onClick={() => void onChange(entry, -1)} aria-label={`Quitar una copia de ${entry.card_name}`}><Minus /></button>
            <output>{entry.quantity}</output>
            <button onClick={() => void onChange(entry, 1)} aria-label={`Añadir una copia de ${entry.card_name}`}><Plus /></button>
          </div>
        </div>
      </div>
    </article>
  )
}

function ScanArrivalCelebration({ entry, jackpot }: { entry: CollectionEntry; jackpot: boolean }) {
  const price = cardPrice(entry, entry.finish)
  return <div className={`scan-celebration${jackpot ? ' jackpot' : ''}`} role="status" aria-live="polite">
    <div className="celebration-burst" aria-hidden="true">{Array.from({ length: jackpot ? 18 : 8 }, (_, index) => <i key={index} />)}</div>
    {entry.image_url && <img src={entry.image_url} alt="" />}
    <div><span>{jackpot ? '¡Premio grande!' : 'Carta valiosa añadida'}</span><strong>{entry.card_name}</strong><b>{price?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</b></div>
  </div>
}
