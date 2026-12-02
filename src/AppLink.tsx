import { type AnchorHTMLAttributes, type MouseEvent } from 'react'
import { navigate } from './navigation'
import { prefetchRoute } from './routeLoaders'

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
 * Prefetches lazy route chunks on hover/focus so navigation feels instant.
 */
export default function AppLink({
  href,
  onClick,
  onMouseEnter,
  onFocus,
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
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented || !isPlainLeftClick(event)) return
        event.preventDefault()
        navigate(href)
      }}
    />
  )
}
