import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react'
import IconButton from '../design-system/IconButton'
import { PlayGate } from '../hooks/playGate'
import { CurvedCopy } from './Curved'
import { Interlock, Piece } from './Interlock'
import { color, control, space, type } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { nearestDot } from '../carouselDots'
import { CURVED_INNER, LEADING, SHEET_BODY, SHEET_HEADING, TEXT_SOFT, curvedInset, toParagraphs } from '../sheetStyle'
import { Runs } from './ProjectIntro'
import type { LandingVideo, Prose } from '../data/projects'
import { SheetClip } from './Sheet'
import { IPhoneFrame } from './IPhoneFrame'
import { getTheme, subscribeToTheme } from '../theme'
import { KIT_BORDER, KIT_BREAKOUT, KIT_TILE } from '../kitTile'
import { TapToEnlarge, type LightboxImage } from './Lightbox'

export type WorkflowFeature = {
  id: string
  heading: string
  body: Prose
  /** A screenshot, in whichever theme the page's switch says. */
  media: ReactNode
  /** Steps down under the others, its screenshot wide on the left (the Scheduled tasks still). */
  wide?: boolean
  /** Its name in the carousel, for its dot's label and the announcement (the heading if unset). */
  label?: string
  /** The media's own ratio, which the carousel's clip box holds at the least (16:9 if unset). */
  aspect?: string
}

export type ComposerStateItem = {
  id: string
  label: string
  caption: string
  media: ReactNode
  /** On touch and phone widths the shot opens in the lightbox at its 1x size (`TapToEnlarge`). */
  enlarge?: LightboxImage
}

/**
 * One card of copy (and what goes with it) on the story's surface; on a phone the same content plain on
 * the page, in its own theme, with no card (Nov 30 2026: cards read as glued on there).
 */
function SoloCard({ style, children }: { style?: CSSProperties; children: ReactNode }) {
  const isMobile = useIsMobile()
  if (isMobile) return <div style={style}>{children}</div>
  return (
    <Interlock areas={['top']} columns="minmax(0, 1fr)">
      <Piece area="top" pad={curvedInset(false)} style={style}>
        {children}
      </Piece>
    </Interlock>
  )
}

/** The bento's gutter and corners, as on the Cinnabars page: every corner 24, every notch 32. */
const BENTO_GAP = 8
const BENTO_RADIUS = 24
/** The frame: the dark page's ink-black on the cream page, a lighter charcoal on the dark page so the box still stands off it. */
const FRAME = { light: '#171615', dark: '#2c2b28' } as const

/** Out of the text column to the brand and Cinnabars pages' width, 48 clear of the window either side. */
const WIDE = { max: 1560, edge: 48 }
/** A step bigger (the carousel; Sprints' bento until Nov 30 2026): to 1800, 24 clear of the window either side. */
const WIDE_LARGE = { max: 1800, edge: 24 }

function Wide({ large = false, children }: { large?: boolean; children: ReactNode }) {
  const { max, edge } = large ? WIDE_LARGE : WIDE
  const width = `max(100%, min(${max}px, calc(100vw - ${edge * 2}px)))`
  return <div style={{ width, marginLeft: `calc((100% - ${width}) / 2)` }}>{children}</div>
}

/**
 * The story layout's framed bento (Nov 19 2026), after the Cinnabars page: one dark box round a cream
 * surface (`Interlock`) that carries the copy, with the media cut out of it and standing on the
 * dark, the surface turning concave round each. The surface stays cream in both page themes; the
 * frame lightens on the dark page so the box still stands off it. Out of the text column, so the
 * media can run larger. Its pieces are `Piece`s; media goes in `BentoMedia`.
 */
export function Bento({
  areas,
  columns,
  large = false,
  children,
}: {
  areas: string[]
  columns?: string
  /** Runs wider than the other bentos (`WIDE_LARGE`). */
  large?: boolean
  children: ReactNode
}) {
  const pageTheme = useSyncExternalStore(subscribeToTheme, getTheme)
  return (
    <Wide large={large}>
      <div
        style={{
          padding: BENTO_GAP,
          background: FRAME[pageTheme],
          borderRadius: BENTO_RADIUS + BENTO_GAP,
          boxShadow: '0 0 0 1px rgb(255 255 255 / 0.06)',
        }}
      >
        <Interlock areas={areas} columns={columns} gap={BENTO_GAP} theme="light" radius={BENTO_RADIUS} bareRadius={BENTO_RADIUS}>
          {children}
        </Interlock>
      </div>
    </Wide>
  )
}

/** A bare piece's media, rounded to the bento's corner and filling its cell. */
export function BentoMedia({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ height: '100%', borderRadius: BENTO_RADIUS, overflow: 'hidden', ...style }}>{children}</div>
}

/**
 * The story layout's parallel-workflow section (Nov 19 2026), a `Bento`: each feature's heading and
 * explanation on the surface, its screenshot cut out of it. Two features run side by side, their
 * screenshots over a band of their copy; a `wide` one steps down under them, its screenshot on the
 * left and its copy on the right, so the band and that copy are one shape. One column on a phone.
 * Every screenshot follows the page's theme switch.
 */
