import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { initializeBackend } from './supabase'
import './styles.css'

import App from './App'
import { InkSky } from '../../shared/Identity'
import { BrowseSession } from './BrowseSession'
import './nocturna.css'

createRoot(document.getElementById('root')!).render(<StrictMode><InkSky /><BrowseSession><App /></BrowseSession></StrictMode>)
void initializeBackend()
