import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import { IconContext } from '@phosphor-icons/react'
import './index.css'
import App from './App'
import ThemeToggle from './components/ThemeToggle'
import PrototypeToggle from './components/PrototypeToggle'
import { ICON_DEFAULTS } from './design-system/icons'
import { redirectHashRoute } from './navigation'
import { startCinnabarLive } from './cinnabarLive'
import FontSwitch from './components/FontSwitch'
import { prefetchRoute } from './routeLoaders'

redirectHashRoute()
startCinnabarLive()

// A cold visit to a project page waits for the chunks its first screen needs before
// the first render, so it renders whole: showing a Suspense fallback first would make React hold the
// page back until 300ms after the fallback, even once its chunks are in
// (`preloadable`). The page is blank either way until they arrive. Anything that
// isn't a project route resolves at once.
await prefetchRoute(window.location.pathname)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Duotone is the system's icon weight — set once here so no call site has to pass it. */}
    <IconContext.Provider value={ICON_DEFAULTS}>
      <App />
      <ThemeToggle />
      {/* Hi's A / B prototype switch, on the dev server only. */}
      {import.meta.env.DEV && <PrototypeToggle />}
      {/* Cinnabar Interface / Geist over the A / B switch, on the dev server only (live from the Studio
          when it was started with VITE_CINNABAR_LIVE). */}
      {import.meta.env.DEV && <FontSwitch />}
    </IconContext.Provider>
    <Analytics />
  </StrictMode>,
)
