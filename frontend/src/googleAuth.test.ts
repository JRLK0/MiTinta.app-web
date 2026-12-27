import type { SupabaseClient } from '@supabase/supabase-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { completeGoogle, googleAvailable, startGoogle, takeGoogleReturn } from './googleAuth'
import { appUrl } from './navigation'

const config = { url: 'https://example.supabase.co', version: 'v1', publishableKey: 'sb_publishable_test', maintenance: false }
const storage = new Map<string, string>()
const assign = vi.fn()
const replaceState = vi.fn()
const request = vi.fn()
const setSession = vi.fn()
const getSession = vi.fn()
const client = { auth: { getSession, setSession } } as unknown as SupabaseClient
const tokenResponse = {
  user: { id: 'existing-id', email: 'test@example.org', app_metadata: { provider: 'email' },
    identities: [{ provider: 'email' }, { provider: 'google' }] },
  access_token: 'test-access', refresh_token: 'test-refresh', expires_in: 3600,
  provider_token: 'not-for-storage',
}

beforeEach(() => {
  storage.clear()
  vi.resetAllMocks()
  vi.stubGlobal('window', {
    location: { origin: 'https://mitinta.app', search: '?view=decks&editor=deck-1&auth=1&from=albums&email=private', hash: '', assign },
    history: { replaceState },
    sessionStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
  })
  vi.stubGlobal('fetch', request)
  getSession.mockResolvedValue({ data: { session: null }, error: null })
  setSession.mockResolvedValue({ data: { session: tokenResponse }, error: null })
  request.mockImplementation(async () => Response.json(tokenResponse))
})
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

async function roundTrip(accountId?: string) {
  await startGoogle(config, accountId)
  window.location.search = '?code=single-use&view=catalog&redirect=https://example.org'
  return takeGoogleReturn()!
}

