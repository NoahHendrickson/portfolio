import { PROJECT_SLUGS } from './data/projectLinks'

export const loadInvisibleOnboarding = () => import('./components/InvisibleOnboarding')
export const loadInvisibleSynapse = () => import('./components/InvisibleSynapse')
export const loadInvisibleApply = () => import('./components/InvisibleApply')
export const loadD2Conflux = () => import('./components/D2Conflux')
export const loadThinkingStates = () => import('./components/ThinkingStates')
export const loadBrandGuidelines = () => import('./components/BrandGuidelines')
export const loadCinnabarSans = () => import('./components/CinnabarSans')
export const loadCinnabars = () => import('./components/Cinnabars')
export const loadProjectRoute = () => import('./components/ProjectRoute')
const loadProjectStory = () => import('./components/ProjectStory')
const loadProjectCurved = () => import('./components/ProjectCurved')
const loadProjectShowcase = () => import('./components/ProjectShowcase')
const loadNo3yStorySections = () => import('./components/No3yStorySections')
const loadArtGallery = () => import('./components/ArtGallery')

const prefetched = new Set<string>()

/** Warms the lazy route chunk(s) on link hover/focus so navigation feels instant. */
export function prefetchRoute(href: string) {
  if (!href.startsWith('/work/') || prefetched.has(href)) return
  prefetched.add(href)

  switch (href) {
    case '/work/invisible/onboarding':
      void loadInvisibleOnboarding()
      return
    case '/work/invisible/synapse':
      void loadInvisibleSynapse()
      return
    case '/work/invisible/apply':
      void loadInvisibleApply()
      return
    case '/work/stat-builder':
      void loadD2Conflux()
      return
    case '/work/thinking-states':
      void loadThinkingStates()
      return
    case '/work/noey-brand':
      void loadBrandGuidelines()
      return
    case '/work/cinnabar-sans':
      void loadCinnabarSans()
      return
    case '/work/cinnabars':
      void loadCinnabars()
      return
    default: {
      const slug = href.slice('/work/'.length)
      if (!PROJECT_SLUGS.has(slug)) return
      void loadProjectRoute()
      void loadProjectStory()
      if (slug === 'crisp') {
        void loadProjectShowcase()
      } else {
        void loadProjectCurved()
        if (slug === 'no3y-code') void loadNo3yStorySections()
        if (slug === 'pixel-art') void loadArtGallery()
      }
    }
  }
}