export function ParallelWorkflowCard({ features }: { features: WorkflowFeature[] }) {
  const isMobile = useIsMobile()
  if (features.length === 0) return null
  const regular = features.filter((f) => !f.wide)
  const wide = features.filter((f) => f.wide)
  const shot = (id: string) => `${id}-shot`
  const copy = (id: string) => `${id}-copy`
  const span = (name: string, n: number) => Array(n).fill(name).join(' ')

  const areas: string[] = []
  if (isMobile) {
    for (const f of features) areas.push(shot(f.id), copy(f.id))
  } else {
    for (let i = 0; i < regular.length; i += 2) {
      const [a, b] = regular.slice(i, i + 2)
      areas.push(b ? `${span(shot(a.id), 6)} ${span(shot(b.id), 6)}` : span(shot(a.id), 12))
      areas.push(b ? `${span(copy(a.id), 6)} ${span(copy(b.id), 6)}` : span(copy(a.id), 12))
    }
    for (const f of wide) areas.push(`${span(shot(f.id), 8)} ${span(copy(f.id), 4)}`)
  }

  return (
    <Bento areas={areas} columns={isMobile ? 'minmax(0, 1fr)' : undefined}>
      {features.map((feature) => [
        <Piece key={shot(feature.id)} area={shot(feature.id)} bare>
          <BentoMedia>{feature.media}</BentoMedia>
        </Piece>,
        <Piece
          key={copy(feature.id)}
          area={copy(feature.id)}
          pad={curvedInset(isMobile)}
          style={{
            display: 'flex',
            flexDirection: 'column',
            // The wide one's copy sits at the foot of its step, as the Cinnabars copy tiles do.
            justifyContent: feature.wide && !isMobile ? 'flex-end' : 'flex-start',
            gap: space.lg,
          }}
        >
          <CurvedCopy heading={feature.heading} body={feature.body} />
        </Piece>,
      ])}
    </Bento>
  )
}

/**
 * A clip filling its box: never shorter than `box` (its own `aspect` by default; an in-flow spacer
 * holds it), and scaled up to cover the box when that, or what's beside it, sets it taller, its sides cropped.
 */