describe('Google login with the real Supabase PKCE client', () => {
  it('only offers Google if the configured provider is enabled', async () => {
    const { signal } = new AbortController()
    request.mockResolvedValueOnce(Response.json({ external: { google: true } }))
    expect(await googleAvailable(config, signal)).toBe(true)
    request.mockResolvedValueOnce(Response.json({ external: { google: false } }))
    expect(await googleAvailable(config, signal)).toBe(false)
    request.mockRejectedValueOnce(new Error('offline'))
    expect(await googleAvailable(config, signal)).toBe(false)
    expect(await googleAvailable({ ...config, maintenance: true }, signal)).toBe(false)
    expect(request).toHaveBeenCalledTimes(3)
  })

  it('binds a one-time challenge to this tab, restores the route and only persists the MiTinta session', async () => {
    const result = await roundTrip()
    const redirect = new URL(assign.mock.calls[0][0])
    expect(redirect.origin + redirect.pathname).toBe(config.url + '/auth/v1/authorize')
    expect(redirect.searchParams.get('provider')).toBe('google')
    expect(redirect.searchParams.get('prompt')).toBe('select_account')
    expect(redirect.searchParams.get('redirect_to')).toBe('https://mitinta.app' + import.meta.env.BASE_URL)
    expect(redirect.searchParams.get('code_challenge_method')).toBe('s256')
    expect(redirect.searchParams.has('skip_http_redirect')).toBe(false)
    expect(JSON.stringify(result.attempt)).not.toContain('private')
    expect(storage.size).toBe(0)
    expect(replaceState.mock.calls[0][2]).toBe(appUrl('decks') + '&editor=deck-1')
    expect(await completeGoogle(result, config, client)).toBe('')
    expect(request.mock.calls[0][0]).toBe(config.url + '/auth/v1/token?grant_type=pkce')
    const body = JSON.parse(request.mock.calls[0][1].body)
    expect(body.auth_code).toBe('single-use')
    expect(body.code_verifier.length).toBeGreaterThanOrEqual(43)
    expect(redirect.href).not.toContain(body.code_verifier)
    expect(setSession).toHaveBeenCalledWith({ access_token: 'test-access', refresh_token: 'test-refresh' })
    expect(JSON.stringify(result)).not.toContain('not-for-storage')
    expect(takeGoogleReturn()?.error).toContain('caducado')
  })

  it.each(['query', 'fragment'])('removes %s cancellation details without confusing them with a password reset', async where => {
    await startGoogle(config)
    const error = 'error=access_denied&error_description=private'
    if (where === 'query') window.location.search = '?' + error
    else window.location.hash = '#' + error
    const result = takeGoogleReturn()!
    expect(await completeGoogle(result, config, client)).toContain('cancelado')
    expect(replaceState.mock.calls[0][2]).toBe(appUrl('decks', true) + '&editor=deck-1&from=albums')
    expect(storage.size).toBe(0)
    expect(request).not.toHaveBeenCalled()
  })

  it.each(['#type=recovery&access_token=test', '#error=access_denied&error_code=otp_expired', '#type=signup'])(
    'leaves existing email callbacks untouched (%s)', async hash => {
      await startGoogle(config)
      window.location.hash = hash
      expect(takeGoogleReturn()).toBeNull()
      expect(replaceState).not.toHaveBeenCalled()
    })

  it('rejects stale, foreign and uninitiated callbacks without sending a code', async () => {
    const result = await roundTrip()
    expect(await completeGoogle(result, { ...config, version: 'v2' }, client)).toContain('caducado')
    expect(await completeGoogle(result, { ...config, url: 'https://different.example' }, client)).toContain('caducado')
    expect(await completeGoogle(takeGoogleReturn()!, config, client)).toContain('caducado')
    vi.useFakeTimers()
    vi.setSystemTime(Date.now() + 16 * 60 * 1000)
    expect(await completeGoogle(result, config, client)).toContain('caducado')
    expect(request).not.toHaveBeenCalled()
  })

  it('preserves a different signed-in user from another tab', async () => {
    getSession.mockResolvedValue({ data: { session: { user: { id: 'someone-else' } } } })
    expect(await completeGoogle(await roundTrip(), config, client)).toContain('otra cuenta')
    expect(setSession).not.toHaveBeenCalled()
  })

  it('refreshes an existing profile only when both identities have the same Supabase owner', async () => {
    getSession.mockResolvedValue({ data: { session: { user: { id: 'existing-id' } } } })
    const result = await roundTrip('existing-id')
    expect(await completeGoogle(result, config, client)).toBe('')
    expect(setSession).toHaveBeenCalledTimes(1)
    expect(assign.mock.calls[0][0]).not.toContain('existing-id')
  })

  it('keeps the existing session if the selected Google account belongs to another user', async () => {
    getSession.mockResolvedValue({ data: { session: { user: { id: 'existing-id' } } } })
    request.mockResolvedValueOnce(Response.json({ ...tokenResponse, user: { ...tokenResponse.user, id: 'other-google-user' } }))
    expect(await completeGoogle(await roundTrip('existing-id'), config, client)).toContain('coincidir')
    expect(setSession).not.toHaveBeenCalled()
  })

  it('does not restore access after signing out in another tab during profile confirmation', async () => {
    expect(await completeGoogle(await roundTrip('existing-id'), config, client)).toContain('coincidir')
    expect(setSession).not.toHaveBeenCalled()
  })

  it('returns to the signed-in profile after cancelling and leaves the active session untouched', async () => {
    await startGoogle(config, 'existing-id')
    window.location.search = '?error=access_denied&error_description=private'
    const result = takeGoogleReturn()!
    expect(result.attempt?.accountId).toBe('existing-id')
    expect(await completeGoogle(result, config, client)).toContain('cancelado')
    expect(replaceState.mock.calls[0][2]).toBe(appUrl('decks') + '&editor=deck-1')
    expect(request).not.toHaveBeenCalled()
    expect(setSession).not.toHaveBeenCalled()
    expect(storage.size).toBe(0)
  })

  it('rejects a response without a Google identity even for the same email', async () => {
    request.mockResolvedValueOnce(Response.json({
      ...tokenResponse, user: { ...tokenResponse.user, identities: [{ provider: 'email' }] },
    }))
    expect(await completeGoogle(await roundTrip(), config, client)).toContain('No se pudo')
    expect(setSession).not.toHaveBeenCalled()
  })

  it('accepts a verified provider list if Supabase omits the identities array', async () => {
    request.mockResolvedValueOnce(Response.json({
      ...tokenResponse, user: { ...tokenResponse.user, identities: undefined, app_metadata: { providers: ['email', 'google'] } },
    }))
    expect(await completeGoogle(await roundTrip(), config, client)).toBe('')
    expect(setSession).toHaveBeenCalledTimes(1)
  })

  it('does not disclose server errors or create a session on exchange failure', async () => {
    request.mockResolvedValueOnce(Response.json({ msg: 'private' }, { status: 400 }))
    const message = await completeGoogle(await roundTrip(), config, client)
    expect(message).toContain('No se pudo')
    expect(message).not.toContain('private')
    expect(setSession).not.toHaveBeenCalled()
  })

  it('cannot leave the app if the verifier cannot be saved', async () => {
    window.sessionStorage.setItem = () => { throw new Error('denied') }
    await expect(startGoogle(config)).rejects.toThrow('No se pudo')
    expect(assign).not.toHaveBeenCalled()
  })
})
