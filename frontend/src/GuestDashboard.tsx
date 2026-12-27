import { AppNavigation } from './AppNavigation'
import { navigate, useAppLocation } from './navigation'
import { BrowsePosition } from './BrowseSession'
import { CatalogBrowser } from './CatalogBrowser'
import { PublicAlbums } from './PublicAlbums'

export function GuestDashboard({ onSignIn }: { onSignIn: () => void }) {
  const { view } = useAppLocation()
  const active = view === 'albums' ? 'albums' : 'catalog'
  return <div className="app-shell guest-shell">
    <AppNavigation view={active} onNavigate={target => navigate(target, target === 'collection' || target === 'decks')}
      onRequireSignIn={onSignIn} account={<button className="guest-signin" onClick={onSignIn}>Entrar</button>} />
    <BrowsePosition />
    <main className={'collection-main view-' + active} tabIndex={-1}>
      {active === 'catalog' ? <CatalogBrowser onRequireSignIn={onSignIn} /> : <PublicAlbums onRequireSignIn={onSignIn} />}
    </main>
  </div>
}
