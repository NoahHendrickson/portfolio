import { useEffect } from 'react'

/**
 * Play a muted loop only while the clip is on screen. Four HEVC files
 * decoding at once on Crisp is wasteful, and a clip you haven't reached
 * yet shouldn't be moving. `play()` is allowed without a gesture because
 * the element stays muted + inline — the same pair that used to back
 * `autoPlay`. `threshold` is the share of the clip that counts as on screen;
 * `enabled` false holds it still until something else says it may start.
 */
export function usePlayWhenVisible(ref: React.RefObject<HTMLVideoElement | null>, threshold = 0.25, enabled = true) {
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return

    // Warm video metadata only once the clip scrolls near the viewport, so off-screen
    // videos don't fetch megabytes of range requests during initial page load.
    let warmed = el.preload !== 'none'
    const warmObserver = warmed
      ? null
      : new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return
            warmed = true
            el.preload = 'metadata'
            warmObserver?.disconnect()
          },
          { rootMargin: '400px 0px' },
        )
    warmObserver?.observe(el)

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!warmed) {
            warmed = true
            el.preload = 'auto'
          }
          void el.play().catch(() => {})
        } else {
          el.pause()
        }
      },
      { threshold },
    )
    io.observe(el)
    return () => {
      warmObserver?.disconnect()
      io.disconnect()
    }
  }, [ref, threshold, enabled])
}
