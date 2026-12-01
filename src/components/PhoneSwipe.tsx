import { useRef, useState, type ReactNode } from 'react'
import { useIsMobile } from '../hooks/useIsMobile'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { PHONE_HERO_SWIPE } from '../layout'
import { cropAspect, cropInner, type PhoneCropRect } from '../phoneCrop'
import { nearestDot } from '../carouselDots'

const SIDES = ['Left side', 'Right side'] as const

/**
 * A project page's hero on a phone (Nov 30 2026, `PHONE_HERO_SWIPE`): the picture two screens wide in
 * a sideways scroller that snaps between its left and right halves, so it reads as two pictures swiped
 * between but is one, with no seam at the middle. Two dots under it (`dots="over"` lays them on the
 * picture's foot, for a frame with chrome round it) say it swipes and jump to a side. A vertical swipe
 * still scrolls the page. On a desktop, or with the switch off, `fallback` shows instead.
 *
 * The window moves and its ground holds still (Nov 30 2026): the scroller is clear, and the ground is
 * a layer behind it that doesn't scroll, so nothing has to counter-move it (it can't lag on iOS, even
 * through momentum). Two ways to lay it out:
 * - `aspect` (width / height): `children` fills the track at that ratio (or `crop` of it), like
 *   `PhoneCrop`'s child, and `backdrop`, if any, is the ground drawn the same way (same ratio and
 *   crop) and centred, so it sits at the window's scale, its middle half showing.
 * - no `aspect`: `children` is the window itself, in flow, `pad` in from the track's edges, on `plate`
 *   (a CSS background) across the frame.
 */
export default function PhoneSwipe({
  aspect,
  crop,
  backdrop,
  plate,
  pad = 0,
  label,
  dots = 'under',
  fallback,
  children,
}: {
  aspect?: number
  crop?: PhoneCropRect
  backdrop?: ReactNode
  plate?: string
  pad?: number
  label: string
  dots?: 'under' | 'over'
  fallback: ReactNode
  children: ReactNode
}) {
  const isMobile = useIsMobile()
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const scroller = useRef<HTMLDivElement>(null)
  const [side, setSide] = useState(0)

  if (!isMobile || !PHONE_HERO_SWIPE) return <>{fallback}</>

  const area = crop ?? { x: 0, y: 0, w: 1, h: 1 }
  const fit = (node: ReactNode) => (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>{crop ? <div style={cropInner(crop)}>{node}</div> : node}</div>
  )
  const go = (i: number) => {
    const el = scroller.current
    if (!el) return
    el.scrollTo({ left: i ? el.scrollWidth - el.clientWidth : 0, behavior: still ? 'auto' : 'smooth' })
  }

  const row = (
    <div
      className="wf-dots phone-swipe-dots"
      data-over={dots === 'over' || undefined}
      onClick={(event) => {
        const i = nearestDot(event)
        if (i >= 0) go(i)
      }}
      style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: 'fit-content', margin: '0 auto', height: 32, padding: '0 12px' }}
    >
      {SIDES.map((name, i) => (
        <button
          key={name}
          type="button"
          className="wf-dot"
          aria-label={name}
          aria-pressed={side === i}
          onClick={() => go(i)}
          style={{ height: '100%' }}
        >
          <span className="wf-dot-mark" />
        </button>
      ))}
    </div>
  )

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ position: 'relative', overflow: 'hidden', background: plate }}>
        {/* The ground: laid out like the track, centred, and never scrolled. */}
        {backdrop && aspect && (
          <div aria-hidden style={{ position: 'absolute', top: 0, bottom: 0, left: '-50%', width: '200%' }}>
            {fit(backdrop)}
          </div>
        )}
        <div
          ref={scroller}
          className="phone-swipe"
          role="group"
          aria-roledescription="swipe"
          aria-label={label}
          tabIndex={0}
          onScroll={(event) => {
            const el = event.currentTarget
            const next = el.scrollLeft > (el.scrollWidth - el.clientWidth) / 2 ? 1 : 0
            if (next !== side) setSide(next)
          }}
          style={{
            position: 'relative',
            overflowX: 'auto',
            overflowY: 'hidden',
            scrollSnapType: 'x mandatory',
            overscrollBehaviorX: 'contain',
            touchAction: 'pan-x pan-y',
            scrollbarWidth: 'none',
            outline: 'none',
          }}
        >
          <div
            style={
              aspect
                ? { position: 'relative', width: '200%', aspectRatio: cropAspect(area, aspect) }
                : { position: 'relative', width: '200%', padding: pad, boxSizing: 'border-box' }
            }
          >
            {aspect ? fit(children) : children}
            {/* The two snap points: each half's left edge. */}
            {[0, 1].map((i) => (
              <span
                key={i}
                aria-hidden
                style={{ position: 'absolute', top: 0, bottom: 0, left: `${i * 50}%`, width: '50%', scrollSnapAlign: 'start', scrollSnapStop: 'always', pointerEvents: 'none' }}
              />
            ))}
          </div>
        </div>
      </div>
      {dots === 'over' ? (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 8, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <div style={{ pointerEvents: 'auto', borderRadius: 999, background: 'rgb(0 0 0 / 0.45)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>{row}</div>
        </div>
      ) : (
        <div style={{ marginTop: 8 }}>{row}</div>
      )}
    </div>
  )
}