function CoverClip({ aspect, box, square = false, children }: { aspect: string; box?: string; square?: boolean; children: ReactNode }) {
  const ratio = aspect.replace(/\s/g, '')
  return (
    // `square` (a phone's slide) holds the box's own height: BentoMedia's 100% would stretch it towards
    // the slide's, which differs with the copy under it, and the cover would then crop the window.
    <BentoMedia style={{ position: 'relative', ...(square ? { borderRadius: 0, height: 'auto', flexShrink: 0 } : {}) }}>
      <div style={{ aspectRatio: box ?? ratio }} />
      <div style={{ position: 'absolute', inset: 0, containerType: 'size', overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: `max(100cqw, calc(100cqh * ${ratio}))`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          {children}
        </div>
      </div>
    </BentoMedia>
  )
}

/**
 * Under this frame width the carousel stacks each slide, its clip across the frame over its copy:
 * beside it, the copy's column runs too narrow and the copy too tall for the clip's own 16:9, and the
 * clip would be cropped to cover the taller row (measured Nov 30 2026: whole from a 1136 frame, a 1200
 * window; 3 to 14% off each side between a 1086 and a 934 frame).
 */
const STACK_BELOW = 1130
/** A little past the track's 480ms move: when a slide counts as landed if `transitionend` never came. */
const SETTLE_FALLBACK_MS = 700
/** The dark frame showing between two slides while they move. */
const SLIDE_GAP = BENTO_GAP * 2
/** A drag past this share of the slide's width turns it; a faster flick turns it sooner. */
const SWIPE_DISTANCE = 0.2
/** px per ms: a flick at least this quick turns the slide whatever its distance. */
const SWIPE_VELOCITY = 0.35
/** How far a finger moves before the drag picks an axis. */
const SWIPE_SLOP = 8
/** Past the first or last slide, the track follows the finger at this share (rubber band). */
const SWIPE_EDGE = 0.25
/** A trackpad's sideways scroll turns the slide once it has run this far. */
const WHEEL_STEP = 40
/** And holds off until the swipe's inertia has died away (no sideways wheel for this long). */
const WHEEL_REST_MS = 220

/** A slide's mark in the control row: a dot, and the shown one a dash. */
const DOT = 8
const DASH = 20
/** A dot's strength against the dash's full cream. */
const DOT_OPACITY = 0.4

/**
 * Focus mode, Split agent and Scheduled tasks as one carousel (Nov 30 2026, the user's ask), in
 * place of a bento each. Every slide is the bento's wide step (the clip on the left, its copy on
 * the right at the foot; a phone stacks them), all in one dark frame, with the controls on a tab
 * hanging off its foot (`ControlsTab`; named tab pills in the frame before): previous, a dot per
 * slide, next. It runs out to the wider breakout (`WIDE_LARGE`). The shown
 * slide's dot is a dash, which eases across as the slide changes and follows a swipe as it happens.
 * Slides share the tallest one's height, the clip covering its box. A slide moves on touch (the
 * track follows the finger and snaps on release, by distance or a flick), on a trackpad's sideways
 * swipe, by the arrows, by the dots (a tablist: arrows, Home / End) and by arrow keys on the slide. Only the shown slide's
 * clip loads and plays (`PlayGate`); there's no autoplay.
 */
export function WorkflowCarousel({ features }: { features: WorkflowFeature[] }) {
  const isMobile = useIsMobile()
  const pageTheme = useSyncExternalStore(subscribeToTheme, getTheme)
  const [index, setIndex] = useState(0)
  const [announce, setAnnounce] = useState('')
  const indexRef = useRef(0)
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const dotsRef = useRef<HTMLDivElement>(null)
  const markRefs = useRef<(HTMLSpanElement | null)[]>([])
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const panelRefs = useRef<(HTMLDivElement | null)[]>([])
  const focusPanel = useRef(false)
  const suppressClick = useRef(false)
  const drag = useRef<{ id: number; x: number; y: number; dx: number; axis: 'x' | 'y' | null; samples: { x: number; t: number }[] } | null>(null)
  const count = features.length
  const uid = useId()
  // The slide whose clip may play: the shown one once the track has landed on it. The clip leaving
  // pauses as the move starts; the one arriving starts (or starts over) only once it's in place, so
  // its first fetch and frame never land mid-move. With no transition (reduced motion) that's at once.
  const [settled, setSettled] = useState(0)
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  // A desktop window too narrow for the copy beside the clip stacks the clip over it, rather than let
  // the copy set a taller row the clip would have to be cropped to cover.
  const [stacked, setStacked] = useState(false)
  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport || isMobile) return
    const fit = () => setStacked(viewport.offsetWidth < STACK_BELOW)
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [isMobile])

  /** The track at a slide, shifted by `dx` px (a drag). */
  const placeTrack = useCallback((at: number, dx = 0) => {
    const track = trackRef.current
    if (track) track.style.transform = `translate3d(calc(${-at} * (100% + ${SLIDE_GAP}px) + ${dx}px), 0, 0)`
  }, [])

  /**
   * Mid-drag, each mark is part way between a dot and the dash by how near the drag has it to
   * being shown (a fractional `at`). At rest the CSS sets them off `aria-selected`, so this only
   * writes inline sizes while a finger is down; `releaseDots` hands them back to the CSS, which
   * eases them from wherever the drag left them.
   */
  const placeDots = useCallback((at: number) => {
    markRefs.current.forEach((mark, i) => {
      if (!mark) return
      const f = Math.max(0, 1 - Math.abs(at - i))
      mark.style.width = `${DOT + (DASH - DOT) * f}px`
      mark.style.opacity = String(DOT_OPACITY + (1 - DOT_OPACITY) * f)
    })
  }, [])
  const releaseDots = useCallback(() => {
    markRefs.current.forEach((mark) => {
      if (!mark) return
      mark.style.width = ''
      mark.style.opacity = ''
    })
  }, [])

  // Every index change lands the track (on the CSS transition; the dots follow `aria-selected`),
  // and a slide moved by the keys on a slide takes the focus along to the new one.
  useLayoutEffect(() => {
    indexRef.current = index
    placeTrack(index)
    // In case the transition never reports (a background tab), the clip still starts once it would have landed.
    const landed = window.setTimeout(() => setSettled(index), still ? 0 : SETTLE_FALLBACK_MS)
    return () => window.clearTimeout(landed)
    if (focusPanel.current) {
      focusPanel.current = false
      panelRefs.current[index]?.focus({ preventScroll: true })
    }
  }, [index, placeTrack, still])

  const go = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(count - 1, to))
      if (next === indexRef.current) return false
      setIndex(next)
      const f = features[next]
      setAnnounce(`${f.label ?? f.heading}, ${next + 1} of ${count}`)
      return true
    },
    [count, features],
  )

  // A trackpad's sideways swipe: one slide per swipe, its inertia swallowed, so the page's own
  // back / forward swipe doesn't fire either. Up-and-down scrolling passes through.
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    let run = 0
    let locked = false
    let rest = 0
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      event.preventDefault()
      window.clearTimeout(rest)
      rest = window.setTimeout(() => {
        locked = false
        run = 0
      }, WHEEL_REST_MS)
      if (locked) return
      run += event.deltaX
      if (Math.abs(run) >= WHEEL_STEP) {
        go(indexRef.current + Math.sign(run))
        locked = true
        run = 0
      }
    }
    viewport.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      viewport.removeEventListener('wheel', onWheel)
      window.clearTimeout(rest)
    }
  }, [go])

  // Touch (and pen): the track is the finger while it's down, then snaps on the transition. A
  // mouse doesn't drag, so the copy can still be selected; it has the arrows and the trackpad.
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' || count < 2) return
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, axis: null, samples: [{ x: event.clientX, t: event.timeStamp }] }
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const viewport = viewportRef.current
    if (!d || d.id !== event.pointerId || !viewport) return
    const rawX = event.clientX - d.x
    if (!d.axis) {
      const rawY = event.clientY - d.y
      if (Math.hypot(rawX, rawY) < SWIPE_SLOP) return
      d.axis = Math.abs(rawX) > Math.abs(rawY) ? 'x' : 'y'
      if (d.axis === 'y') {
        drag.current = null
        return
      }
      viewport.setPointerCapture(event.pointerId)
      viewport.dataset.dragging = ''
      trackRef.current?.setAttribute('data-dragging', '')
      dotsRef.current?.setAttribute('data-dragging', '')
    }
    const at = indexRef.current
    const pastEdge = (at === 0 && rawX > 0) || (at === count - 1 && rawX < 0)
    d.dx = pastEdge ? rawX * SWIPE_EDGE : rawX
    d.samples.push({ x: event.clientX, t: event.timeStamp })
    if (d.samples.length > 6) d.samples.shift()
    placeTrack(at, d.dx)
    placeDots(at - d.dx / (viewport.offsetWidth + SLIDE_GAP))
  }
  const endDrag = (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current
    const viewport = viewportRef.current
    if (!d || d.id !== event.pointerId) return
    drag.current = null
    if (d.axis !== 'x' || !viewport) return
    delete viewport.dataset.dragging
    trackRef.current?.removeAttribute('data-dragging')
    dotsRef.current?.removeAttribute('data-dragging')
    releaseDots()
    suppressClick.current = true
    // Speed over the last few samples (about the last 80ms of a flick).
    const first = d.samples[0]
    const last = d.samples[d.samples.length - 1]
    const velocity = last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0
    const at = indexRef.current
    let step = 0
    if (!cancelled) {
      if (Math.abs(d.dx) > viewport.offsetWidth * SWIPE_DISTANCE) step = d.dx < 0 ? 1 : -1
      else if (Math.abs(velocity) > SWIPE_VELOCITY && Math.sign(velocity) === Math.sign(d.dx)) step = velocity < 0 ? 1 : -1
    }
    // A turn lands through the index's layout effect; otherwise it snaps back from here.
    if (!step || !go(at + step)) placeTrack(at)
  }

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const keys: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: count - 1 }
    if (!(event.key in keys)) return
    event.preventDefault()
    const to = Math.max(0, Math.min(count - 1, keys[event.key]))
    go(to)
    tabRefs.current[to]?.focus()
  }
  const onSlideKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    if (go(index + step)) focusPanel.current = true
  }

  const arrowSize = isMobile ? 'lg' : 'md'
  const dotHeight = isMobile ? control.lg : control.md

  const frame = FRAME[pageTheme]

  if (count === 0) return null
  return (
    <Wide large>
      <section
        aria-roledescription="carousel"
        aria-label="Focus mode, Split agent and Scheduled tasks"
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
      >
        {/* The frame hugs the slides; the controls hang under it on a tab (`ControlsTab`). */}
        {/* On a phone the frame runs the screen's full width, square, with the clip edge to edge at its top. */}
        <div
          style={
            isMobile
              ? { alignSelf: 'stretch', width: '100vw', marginInline: 'calc(50% - 50vw)', paddingBottom: BENTO_GAP, background: frame }
              : { alignSelf: 'stretch', padding: BENTO_GAP, background: frame, borderRadius: BENTO_RADIUS + BENTO_GAP }
          }
        >
          <div
            ref={viewportRef}
            className="wf-viewport"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => endDrag(e, false)}
            onPointerCancel={(e) => endDrag(e, true)}
            onClickCapture={(event) => {
              // A swipe that ends over a link in the copy doesn't follow it.
              if (!suppressClick.current) return
              suppressClick.current = false
              event.preventDefault()
              event.stopPropagation()
            }}
            onPointerDownCapture={() => {
              suppressClick.current = false
            }}
            style={{ borderRadius: isMobile ? 0 : BENTO_RADIUS }}
          >
            <div
              ref={trackRef}
              className="wf-track"
              style={{ gap: SLIDE_GAP }}
              onTransitionEnd={(event) => {
                if (event.target === event.currentTarget && event.propertyName === 'transform') setSettled(indexRef.current)
              }}
            >
              {features.map((feature, i) => {
                const active = i === index
                return (
                  <div
                    key={feature.id}
                    ref={(el) => {
                      panelRefs.current[i] = el
                    }}
                    id={`${uid}-panel-${feature.id}`}
                    role="tabpanel"
                    aria-roledescription="slide"
                    aria-labelledby={`${uid}-tab-${feature.id}`}
                    aria-hidden={!active}
                    inert={!active}
                    tabIndex={active ? 0 : -1}
                    onKeyDown={onSlideKey}
                    className="wf-slide"
                  >
                    <PlayGate.Provider value={active && (still || settled === i)}>
                      <WorkflowSlide feature={feature} isMobile={isMobile} stacked={stacked} />
                    </PlayGate.Provider>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <ControlsTab fill={frame}>
          <CarouselArrow label="Previous" size={arrowSize} icon={<ArrowLeft />} off={index === 0} onClick={() => go(index - 1)} />
          <div
            ref={dotsRef}
            role="tablist"
            aria-label="Slides"
            className="wf-dots"
            onClick={(event) => {
              const i = nearestDot(event)
              if (i >= 0) go(i)
            }}
            style={{ display: 'flex', alignItems: 'center', height: dotHeight, padding: `0 ${space.xs}` }}
          >
            {features.map((feature, i) => (
              <button
                key={feature.id}
                ref={(el) => {
                  tabRefs.current[i] = el
                }}
                id={`${uid}-tab-${feature.id}`}
                type="button"
                role="tab"
                aria-label={feature.label ?? feature.heading}
                aria-selected={i === index}
                aria-controls={`${uid}-panel-${feature.id}`}
                tabIndex={i === index ? 0 : -1}
                onClick={() => go(i)}
                onKeyDown={onTabKey}
                className="wf-dot"
                style={{ height: dotHeight }}
              >
                <span
                  ref={(el) => {
                    markRefs.current[i] = el
                  }}
                  className="wf-dot-mark"
                />
              </button>
            ))}
          </div>
          <CarouselArrow label="Next" size={arrowSize} icon={<ArrowRight />} off={index === count - 1} onClick={() => go(index + 1)} />
        </ControlsTab>
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {announce}
        </div>
      </section>
    </Wide>
  )
}

/** The site's tab join: 24, the curved cards' concave, and the tab's own foot corners. */
const TAB_CURVE = BENTO_RADIUS
/**
 * The tab's padding round the controls, top and bottom: enough that its sides run straight between
 * the concave join and the rounded foot (64 tall against the two curves' 48, so 16 of straight).
 */
const TAB_PAD_Y = 14

/** How far the tab's shape reaches up into the frame, so the frame's own foot edge is covered. */
const TAB_OVERLAP = 4

/** The tab's outline in its own box (w × h), out to a curve's width either side and up into the frame. */
function tabPath(w: number, h: number) {
  const r = TAB_CURVE
  return [
    `M ${-r} ${-TAB_OVERLAP}`,
    `L ${w + r} ${-TAB_OVERLAP}`,
    `L ${w + r} 0`,
    // The right join: concave, from the frame's foot down onto the tab's side.
    `A ${r} ${r} 0 0 0 ${w} ${r}`,
    `L ${w} ${h - r}`,
    `A ${r} ${r} 0 0 1 ${w - r} ${h}`,
    `L ${r} ${h}`,
    `A ${r} ${r} 0 0 1 0 ${h - r}`,
    `L 0 ${r}`,
    // The left join, back up to the frame's foot.
    `A ${r} ${r} 0 0 0 ${-r} 0`,
    'Z',
  ].join(' ')
}

/**
 * The controls on a tab hanging off the frame's foot, centred (Nov 30 2026, the user's ask), in the
 * frame's own colour: the curved cards' tab, joined to the frame on a concave 24 either side, then
 * straight down, then rounded 24 at its foot, so the frame and the tab read as one shape. The tab
 * and both joins are one SVG path reaching `TAB_OVERLAP` up into the frame: drawn as separate
 * pieces (a rounded box and two gradient fillets), every point where two antialiased edges met left
 * a faint light seam.
 */
function ControlsTab({ fill, children }: { fill: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const w = el.offsetWidth
      const h = el.offsetHeight
      setBox((prev) => (prev.w === w && prev.h === h ? prev : { w, h }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const r = TAB_CURVE
  return (
    <div
      ref={ref}
      data-theme="dark"
      style={{
        position: 'relative',
        // Its own stacking context, so the shape (z -1) paints under the controls but over the page.
        isolation: 'isolate',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        // The arrows sit tight to the dots (Nov 30 2026: spread out, the three didn't read as one control).
        gap: space.xs,
        padding: `${TAB_PAD_Y}px ${BENTO_GAP * 2}px`,
      }}
    >
      {box.w > 0 && (
        <svg
          aria-hidden
          width={box.w + r * 2}
          height={box.h + TAB_OVERLAP}
          viewBox={`${-r} ${-TAB_OVERLAP} ${box.w + r * 2} ${box.h + TAB_OVERLAP}`}
          style={{ position: 'absolute', left: -r, top: -TAB_OVERLAP, zIndex: -1, pointerEvents: 'none', overflow: 'visible' }}
        >
          <path d={tabPath(box.w, box.h)} fill={fill} />
        </svg>
      )}
      {children}
    </div>
  )
}

/** Previous / next: dimmed at the ends but still focusable, so the focus isn't dropped there. */
function CarouselArrow({
  label,
  icon,
  off,
  size,
  onClick,
}: {
  label: string
  icon: ReactNode
  off: boolean
  size: 'md' | 'lg'
  onClick: () => void
}) {
  return (
    <IconButton
      label={label}
      icon={icon}
      variant="ghost"
      size={size}
      // No outline (the user's ask): the bare arrow, with the ghost's soft fill on hover.
      style={{ borderColor: 'transparent' }}
      state={off ? 'disabled' : undefined}
      aria-disabled={off || undefined}
      onClick={off ? undefined : onClick}
    />
  )
}

/**
 * One slide: the clip on the left, its copy on the right at the foot (`stacked`: the clip across the
 * frame over its copy, on a desktop window too narrow for the two side by side). The clip box is the
 * clip's own 16:9 (Nov 30 2026; a taller 1.45 box covered by the clip before, which cropped its sides
 * and cut into the zoomed openings), so the whole frame shows at every width, a phone's included (the
 * frame across the screen, the copy plain under it).
 */
function WorkflowSlide({ feature, isMobile, stacked }: { feature: WorkflowFeature; isMobile: boolean; stacked: boolean }) {
  const shot = `${feature.id}-shot`
  const copy = `${feature.id}-copy`
  const areas = useMemo(() => (stacked ? [shot, copy] : [`${shot} ${copy}`]), [stacked, shot, copy])
  // A phone: the clip the frame's full width with no corner, the copy plain on the band under it (Nov 30 2026).
  if (isMobile) {
    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: BENTO_GAP }}>
        <CoverClip aspect={feature.aspect ?? CLIP_ASPECT} square>
          {feature.media}
        </CoverClip>
        {/* The copy plain on the dark band, on the page's gutter, with no card of its own. */}
        <div
          data-theme="dark"
          style={{
            flex: 1,
            padding: `${space.md} ${curvedInset(true)}px ${space.xl}`,
            color: 'var(--color-text-primary)',
            display: 'flex',
            flexDirection: 'column',
            gap: space.md,
          }}
        >
          <h2 style={{ ...SHEET_HEADING, ...SLIDE_HEADING_MOBILE }}>{feature.heading}</h2>
          {toParagraphs(feature.body).map((paragraph, i) => (
            <p key={i} style={{ ...SHEET_BODY, ...SLIDE_BODY_MOBILE }}>
              {typeof paragraph === 'string' ? paragraph : <Runs runs={paragraph} />}
            </p>
          ))}
        </div>
      </div>
    )
  }
  return (
    <Interlock
      areas={areas}
      columns={stacked ? 'minmax(0, 1fr)' : `minmax(0, ${SLIDE_CLIP_FR}fr) minmax(0, 1fr)`}
      rows={stacked ? 'auto 1fr' : undefined}
      gap={BENTO_GAP}
      theme="light"
      radius={BENTO_RADIUS}
      bareRadius={BENTO_RADIUS}
    >
      <Piece area={shot} bare>
        {/* The whole frame at its own ratio: the clips open on a 1.6x zoom running off the frame's own
            left edge, so any side crop cut into what that zoom is on (Split agent's title, the
            automation names). At rest the window has an even ~12% of wallpaper round it in the frame. */}
        <CoverClip aspect={feature.aspect ?? CLIP_ASPECT}>
          {feature.media}
        </CoverClip>
      </Piece>
      <Piece
        area={copy}
        pad={SLIDE_PAD}
        style={{ display: 'flex', flexDirection: 'column', justifyContent: stacked ? 'flex-start' : 'flex-end', gap: space.lg }}
      >
        <h2 style={{ ...SHEET_HEADING, ...SLIDE_HEADING }}>{feature.heading}</h2>
        {toParagraphs(feature.body).map((paragraph, i) => (
          <p key={i} style={{ ...SHEET_BODY, ...SLIDE_BODY }}>
            {typeof paragraph === 'string' ? paragraph : <Runs runs={paragraph} />}
          </p>
        ))}
      </Piece>
    </Interlock>
  )
}

/**
 * The carousel's copy runs larger than the curved cards' 18 / 15 (Nov 30 2026, the user's ask), so it
 * reads beside the large clip: 28 headings and 18 body, inset 40 (22 / 16 on a phone). The clip takes
 * 2.4 shares to the copy's 1 (Nov 30 2026; 2 before, when its box was a cropped 1.45 rather than its
 * own 16:9), so the window draws about as large as it did while the frame shows whole.
 */
const SLIDE_CLIP_FR = 2.4
const SLIDE_PAD = 40
const SLIDE_HEADING: CSSProperties = { fontSize: '28px', lineHeight: 1.2, letterSpacing: '-0.01em' }
const SLIDE_HEADING_MOBILE: CSSProperties = { fontSize: '22px', lineHeight: 1.25 }
const SLIDE_BODY: CSSProperties = { fontSize: '18px', lineHeight: 1.5 }
const SLIDE_BODY_MOBILE: CSSProperties = { fontSize: '16px', lineHeight: 1.45 }

/** The feature drops' frame (2560 × 1440), for media that doesn't say. */
const CLIP_ASPECT = '16 / 9'

/** A close-up's 1x width: every one is the composer at the same 680 (see `composerShot`). */
const COMPOSER_SHOT = 680
/** The collage's tiles, in screen px: padding, the gap between tiles, and a beside tile's caption column. */
const COMPOSER_PAD = 24
const COMPOSER_GAP = 12
const COMPOSER_CAPTION = 260
const COMPOSER_CAPTION_GAP = 24
/** Under this scale the two-across rows read too small, so the tiles run in one column instead. */
const COMPOSER_MIN_SCALE = 0.6

/**
 * The collage's rows (Nov 30 2026): each a `stack` tile (caption over its shot) beside one or two
 * `beside` tiles (caption left, shot right), the stack switching sides row to row. Every shot draws at
 * one scale, so a row's tiles take different widths, and they're paired so their heights land close:
 * background work with the queue, the model menu with usage, pull requests over dictation with the tall
 * question. A shorter tile stretches to its row, its shot on its floor.
 */
const COMPOSER_ROWS: readonly { stack: string; beside: readonly string[]; stackSide: 'left' | 'right' }[] = [
  { beside: ['background'], stack: 'queue', stackSide: 'right' },
  { stack: 'model', beside: ['usage'], stackSide: 'left' },
  { beside: ['pull-requests', 'dictation'], stack: 'question', stackSide: 'right' },
]

/** One close-up in its own tile, its label and caption inside it at the top, the shot on its floor. */
/** A phone's two-across composer tiles: the gap between them and their padding. */
const PHONE_COMPOSER_GAP = 8
const PHONE_COMPOSER_PAD = 12
/** On a phone the pull request pills, the widest and shortest shot, take the last row whole. */
const PHONE_COMPOSER_WIDE = 'pull-requests'

function ComposerTile({
  item,
  beside,
  shotWidth,
  pad,
  small = false,
  style,
}: {
  item: ComposerStateItem
  beside?: boolean
  shotWidth?: number
  pad: number
  /** A phone's half tile: the caption a step smaller (13 / 12) and the label and shot closer. */
  small?: boolean
  style?: CSSProperties
}) {
  const caption = (
    <figcaption style={{ display: 'flex', flexDirection: 'column', gap: small ? 2 : 3, minWidth: 0 }}>
      <span style={{ ...type['label-m'], ...(small ? { fontSize: '13px' } : null), color: color.text.primary, lineHeight: LEADING }}>{item.label}</span>
      <span style={{ ...type['body-s'], ...(small ? { fontSize: '12px' } : null), color: TEXT_SOFT, lineHeight: LEADING }}>{item.caption}</span>
    </figcaption>
  )
  // On a phone a shot draws its UI text at about 7px, so a tap opens it at its own size (Nov 30 2026).
  const media = item.enlarge ? <TapToEnlarge image={item.enlarge}>{item.media}</TapToEnlarge> : item.media
  const shot = <div style={{ width: shotWidth ?? '100%', maxWidth: '100%', alignSelf: beside ? 'end' : 'center', marginTop: beside ? undefined : 'auto' }}>{media}</div>
  return (
    <figure
      // The tile is the app's dark panel in either page theme, so its copy reads the dark tokens.
      data-theme="dark"
      style={{
        margin: 0,
        minWidth: 0,
        boxSizing: 'border-box',
        background: KIT_TILE,
        border: `1px solid ${KIT_BORDER}`,
        borderRadius: CURVED_INNER,
        padding: pad,
        overflow: 'hidden',
        ...(beside
          ? { display: 'grid', gridTemplateColumns: `minmax(${COMPOSER_CAPTION}px, 1fr) ${shotWidth}px`, columnGap: COMPOSER_CAPTION_GAP, alignItems: 'start' }
          : { display: 'flex', flexDirection: 'column', gap: small ? space.md : space.xl }),
        ...style,
      }}
    >
      {caption}
      {shot}
    </figure>
  )
}

/**
 * "Inside the composer" (Nov 24 2026): the composer close-ups, each with its label and caption. Since
 * Nov 30 2026 (the user's ask) each sits in its own tile, packed like the design-system chapter's kit
 * collage: the kit's tile (`kitTile.ts`), out to the same breakout under the intro's card, in the rows
 * of `COMPOSER_ROWS`. The rows are worked out off the board's measured width so every shot draws at one
 * scale; too narrow for that (a small laptop window) and on a phone the tiles run in one column. Until
 * then they were a plain two-to-a-row grid inside the intro's card, and before that (Nov 24) a
 * cross-fading stage with a list of states beside it.
 */
export function ComposerShowcase({ states }: { states: ComposerStateItem[] }) {
  const isMobile = useIsMobile()
  const boardRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(1416)
  useEffect(() => {
    const el = boardRef.current
    if (!el) return
    const read = () => setWidth(el.clientWidth)
    read()
    const observer = new ResizeObserver(read)
    observer.observe(el)
    return () => observer.disconnect()
  }, [isMobile])
  if (states.length === 0) return null
  const byId = new Map(states.map((item) => [item.id, item]))
  const frame = COMPOSER_PAD * 2 + 2
  const scale = Math.min(1, (width - COMPOSER_GAP - frame * 2 - COMPOSER_CAPTION - COMPOSER_CAPTION_GAP) / (2 * COMPOSER_SHOT))
  const collage = !isMobile && scale >= COMPOSER_MIN_SCALE
  const shotWidth = Math.floor(COMPOSER_SHOT * scale)
  const stackWidth = shotWidth + frame
  const pad = isMobile ? 20 : COMPOSER_PAD
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: COMPOSER_GAP }}>
      <SoloCard style={{ display: 'flex', flexDirection: 'column', gap: space.xl }}>
        <CurvedCopy
          heading="Inside the composer"
          body="Most of your day in an agent app happens inside one bar, so I sweated the micro-interactions around it: keeping an eye on background work, subagents and pull requests, picking models, checking usage limits, queuing follow-ups, answering clarifying questions inline, and dictating locally."
        />
      </SoloCard>
      <div ref={boardRef} style={isMobile ? undefined : { width: KIT_BREAKOUT, marginLeft: `calc((100% - ${KIT_BREAKOUT}) / 2)` }}>
        {collage ? (
          <div role="group" aria-label="The composer close-ups" style={{ display: 'flex', flexDirection: 'column', gap: COMPOSER_GAP }}>
            {COMPOSER_ROWS.map((row) => {
              const stack = byId.get(row.stack)
              const beside = row.beside.flatMap((id) => byId.get(id) ?? [])
              if (!stack || beside.length === 0) return null
              const stackTile = <ComposerTile key={stack.id} item={stack} shotWidth={shotWidth} pad={pad} />
              const besideTiles = (
                <div key="beside" style={{ display: 'flex', flexDirection: 'column', gap: COMPOSER_GAP, minWidth: 0 }}>
                  {beside.map((item) => (
                    <ComposerTile key={item.id} item={item} beside shotWidth={shotWidth} pad={pad} style={{ flex: 1 }} />
                  ))}
                </div>
              )
              const left = row.stackSide === 'left'
              return (
                <div
                  key={row.stack}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: left ? `${stackWidth}px minmax(0, 1fr)` : `minmax(0, 1fr) ${stackWidth}px`,
                    gap: COMPOSER_GAP,
                  }}
                >
                  {left ? [stackTile, besideTiles] : [besideTiles, stackTile]}
                </div>
              )
            })}
          </div>
        ) : isMobile ? (
          // A phone: two across (Nov 30 2026, the user's ask), each shot fitted to its half tile and a
          // tap away from full size; the widest and shortest, the pull request pills, spans the last row.
          <div role="group" aria-label="The composer close-ups" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: PHONE_COMPOSER_GAP }}>
            {[...states.filter((item) => item.id !== PHONE_COMPOSER_WIDE), ...states.filter((item) => item.id === PHONE_COMPOSER_WIDE)].map((item, i, all) => (
              <ComposerTile
                key={item.id}
                item={item}
                pad={PHONE_COMPOSER_PAD}
                small
                style={i === all.length - 1 && all.length % 2 === 1 ? { gridColumn: '1 / -1' } : undefined}
              />
            ))}
          </div>
        ) : (
          <div
            role="group"
            aria-label="The composer close-ups"
            style={{ display: 'flex', flexDirection: 'column', gap: COMPOSER_GAP, maxWidth: COMPOSER_SHOT + frame, marginInline: 'auto' }}
          >
            {states.map((item) => (
              <ComposerTile key={item.id} item={item} pad={pad} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export type PhoneScreen = {
  id: string
  label: string
  caption: string
  /** A full iPhone screenshot (1206 × 2622 at 3x), with a half-width cut beside it. */
  src: string
  srcHalf: string
  alt: string
  /** A screen recording in place of the still (the still's `src` is then unused). */
  video?: LandingVideo
}

/** The phones' widest, so the pair stays a calm size on a big screen; a phone stands one a little narrower. */
const PHONE_MAX = 300
const PHONE_MAX_MOBILE = 280

/**
 * "On your phone" (Nov 26 2026): the iPhone app's thread screen and its model picker, captured off
 * a simulator build of the capture checkout paired to the offline mock studio (scene `ios-thread`).
 * Since Nov 30 2026 (the user's ask, for higher fidelity) each screen sits in a drawn iPhone Pro body
 * (`IPhoneFrame`: the rail, the black border, the Dynamic Island, the buttons and a soft shadow) on a
 * tinted stage inside the card, side by side (one column on a phone), with its label and caption
 * centred under it. A screen can be a recording (the model picker, in place of its two stills).
 */
export function PhoneShowcase({ screens }: { screens: PhoneScreen[] }) {
  const isMobile = useIsMobile()
  if (screens.length === 0) return null
  const phoneMax = isMobile ? PHONE_MAX_MOBILE : PHONE_MAX
  return (
    <SoloCard style={{ display: 'flex', flexDirection: 'column', gap: space['2xl'] }}>
        <CurvedCopy
          heading="On your phone"
          body="The iPhone app carries the same threads. The pills over the composer show the pull request and the subagents at a glance, follow-ups queue while the agent works, and the model and its reasoning are one sheet away."
        />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : `repeat(${screens.length}, minmax(0, ${phoneMax}px))`,
            justifyContent: 'center',
            justifyItems: 'center',
            columnGap: 'clamp(40px, 7vw, 96px)',
            rowGap: space['3xl'],
            padding: isMobile ? '32px 20px 28px' : '64px 48px 48px',
            borderRadius: CURVED_INNER,
            background: 'var(--color-bg-tint)',
          }}
        >
          {screens.map((screen) => (
            <figure key={screen.id} style={{ margin: 0, width: '100%', maxWidth: phoneMax, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: space.xl }}>
              <IPhoneFrame>
                {screen.video ? (
                  <SheetClip video={screen.video} />
                ) : (
                  <img
                    src={screen.src}
                    srcSet={`${screen.srcHalf} 603w, ${screen.src} 1206w`}
                    sizes={`auto, (max-width: 700px) 80vw, ${phoneMax}px`}
                    alt={screen.alt}
                    width={1206}
                    height={2622}
                    loading="lazy"
                    decoding="async"
                    style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                )}
              </IPhoneFrame>
              <figcaption style={{ display: 'flex', flexDirection: 'column', gap: 3, textAlign: 'center', maxWidth: 280 }}>
                <span style={{ ...type['label-m'], color: color.text.primary, lineHeight: LEADING }}>{screen.label}</span>
                <span style={{ ...type['body-s'], color: TEXT_SOFT, lineHeight: LEADING }}>{screen.caption}</span>
              </figcaption>
            </figure>
          ))}
        </div>
    </SoloCard>
  )
}
