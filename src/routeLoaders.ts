import { PROJECT_SLUGS } from './data/projectLinks'
import { NO3Y_STYLE } from './layout'
import { preloadable } from './preloadable'

// Every project route's lazy component, declared once here so `prefetchRoute` and the
// components that render them share the same instance: preloading one is what lets
// it render with no Suspense fallback (`preloadable`).
export const InvisibleOnboarding = preloadable(() => import('./components/InvisibleOnboarding'))
export const InvisibleSynapse = preloadable(() => import('./components/InvisibleSynapse'))
export const InvisibleApply = preloadable(() => import('./components/InvisibleApply'))
export const D2Conflux = preloadable(() => import('./components/D2Conflux'))
export const ThinkingStates = preloadable(() => import('./components/ThinkingStates'))
export const BrandGuidelines = preloadable(() => import('./components/BrandGuidelines'))
export const CinnabarSans = preloadable(() => import('./components/CinnabarSans'))
export const Cinnabars = preloadable(() => import('./components/Cinnabars'))
export const DitherStudio = preloadable(() => import('./components/DitherStudio'))
export const GleanClipster = preloadable(() => import('./components/GleanClipster'))
export const QuickCut = preloadable(() => import('./components/QuickCut'))
export const ProjectRoute = preloadable(() => import('./components/ProjectRoute'))
export const ProjectStory = preloadable(() => import('./components/ProjectStory'))
export const ProjectLanding = preloadable(() => import('./components/ProjectLanding'))
export const ProjectCurved = preloadable(() => import('./components/ProjectCurved'))
export const ProjectQuiet = preloadable(() => import('./components/ProjectQuiet'))
export const No3yStorySections = preloadable(() =>
  NO3Y_STYLE === 'quiet' ? import('./components/No3yQuietSections') : import('./components/No3yStorySections'),
)
export const ArtGallery = preloadable(() => import('./components/ArtGallery'))

const ROUTES: Record<string, Chunk> = {
  '/work/invisible/onboarding': InvisibleOnboarding,
  '/work/invisible/synapse': InvisibleSynapse,
  '/work/invisible/apply': InvisibleApply,
  '/work/stat-builder': D2Conflux,
  '/work/thinking-states': ThinkingStates,
  '/work/noey-brand': BrandGuidelines,
  '/work/cinnabar-sans': CinnabarSans,
  '/work/cinnabars': Cinnabars,
  '/work/dither-studio': DitherStudio,
  '/work/glean-clipster': GleanClipster,
  '/work/clipster': QuickCut,
}

type Chunk = { preload: () => Promise<unknown>; isLoaded: () => boolean }

const prefetched = new Map<string, Promise<unknown>>()

/**
 * Starts every chunk a `/work/` route renders, side by side, and resolves once the
 * ones its first screen needs are in (or once any fails; the lazy path then reports
 * it as before). no3y Code's story sections (~400 KB of JS and ~250 KB of the live
 * kit's CSS, all below the hero) keep loading after that and fill in under their own
 * Suspense, so they don't hold the hero back on a slow connection. Called on a link's
 * hover, focus or press (a phone has no hover) so navigating is instant, by `App` on every `/work/` render, and by
 * `main.tsx` before the first render of a cold visit. Repeat calls share one promise.
 * Resolves at once for anything that isn't a project route.
 */
export function prefetchRoute(href: string): Promise<unknown> {
  const known = prefetched.get(href)
  if (known) return known
  const { critical, later } = chunksFor(href)
  const promise = Promise.all(critical.map((c) => c.preload())).then(
    // The rest waits for the first screen's chunks so it doesn't share the wire with them.
    () => later.forEach((c) => void c.preload().catch(() => undefined)),
    () => {
      // Forget a failed prefetch so the next hover or tap tries again.
      prefetched.delete(href)
    },
  )
  prefetched.set(href, promise)
  return promise
}

/** Whether every chunk `href`'s first screen needs is in, so it can render with no fallback. */
export function isRouteReady(href: string): boolean {
  return chunksFor(href).critical.every((c) => c.isLoaded())
}

function chunksFor(href: string): { critical: Chunk[]; later: Chunk[] } {
  const none = { critical: [], later: [] }
  if (!href.startsWith('/work/')) return none
  const route = ROUTES[href]
  if (route) return { critical: [route], later: [] }
  const slug = href.slice('/work/'.length)
  if (!PROJECT_SLUGS.has(slug)) return none
  // Every slug in `PROJECT_SLUGS` has `landing` data, so `ProjectLanding` isn't needed.
  if (slug === 'no3y-code') return { critical: [ProjectRoute, ProjectStory, ProjectCurved], later: [No3yStorySections] }
  const critical: Chunk[] = [ProjectRoute, ProjectStory, ProjectQuiet]
  // Pixel art's gallery is its first screen (and 4 KB), so it's waited for.
  if (slug === 'pixel-art') critical.push(ArtGallery)
  return { critical, later: [] }
}
