import { createElement, lazy, useState, type ComponentType } from 'react'

/**
 * `React.lazy` that stops suspending once its chunk is in. A plain lazy component
 * suspends on its first render even when the chunk has already loaded, and React 19
 * holds a boundary's content back until 300ms after its fallback showed — so a
 * cold project page on a fast connection painted its hero ~230ms later than the
 * single-bundle build did. `preload()` loads the chunk and keeps the component, and
 * once it's kept the component renders straight away with no fallback at all.
 *
 * Which of the two a mount renders is fixed when it mounts, so a mount that started
 * on the lazy path isn't remounted when the chunk arrives. A chunk that fails to load
 * reloads the page once (`reloadOnce`).
 */
export function preloadable<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  let loaded: ComponentType<P> | null = null
  let pending: Promise<unknown> | null = null
  const preload = () =>
    (pending ??= load().then(
      (m) => {
        loaded = m.default
        return m
      },
      (error: unknown) => {
        // Let the next call try again rather than keep the failure.
        pending = null
        throw error
      },
    ))
  const Lazy = lazy(() => preload().then(() => ({ default: loaded! }), reloadOnce<{ default: ComponentType<P> }>))
  function Preloadable(props: P) {
    const [Component] = useState<ComponentType<P>>(() => loaded ?? Lazy)
    return createElement(Component, props)
  }
  return Object.assign(Preloadable, { preload, isLoaded: () => loaded !== null })
}

const RELOAD_KEY = 'chunk-reload-at'
const RELOAD_GAP = 10_000

/**
 * A chunk that won't load is almost always a deploy that landed while the page was
 * open: the old build's hashed chunks are gone, and Vercel answers them with
 * `index.html`. Rendering would leave a blank page with no error boundary to catch
 * it, so the page reloads once (the URL is already the one being opened) and comes
 * back on the new build. A second failure inside `RELOAD_GAP` is a real outage, not
 * a stale build, so it throws instead of looping.
 */
function reloadOnce<T>(error: unknown): Promise<T> {
  let last = 0
  try {
    last = Number(sessionStorage.getItem(RELOAD_KEY)) || 0
  } catch {
    // Storage blocked: fall through and reload anyway.
  }
  if (Date.now() - last < RELOAD_GAP) throw error
  try {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    // No storage to guard the loop with; reload once regardless.
  }
  window.location.reload()
  // Stay suspended (the fallback keeps showing) until the reload replaces the page.
  return new Promise<T>(() => {})
}
