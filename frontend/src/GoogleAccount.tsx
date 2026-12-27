import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { CheckCircle2, X } from 'lucide-react'
import { canUseGoogle, isConfigured, signInWithGoogle } from './supabase'
import { forgetGoogleAttempt } from './googleAuth'
import googleIcon from './google-signin.png'
import { useModal } from './useModal'

export function useGoogleSignIn(busy: boolean, notify: (message: string) => void, accountId?: string) {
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
    notify('')
    try {
      await signInWithGoogle(accountId)
    } catch {
      setOpeningGoogle(false)
      notify('No se pudo abrir Google. Comprueba tu conexión e inténtalo de nuevo.')
    }
  }

  const button = offerGoogle !== false && isConfigured ? (
    <button type="button" className="google-signin" onClick={() => void openGoogle()}
      aria-busy={openingGoogle || offerGoogle === null} aria-describedby="google-hint" disabled={busy || openingGoogle || !offerGoogle}>
      <img src={googleIcon} alt="" width="20" height="20" />
      {openingGoogle ? 'Abriendo Google…' : 'Continuar con Google'}
    </button>
  ) : null
  return { button, openingGoogle }
}

export function GoogleAccount({ user, initialMessage, onClose }: {
  user: User
  initialMessage: string
  onClose: () => void
}) {
  const box = useModal()
  const [message, setMessage] = useState(initialMessage)
  const linked = user.identities?.some(identity => identity.provider === 'google') ||
    user.app_metadata.provider === 'google' || user.app_metadata.providers?.includes('google')
  const { button, openingGoogle } = useGoogleSignIn(false, setMessage, user.id)
  return <dialog className="google-account" ref={box} aria-labelledby="google-title"
    onCancel={event => { event.preventDefault(); if (!openingGoogle) onClose() }}>
    <header>
      <h2 id="google-title">Acceso con Google</h2>
      <button type="button" aria-label="Cerrar" className="close-google" disabled={openingGoogle} onClick={onClose}><X aria-hidden="true" /></button>
    </header>
    <p className="account-address">{user.email}</p>
    {message && <p className="notice error" role="alert">{message}</p>}
    {linked ? <>
      <p className="google-active" role="status"><CheckCircle2 aria-hidden="true" />Google conectado</p>
      <p>Ya puedes usar este correo para entrar con Google en MiTinta y acceder a las mismas cartas y mazos.</p>
    </> : <>
      <p id="google-hint">Elige la cuenta de Google con el correo que aparece arriba. Si eliges otro correo, podrías crear una cuenta distinta.</p>
      <p>Podrás seguir entrando con tu contraseña.</p>
      {button ?? <p role="status">El acceso con Google no está disponible en este momento.</p>}
    </>}
    <a className="google-privacy" href="/privacy/#google" target="_blank" rel="noopener noreferrer">Qué datos usa MiTinta</a>
  </dialog>
}
