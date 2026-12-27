import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { completeGoogle, googleAvailable, startGoogle, takeGoogleReturn } from './googleAuth'
import { readAuthCallback } from './authCallback'
import { readBackendConfig, sameBackend, prepareBackendSession, type BackendConfig } from './backendConfig'

const url = import.meta.env.VITE_SUPABASE_URL ?? ''
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''

export const isConfigured = Boolean(url && publishableKey)
// Capture before createClient: URL detection may finish before React subscribes.
let googleReturn = takeGoogleReturn()
export let googleMessage = ''
export let googleAccountReturn: string | undefined
export const initialAuthCallback = readAuthCallback(typeof window === 'undefined' ? '' : window.location.hash)
export let supabase: SupabaseClient
if (!import.meta.env.VITE_BACKEND_CONFIG_URL) {
  supabase = createClient(url || 'https://example.supabase.co', publishableKey || 'not-configured')
}

export type BackendState = { status: 'checking' | 'ready' | 'maintenance' | 'error'; message?: string }
let backendState: BackendState = { status: import.meta.env.VITE_BACKEND_CONFIG_URL || googleReturn ? 'checking' : 'ready' }
const listeners = new Set<() => void>()
export const getBackendState = () => backendState
export function subscribeBackend(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener) } }
function updateBackend(state: BackendState) { backendState = state; listeners.forEach((listener) => listener()) }
let initialization: Promise<void> | null = null
let verification: Promise<BackendConfig> | null = null
let activeConfig: BackendConfig | null = null

function verifyBackend(endpoint: string) {
  // Share only in-flight verification. The next request always revalidates.
  verification ??= readBackendConfig(endpoint).finally(() => { verification = null })
  return verification
}

async function googleConfig() {
  const endpoint = import.meta.env.VITE_BACKEND_CONFIG_URL
  if (!endpoint) return { url, publishableKey, version: 'static', maintenance: !isConfigured }
  const current = await verifyBackend(endpoint)
  if (!activeConfig || current.maintenance || !sameBackend(activeConfig, current)) throw new Error('Conexión no disponible')
  return current
}

export async function canUseGoogle(signal: AbortSignal) {
  try {
    return await googleAvailable(await googleConfig(), signal)
  } catch {
    return false
  }
}

export async function signInWithGoogle(accountId?: string) {
  if (accountId) {
    const { data, error } = await supabase.auth.getUser()
    if (error || data.user?.id !== accountId || !data.user.email_confirmed_at) throw new Error('Vuelve a iniciar sesión.')
  }
  await startGoogle(await googleConfig(), accountId)
}

async function finishSignIn(config: BackendConfig) {
  const result = googleReturn
  googleReturn = null
  if (result) {
    googleAccountReturn = result.attempt?.accountId
    googleMessage = await completeGoogle(result, config, supabase)
  }
}

export function initializeBackend(): Promise<void> {
  const endpoint = import.meta.env.VITE_BACKEND_CONFIG_URL
  if (initialization) return initialization
  if (!endpoint && !googleReturn) return Promise.resolve()
  updateBackend({ status: 'checking' })
  initialization = (async () => {
    try {
      if (!endpoint) {
        await finishSignIn(await googleConfig())
        updateBackend({ status: 'ready' })
        return
      }
      const config = await verifyBackend(endpoint)
      if (config.maintenance) {
        updateBackend({ status: 'maintenance', message: 'MiTinta está en mantenimiento. Puedes seguir consultando el catálogo.' })
        return
      }
      prepareBackendSession(config, window.localStorage)
      if (activeConfig && supabase) {
        if (sameBackend(activeConfig, config)) {
          updateBackend({ status: 'ready' })
          return
        }
        updateBackend({ status: 'error', message: 'La conexión ha cambiado. Vuelve a iniciar sesión.' })
        window.location.reload()
        return
      }
      const client = createClient(config.url, config.publishableKey, {
        auth: { storageKey: `mitinta-auth:${config.version}` },
        global: { fetch: async (input, init) => {
          try {
            const current = await verifyBackend(endpoint)
            if (current.maintenance) {
              updateBackend({ status: 'maintenance', message: 'MiTinta está en mantenimiento. Puedes seguir consultando el catálogo.' })
              throw new Error('MiTinta está en mantenimiento. Vuelve a intentarlo más tarde.')
            }
            if (!sameBackend(config, current)) {
              prepareBackendSession(current, window.localStorage)
              updateBackend({ status: 'error', message: 'La conexión ha cambiado. Vuelve a iniciar sesión.' })
              window.location.reload()
              throw new Error('La conexión ha cambiado. Vuelve a iniciar sesión.')
            }
          } catch (error) {
            if (backendState.status === 'ready') updateBackend({ status: 'error', message: 'No se pudo verificar la conexión. El catálogo sigue disponible.' })
            throw error
          }
          return fetch(input, init)
        } },
      })
      supabase = client
      activeConfig = config
      await finishSignIn(config)
      if (backendState.status === 'checking') updateBackend({ status: 'ready' })
    } catch {
      updateBackend({ status: 'error', message: 'No se pudo verificar la conexión. El catálogo sigue disponible.' })
    }
  })().finally(() => { initialization = null })
  return initialization
}
