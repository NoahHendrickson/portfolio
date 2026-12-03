import { type AnchorHTMLAttributes, type MouseEvent } from 'react'
import { navigate } from './navigation'
import { isRouteReady, prefetchRoute } from './routeLoaders'

/** Longest a click holds the current page while the next one's chunks load. */
const WAIT_MAX = 400
let latest = 0

/**
 * Opens `href` once its first screen's chunks are in, keeping the current page up
 * meanwhile. Opening it before then would show a blank fallback, and React 19 holds
 * the page back until 300ms after that fallback even once the chunks land: a phone
 * (no hover to prefetch on) took ~300ms to show a project against ~80 for the
 * single-bundle build. Past `WAIT_MAX` it opens anyway, and a later click wins.
 */
function go(href: string) {
  const click = ++latest
  if (isRouteReady(href)) return navigate(href)
  let done = false
  const open = () => {
    if (done || click !== latest) return
    done = true
    navigate(href)
  }
  void prefetchRoute(href).then(open)
  window.setTimeout(open, WAIT_MAX)
}

function isPlainLeftClick(event: MouseEvent) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  )
}

/**
 * Internal link that keeps SPA navigation on plain clicks, while still
 * supporting middle-click / open-in-new-tab via the real `href`.
 * Prefetches lazy route chunks on hover, focus or press so navigation feels instant,
 * and holds the current page until they're in (`go`).
 */
export default function AppLink({
  href,
  onClick,
  onMouseEnter,
  onFocus,
  onPointerDown,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return (
    <a
      {...props}
      href={href}
      onMouseEnter={(event) => {
        prefetchRoute(href)
        onMouseEnter?.(event)
      }}
      onFocus={(event) => {
        prefetchRoute(href)
        onFocus?.(event)
      }}
      // A phone has no hover: start on the press, ahead of the click it becomes.
      onPointerDown={(event) => {
        prefetchRoute(href)
        onPointerDown?.(event)
      }}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented || !isPlainLeftClick(event)) return
        event.preventDefault()
        go(href)
      }}
    />
  )
}
