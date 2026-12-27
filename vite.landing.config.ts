import { readFileSync } from 'node:fs'
import { albumsFor } from './shared/albums'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

function normalizeBase(value: string) {
  if (!value.startsWith('/')) throw new Error('La base de la portada debe empezar por /')
  return `${value.replace(/\/+$/, '')}/`.replace(/^\/\/$/, '/')
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const configured = env.VITE_LANDING_BASE?.trim()
  const fromApp = env.VITE_BASE_PATH?.trim()
  const base = configured
    ? normalizeBase(configured)
    : fromApp === '/collection/'
      ? '/'
      : '/MiTinta.app-web/'

  return {
    root: 'landing',
    // Only the covers and counts used on the home page are sent to the browser.
    define: {
      __MI_ALBUMS__: JSON.stringify(albumsFor(JSON.parse(readFileSync('frontend/public/catalog.json', 'utf8')).cards)
        .filter(album => /^\d+$/.test(album.code))),
    },
    envDir: '.',
    publicDir: '../frontend/public',
    plugins: [react()],
    base,
    build: {
      outDir: '..',
      emptyOutDir: false,
      assetsDir: 'home-assets',
    },
  }
})
