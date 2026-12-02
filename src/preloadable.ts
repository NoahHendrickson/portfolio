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
 * on the lazy path isn't remounted when the chunk arrives.
 */
export function preloadable<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  let loaded: ComponentType<P> | null = null
  let pending: Promise<unknown> | null = null
  const preload = () =>
    (pending ??= load().then((m) => {
      loaded = m.default
      return m
    }))
  const Lazy = lazy(() => preload().then(() => ({ default: loaded! })))
  function Preloadable(props: P) {
    const [Component] = useState<ComponentType<P>>(() => loaded ?? Lazy)
    return createElement(Component, props)
  }
  return Object.assign(Preloadable, { preload })
}
