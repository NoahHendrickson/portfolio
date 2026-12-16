import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Lead, QuietIntro, QuietPage, QuietSection } from './Quiet'
import { SheetClip } from './Sheet'
import { useIsMobile } from '../hooks/useIsMobile'
import { PlayGate } from '../hooks/playGate'
import {
  QUICK_CUT_ASPECT,
  QUICK_CUT_DOWNLOAD,
  QUICK_CUT_HERO,
  QUICK_CUT_INTRO,
  QUICK_CUT_NAME,
  QUICK_CUT_REPO,
  QUICK_CUT_SECTIONS,
  type QuickCutStill,
} from '../data/quickCut'

/*
  `/work/clipster` (Dec 9 2026), hand-built with no `projects` entry: the user's Windows clip
  player and editor (Quick Cut until its rename, hence the file's name), kept short and led by
  the UI (their ask). The intro, the empty player as a bare window on the page with a drop, then
  the four features one after another, each its own section: its two-tone line over its clip or
  still, the bare window at the column's width like the hero (the user's ask, the same evening; a
  2 x 2 grid of cards that played on hover came first). A clip starts only once it's mostly on
  screen and starts over each time it comes back (`PlayInView`). Copy and media are in
  `data/quickCut.ts`.
*/

/** The app's blue, a step deeper so white ink reads on Contact (4.8:1). */
const THEME = {
  '--color-orange': '#1d6fe0',
  '--color-orange-hover': '#1a60c4',
  '--color-on-accent': '#ffffff',
} as CSSProperties

const FILL: CSSProperties = { display: 'block', width: '100%', height: 'auto', aspectRatio: QUICK_CUT_ASPECT }
/** A Windows 11 window's corner, as a share of a bare window (16 of its 2400 x 1592 at 2x; the hero and the features share the size). */
const WINDOW_CORNER = `${(16 / 2400) * 100}% / ${(16 / 1592) * 100}%`
/** The window's hairline and the home mockups' drop. */
const WINDOW_SHADOW = '0 0 0 1px rgb(0 0 0 / 0.3), var(--sh-window-drop)'
const SIZES = '(max-width: 900px) 100vw, min(72vw, 1400px)'
/**
 * A feature's window on a desktop: held short enough that its line over it and the whole window
 * fit on one screen (the user's ask), so `FEATURE_ROOM` is the lead, the gap and some air.
 */
const FEATURE_ROOM = 260
const FEATURE_WIDTH = `min(100%, (100svh - ${FEATURE_ROOM}px) * 2400 / 1592)`
/** A feature's line and window, centred on the column together, so the line starts at the window's edge. */
const CENTRED: CSSProperties = { width: FEATURE_WIDTH, marginInline: 'auto' }

export default function QuickCut() {
  const isMobile = useIsMobile()
  return (
    <div style={THEME}>
      <QuietPage>
        <QuietIntro
          title={QUICK_CUT_NAME}
          text={QUICK_CUT_INTRO.text}
          meta={QUICK_CUT_INTRO.meta}
          links={[
            { label: 'Download for Windows', href: QUICK_CUT_DOWNLOAD },
            { label: 'GitHub', href: QUICK_CUT_REPO },
          ]}
        />
        <Window>
          <img
            src={QUICK_CUT_HERO.src}
            srcSet={QUICK_CUT_HERO.srcSet}
            sizes={SIZES}
            alt={QUICK_CUT_HERO.alt}
            width={QUICK_CUT_HERO.width}
            height={QUICK_CUT_HERO.height}
            fetchPriority="high"
            decoding="async"
            style={{ display: 'block', width: '100%', height: 'auto' }}
          />
        </Window>
        {QUICK_CUT_SECTIONS.map((section) => (
          <QuietSection key={section.id} id={section.id} title={section.title}>
            <div style={isMobile ? undefined : CENTRED}>
              <Lead head={section.head} text={section.text} />
            </div>
            <div style={isMobile ? undefined : CENTRED}>
              <ClipsterWindow media={section.media} />
            </div>
          </QuietSection>
        ))}
      </QuietPage>
    </div>
  )
}

/** Shared with the combined Glean + Clipster page. */
export function ClipsterWindow({ media }: { media: (typeof QUICK_CUT_SECTIONS)[number]['media'] }) {
  return (
    <Window>
      {'video' in media ? (
        <PlayInView>
          <SheetClip video={media.video} />
        </PlayInView>
      ) : (
        <Still still={media.still} />
      )}
    </Window>
  )
}

/** A bare window on the page: its own corner, a hairline and the home mockups' drop. */
function Window({ children }: { children: ReactNode }) {
  return <div style={{ borderRadius: WINDOW_CORNER, overflow: 'hidden', boxShadow: WINDOW_SHADOW }}>{children}</div>
}

function Still({ still }: { still: QuickCutStill }) {
  return <img src={still.src} srcSet={still.srcSet} sizes={SIZES} alt={still.alt} loading="lazy" decoding="async" style={FILL} />
}

/** On screen enough to start, and gone enough to start over next time. */
const START_AT = 0.6
const LEAVE_AT = 0.15

/**
 * Holds a clip (through `PlayGate`) until most of it is on screen, so it doesn't start while
 * you're still reading the line over it, and shuts once it has mostly left: `SheetClip` then
 * pauses it, and rewinds it when it comes back, so every visit plays from the top (Dec 9 2026,
 * the user's ask). It loads ahead, about a screen away, so it can start at once.
 */
function PlayInView({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= START_AT) setOpen(true)
        else if (entry.intersectionRatio < LEAVE_AT) setOpen(false)
      },
      { threshold: [0, LEAVE_AT, START_AT, 1] },
    )
    const warm = new IntersectionObserver(
      ([entry]) => {
        const video = el.querySelector('video')
        if (!entry.isIntersecting || !video) return
        if (video.preload === 'none') video.preload = 'auto'
        warm.disconnect()
      },
      { rootMargin: '100% 0px' },
    )
    watch.observe(el)
    warm.observe(el)
    return () => {
      watch.disconnect()
      warm.disconnect()
    }
  }, [])
  return (
    <div ref={ref}>
      <PlayGate.Provider value={open}>{children}</PlayGate.Provider>
    </div>
  )
}
