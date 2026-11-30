import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { KIT_LIVE_STORY } from '../data/no3yKitLive'
import './kitLive.css'

/** The Flat Glass sidebar's fill, for a sidebar piece shown on its own (the sprint thread cards). */
const SIDEBAR_PANEL: CSSProperties = { background: 'rgb(40, 36, 39)', padding: 8, borderRadius: 12 }

/**
 * A kit piece off the fork's Storybook, exact (Nov 30 2026): its markup and every element's computed
 * style read off the story (`kit-live-story/dump-story.mjs`, built into `kitLive.css` and
 * `data/no3yKitLive.ts`), its rows and buttons hovering as the app draws them. Where a hover changes the
 * DOM (a usage row's highlight) the hovered markup is swapped in while the pointer is on that control.
 * Clicks, Enter and submits do nothing. It zooms down to fit a tile narrower than itself, the way the
 * pictures it replaced scaled, and up to `scale` where the tile has room. `panel` sets it on the
 * sidebar's fill, for a sidebar piece.
 */
export function KitLiveStory({ name, label, panel = false, scale = 1 }: { name: string; label: string; panel?: boolean; scale?: number }) {
  const piece = KIT_LIVE_STORY[name]
  const ref = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState<number | null>(null)
  const [alt, setAlt] = useState<number | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  if (!piece) return null
  const width = piece.w + (panel ? 16 : 0)
  const zoom = room ? Math.min(scale, room / width) : 1
  const html = alt === null ? piece.html : piece.alts[alt].html
  const index = (el: Element | null) => {
    const i = el?.closest('[data-k-i]')?.getAttribute('data-k-i')
    return i === undefined || i === null ? null : Number(i)
  }
  return (
    <div ref={ref} style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
      <div
        role="group"
        aria-label={label}
        style={{ zoom, flex: 'none', textAlign: 'left', ...(panel ? SIDEBAR_PANEL : null) }}
        onPointerOver={(event) => {
          const target = event.target as Element
          if (alt !== null) {
            if (!target.closest(`[data-k-i="${piece.alts[alt].ai}"]`)) setAlt(null)
            return
          }
          // The control under the pointer, or any control it sits in, with a hovered markup of its own.
          for (let el: Element | null = target; el && index(el) !== null; el = el.parentElement?.closest('[data-k-i]') ?? null) {
            const k = piece.alts.findIndex((a) => a.i === index(el))
            if (k >= 0) {
              setAlt(k)
              return
            }
          }
        }}
        onPointerLeave={() => setAlt(null)}
        onClick={(event) => {
          if ((event.target as Element).closest('a, button, label, input')) event.preventDefault()
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault()
        }}
        onSubmit={(event) => event.preventDefault()}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  )
}
