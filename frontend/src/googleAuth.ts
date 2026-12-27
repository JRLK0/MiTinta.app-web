import { AuthClient, type SupabaseClient } from '@supabase/supabase-js'
import type { BackendConfig } from './backendConfig'
import { appUrl, readView } from './navigation'

const attemptKey = 'mitinta-google-attempt'
const maxAge = 15 * 60 * 1000
const retry = 'No se pudo completar el acceso con Google. Vuelve a intentarlo o entra con tu correo.'
const expired = 'Este acceso con Google ha caducado. Vuelve a iniciarlo desde esta pestaña.'
type Attempt = {
  server: string
  version: string
  created: number
  accountId?: string
  route: string
  verifier: Record<string, string>
}
type GoogleReturn = { code: string; error: string; attempt: Attempt | null }

function returnRoute(search: string, auth: boolean) {
  const view = readView(search)
  const previous = new URLSearchParams(search)
  const next = new URLSearchParams()
  for (const key of ['album', 'editor', 'from']) {
    const value = previous.get(key)
    if (value && /^[a-zA-Z0-9_-]{1,80}$/.test(value) && (key !== 'from' || auth)) next.set(key, value)
  }
  return appUrl(view, auth) + (next.size ? '&' + next : '')
}

// Separate the single-tab Google exchange from existing email and recovery links.
// The SDK writes PKCE state to this in-memory adapter. Only its verifier entries
// cross the redirect. Neither Google tokens nor a second session go to storage.
function pkce(config: BackendConfig, memory: Record<string, string>) {
  return new AuthClient({
    url: config.url + '/auth/v1',
    headers: { apikey: config.publishableKey },
    flowType: 'pkce',
    storageKey: 'mitinta-google-pkce',
    storage: {
      getItem: key => memory[key] ?? null,
      setItem: (key, value) => { if (key.endsWith('-code-verifier')) memory[key] = value },
      removeItem: key => { delete memory[key] },
    },
    autoRefreshToken: false,
    detectSessionInUrl: false,
    skipAutoInitialize: true,
  })
}

export async function googleAvailable(config: BackendConfig, signal: AbortSignal) {
  if (config.maintenance || !globalThis.crypto?.subtle) return false
  try {
    const response = await fetch(config.url + '/auth/v1/settings', {
      headers: { apikey: config.publishableKey }, signal, cache: 'no-store', credentials: 'omit',
    })
    if (!response.ok) return false
    const settings = await response.json() as { external?: { google?: unknown } }
    return settings?.external?.google === true
  } catch {
    return false
  }
}

export function forgetGoogleAttempt() {
  try { window.sessionStorage.removeItem(attemptKey) } catch { /* Storage can be disabled. */ }
}

export async function startGoogle(config: BackendConfig, accountId?: string) {
  if (config.maintenance || !globalThis.crypto?.subtle) throw new Error(retry)
  const target = new URL(import.meta.env.BASE_URL, window.location.origin)
  const verifier: Record<string, string> = {}
  const auth = pkce(config, verifier)
  try {
    forgetGoogleAttempt()
    const { data, error } = await auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: target.href, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
    })
    if (error || !data.url) throw new Error(retry)
    const url = new URL(data.url)
    if (url.origin !== config.url || url.pathname !== '/auth/v1/authorize' ||
        url.searchParams.get('code_challenge_method') !== 's256' || !url.searchParams.get('code_challenge') ||
        !Object.keys(verifier).length) throw new Error(retry)
    const attempt: Attempt = {
      server: config.url, version: config.version, created: Date.now(), accountId,
      route: returnRoute(window.location.search, true).split('?')[1], verifier,
    }
    window.sessionStorage.setItem(attemptKey, JSON.stringify(attempt))
    window.location.assign(url.href)
  } catch {
    forgetGoogleAttempt()
    throw new Error(retry)
  } finally {
    await auth.dispose()
  }
}

// Run before the primary client examines the URL and before React StrictMode mounts.
export function takeGoogleReturn(): GoogleReturn | null {
  if (typeof window === 'undefined') return null
  const query = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.slice(1))
  const error = query.get('error') || hash.get('error') || query.get('error_code') || hash.get('error_code')
  let pending: Attempt | null = null
  try { pending = JSON.parse(window.sessionStorage.getItem(attemptKey) || 'null') } catch { /* Expired. */ }
  forgetGoogleAttempt()
  if (hash.get('error_code') === 'otp_expired' || hash.has('access_token') || hash.has('type') || query.has('type') ||
      (!query.has('code') && !(pending && error))) return null
  const code = query.get('code') ?? ''
  const age = Date.now() - (pending?.created ?? NaN)
  const attempt = pending && age >= 0 && age < maxAge && typeof pending.route === 'string' &&
    pending.verifier && typeof pending.verifier === 'object' ? pending : null
  const message = error === 'access_denied' ? 'Has cancelado el acceso con Google. Puedes volver a intentarlo.'
    : error ? retry : !attempt || !/^[\w.-]{1,512}$/.test(code) ? expired : ''
  window.history.replaceState(null, '', returnRoute(attempt?.route ?? '', Boolean(message && !attempt?.accountId)))
  return { code, error: message, attempt }
}

export async function completeGoogle(result: GoogleReturn, config: BackendConfig, client: SupabaseClient) {
  const { attempt, code, error } = result
  if (error) return error
  if (!attempt || config.maintenance || config.url !== attempt.server || config.version !== attempt.version ||
      Date.now() - attempt.created >= maxAge) return expired
  const auth = pkce(config, attempt.verifier)
  try {
    const exchange = await auth.exchangeCodeForSession(code)
    const session = exchange.data.session
    if (exchange.error || !session || !session.user.email) return retry
    const googleIdentity = session.user.identities?.some(identity => identity.provider === 'google') ||
      session.user.app_metadata.provider === 'google' || session.user.app_metadata.providers?.includes('google')
    if (!googleIdentity) return retry
    // A user could have signed in from another tab while the chooser was open.
    const current = await client.auth.getSession()
    if (current.error) return retry
    const activeId = current.data.session?.user.id
    if (attempt.accountId && (activeId !== attempt.accountId || session.user.id !== attempt.accountId)) {
      return 'El correo de Google debe coincidir con el de la cuenta que tenías abierta. Se ha conservado tu sesión.'
    }
    if (activeId && activeId !== session.user.id) {
      return 'Ya hay otra cuenta abierta en MiTinta. Cierra la sesión antes de cambiar de cuenta.'
    }
    if (activeId && !attempt.accountId) return ''
    const { error: saveError, data } = await client.auth.setSession({
      access_token: session.access_token, refresh_token: session.refresh_token,
    })
    return saveError || !data.session ? retry : ''
  } catch {
    return retry
  } finally {
    await auth.dispose()
  }
}
