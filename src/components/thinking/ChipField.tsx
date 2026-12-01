import { useLayoutEffect, useRef, useState } from 'react'
import { CHIPS, type Chip } from '../../thinkingStates/chips'
import ThinkingChip from './ThinkingChip'

/**
 * A field of Thinking States' chips, live, running off both sides in staggered
 * rows on the project page's dark hero stage. Each chip is its icon and label
 * alone, no pill, so the gaps between them do the separating. Laid out at
 * `designWidth` and scaled as a whole with CSS `zoom` to its box, like D2
 * Conflux's collage, so a narrower `designWidth` draws the chips larger (Nov 30
 * 2026: 700 on a desktop, 340 on a phone, about 1.4× and 1× there). As many rows
 * as the box shows whole, up to seven, centred. Fills its positioned parent.
 */

/** At most this many rows, fewer when the box is too short to show them whole. */
const MAX_ROWS = 7
/** A chip's icon height, and the gap between rows, in design px. */
const ROW = 16
const ROW_GAP = 32
/** A chip is ~100 design px plus its 36 gap; each row runs past both edges. */
const PILL = 136

/**
 * One chip a label first, so the field doesn't repeat a word until it runs out
 * of them, stepping through the list (grid, dots, vector) so the families mix;
 * then every other chip.
 */
const ORDER: Chip[] = (() => {
  const seen = new Set<string>()
  const unique: Chip[] = []
  for (const chip of CHIPS) {
    if (seen.has(chip.label)) continue
    seen.add(chip.label)
    unique.push(chip)
  }
  // 7 visits every chip unless the count is a multiple of it.
  const step = unique.length % 7 === 0 ? 5 : 7
  const mixed = unique.map((_, i) => unique[(i * step) % unique.length])
  return [...mixed, ...CHIPS.filter((chip) => !unique.includes(chip))]
})()

/**
 * Under this box width (a phone) the field fades out at both sides, so the rows
 * running off the edges read as running on rather than as chips cut mid-word
 * (Nov 30 2026, the phone audit). A desktop's wider box keeps its hard edges.
 */
const FADE_UNDER = 600
const EDGE_FADE = 'linear-gradient(to right, transparent, #000 16%, #000 84%, transparent)'

/** Each row's sideways offset, as a share of the design width, so the rows stagger. */
const OFFSETS = [-0.22, -0.05, -0.31, -0.12, -0.27, -0.02, -0.18]

export default function ChipField({ designWidth = 600 }: { designWidth?: number }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: designWidth, height: 400 })
  const zoom = Math.max(1, size.width) / designWidth
  // The canvases are drawn for the zoom, rounded up to a quarter step so a resize
  // doesn't remount every chip on each pixel.
  const density = Math.ceil(zoom * 4) / 4
  const perRow = Math.ceil((designWidth * 1.35) / PILL)
  const rows = Math.max(1, Math.min(MAX_ROWS, Math.floor((size.height / zoom + ROW_GAP) / (ROW + ROW_GAP))))

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div
      ref={box}
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        ...(size.width < FADE_UNDER ? { maskImage: EDGE_FADE, WebkitMaskImage: EDGE_FADE } : {}),
      }}
    >
      <div
        style={{
          width: designWidth,
          // In design px: zoom scales it back to the box's height.
          height: size.height / zoom,
          zoom,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: ROW_GAP,
        }}
      >
        {Array.from({ length: rows }, (_, row) => (
          <div key={row} style={{ display: 'flex', gap: 36, marginLeft: OFFSETS[row] * designWidth, flexShrink: 0 }}>
            {Array.from({ length: perRow }, (_, i) => {
              const chip = ORDER[(row * perRow + i) % ORDER.length]
              return (
                <span key={i} style={{ flexShrink: 0 }}>
                  <ThinkingChip chip={chip} density={density} />
                </span>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
