import { useSyncExternalStore } from 'react'
import { color } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { HOME_STYLE, RAIL_SPINE } from '../layout'
import { getRoute, subscribeToRoute } from '../navigation'
import { pixelPath } from '../pixelFaces'
import { getTheme, setTheme, subscribeToTheme } from '../theme'

const SUN = [
  '.....X.....',
  '.X...X...X.',
  '..X.....X..',
  '....XXX....',
  '...XXXXX...',
  'XX.XXXXX.XX',
  '...XXXXX...',
  '....XXX....',
  '..X.....X..',
  '.X...X...X.',
  '.....X.....',
]

const MOON = [
  '...XXX',
  '..XXX.',
  '.XXX..',
  'XXXX..',
  'XXXX..',
  'XXXX..',
  '.XXX..',
  '..XXX.',
  '...XXX',
]

/** The rail's glyphs are 2px a square. */
const SQUARE = 2
/** The stroke left round the cut-out, on the same 2px grid as the glyphs. */
const FRAME = 2
const SEGMENT_W = 40
const SEGMENT_H = 36
/**
 * On a phone the switch sits in the header row (beside Contact, or beside Hi's
 * dropdown) as a side-by-side pair, 32 tall like the pills next to it, rather
 * than floating over the text column (Nov 30 2026).
 */
const INLINE_W = 36
const INLINE_H = 28
/** On the rail's labels: its rows pad 12 in from the spine. */
const DESKTOP_LEFT = RAIL_SPINE + 12
/**
 * Off home there's no rail, so the switch keeps to the window's corner, out in
 * the gutter beside the page's column rather than over its cards; square with
 * the bottom inset.
 */
const PAGE_LEFT = 24
const BOTTOM = 24

function Glyph({ rows, active, inline }: { rows: string[]; active: boolean; inline: boolean }) {
  const cols = rows[0].length
  return (
    <span
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: inline ? INLINE_W : SEGMENT_W,
        height: inline ? INLINE_H : SEGMENT_H,
      }}
    >
      <svg
        aria-hidden
        width={cols * SQUARE}
        height={rows.length * SQUARE}
        viewBox={`0 0 ${cols} ${rows.length}`}
        shapeRendering="crispEdges"
        style={{ display: 'block', color: active ? color.accent.default : color.text.inverse }}
      >
        <path d={pixelPath(rows)} fill="currentColor" />
      </svg>
    </span>
  )
}

/**
 * The light / dark switch, in the window's bottom left on every page, drawn
 * like the rail's tabs. It is one solid shape in the pill's fill with a cut-out
 * in the page's colour over the current mode, so the sun always sits on light
 * and the moon on dark, and the fill meets the cut-out in concave corners. (With
 * the cut-out over the mode that's off, the current mode read as switched off.)
 * The sun sits over the moon, and the cut-out slides up or down on a change (`.theme-toggle-*` in `index.css`). A
 * click anywhere flips it.
 *
 * On a phone the fixed one steps aside: a 44 × 76 box in the bottom left sat
 * over the text column, so `inline` renders it in the header row instead (the
 * project pages' `Header`, Hi's dropdown row), sun beside moon, the cut-out
 * sliding sideways.
 */
export default function ThemeToggle({ inline = false }: { inline?: boolean }) {
  const theme = useSyncExternalStore(subscribeToTheme, getTheme)
  const isMobile = useIsMobile()
  const route = useSyncExternalStore(subscribeToRoute, getRoute)
  // The scrolling home (`HOME_STYLE`) has no rail, so it takes the corner like every other page.
  const left = route === '/' && HOME_STYLE === 'tabs' ? DESKTOP_LEFT : PAGE_LEFT
  const next = theme === 'dark' ? 'light' : 'dark'
  // The floating one is desktop only; a phone shows the inline one in its header.
  if (isMobile !== inline) return null
  const segW = inline ? INLINE_W : SEGMENT_W
  const segH = inline ? INLINE_H : SEGMENT_H
  const hole = inline
    ? `translateX(${theme === 'dark' ? segW : 0}px)`
    : `translateY(${theme === 'dark' ? segH : 0}px)`

  return (
    <button
      type="button"
      className={inline ? 'theme-toggle hit-40' : 'theme-toggle'}
      // Kept clear by the home texture's follow blob.
      data-texture-avoid="self"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} mode`}
      style={{
        ...(inline
          ? { position: 'relative', flexShrink: 0 }
          : {
              position: 'fixed',
              left,
              bottom: BOTTOM,
              // Over the page's content, under the intro splash.
              zIndex: 900,
            }),
        display: 'flex',
        // Stacked on desktop, the sun over the moon; side by side in a phone's header.
        flexDirection: inline ? 'row' : 'column',
        padding: FRAME,
        border: 'none',
        // The rail tabs' corner and fill.
        borderRadius: 'var(--radius-md)',
        background: color.bg.cream,
        cursor: 'pointer',
      }}
    >
      <span
        aria-hidden
        className="theme-toggle-hole"
        style={{
          position: 'absolute',
          top: FRAME,
          left: FRAME,
          width: segW,
          height: segH,
          // Concentric with the frame's 8.
          borderRadius: 'var(--radius-sm)',
          background: color.bg.primary,
          transform: hole,
        }}
      />
      <Glyph rows={SUN} active={theme === 'light'} inline={inline} />
      <Glyph rows={MOON} active={theme === 'dark'} inline={inline} />
    </button>
  )
}
