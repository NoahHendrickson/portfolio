import { useEffect, useRef, useState } from 'react'

/** A little past the fold, so a block starts moving once it can be seen. */
const ROOT_MARGIN = '0px 0px -10% 0px'

/**
 * Whether the ref's element has scrolled into view yet. It stays true once it
 * has. Anything already scrolled past when it mounts, as after a refresh partway
 * down a page, counts at once rather than waiting to be scrolled back to.
 */
export function useInView<T extends Element>(rootMargin = ROOT_MARGIN) {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) {
          setInView(true)
          observer.disconnect()
        }
      },
      { rootMargin },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [rootMargin])

  return [ref, inView] as const
}
