import { glow } from '../../glow'
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getTheme, subscribeToTheme } from '../../theme'
import { chipById, type Chip } from '../../thinkingStates/chips'
import ThinkingChip from './ThinkingChip'

/**
 * Thinking States' home card (Nov 10 2026; the whole `ChipField` read as a busy
 * wall at card size): four chips, one per colour and family, large and live,
 * stepping left and right down the middle of the card, each its icon and label
 * with no pill (Nov 30 2026). Their icons line up on two edges, so the zigzag
 * reads as two columns. Laid out on a 172 × 140 design box, only a little larger
 * than the chips themselves, and scaled to fit the card with CSS `zoom`, so they
 * fill it (Nov 30 2026; a 300 × 200 box left them small on the square card). Each
 * canvas is told the zoom, so the pixels stay crisp.
 * Fills its positioned parent, on the page's opposite colour (`GROUND`): a dark card
 * in light mode, a cream one in dark. Unlike the project page's dark stages, its
 * labels take the page's own background colour (`.ts-on-theme`) and the chips take
 * vivid colours of their own hues for whichever card they're on.
 */

/**
 * Each chip, with a label where it takes another than its own (the helix reads
 * Analyzing) and its colour per card, the chip's own hue made vivid (Nov 30 2026;
 * the user found them dull). `onDark` is a near-neon version of each hue, fully
 * saturated and bright, for the dark card (light mode); `onLight` the hue's
 * saturated 500 / 600 step (600 for the teal and sky, which are light hues; 500 for
 * the violet and red) for the cream card (dark mode). Vibrancy over strict
 * contrast: the marks are decoration, and the labels carry the words. Compiling's
 * rain takes the violet, not its own green, so each chip is its own colour.
 */
const PICKS: { chip: Chip; label?: string; onDark: string; onLight: string }[] = [
  { chip: chipById('dna-helix')!, label: 'Analyzing', onDark: '#00e0c0', onLight: '#0d9488' },
  { chip: chipById('wave')!, onDark: '#2bb8ff', onLight: '#0284c7' },
  { chip: chipById('rain-bare4')!, onDark: '#a66bff', onLight: '#8b5cf6' },
  { chip: chipById('dna')!, onDark: '#ff5a5a', onLight: '#ef4444' },
]
/**
 * The chips' own footprint plus a little air: the widest row is "Reading docs",
 * stepped right, about 154 across, and the four rows with their gaps 118 tall.
 */
const DESIGN = { width: 172, height: 140 }
/**
 * A wide, short card (the home page's 3 / 1 small cards, Dec 2 2026) fits the chips
 * to its height, so the 140 box left them touching its top and bottom: there they
 * lay out in a taller box, drawing about 20% smaller with that much more air.
 */
const WIDE_HEIGHT = 176
/** Each chip's sideways step off the column's left edge, in design px. */
const STAGGER = 24
/**
 * The card's ground: the page's opposite colour, solid (`--color-bg-inverse`), so it
 * follows the theme: the dark ink in light mode, the cream in dark (Nov 30 2026, the
 * user's ask; a fixed deep green, a fixed midnight ink `#15123d`, then the text
 * colour at 24% and 16% came first the same day).
 */
const INVERSE = 'var(--color-bg-inverse)'
const GROUND = glow(`color-mix(in oklab, ${INVERSE} 78%, #14b8a6)`, INVERSE, `color-mix(in oklab, ${INVERSE} 88%, #8b5cf6)`, '100% 50%')

export default function ChipShowcase({ wide = false }: { wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(DESIGN)
  const theme = useSyncExternalStore(subscribeToTheme, getTheme)
  const designHeight = wide ? WIDE_HEIGHT : DESIGN.height
  const zoom = Math.max(0.1, Math.min(size.width / DESIGN.width, size.height / designHeight))

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={box} aria-hidden className="ts-on-theme" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', overflow: 'hidden', background: GROUND }}>
      <div style={{ zoom, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 18, paddingRight: STAGGER }}>
        {PICKS.map(({ chip, label, onDark, onLight }, i) => (
          <span key={chip.id} style={{ transform: `translateX(${i % 2 ? STAGGER : 0}px)` }}>
            <ThinkingChip chip={chip} label={label} color={theme === 'light' ? onDark : onLight} density={zoom} />
          </span>
        ))}
      </div>
    </div>
  )
}
