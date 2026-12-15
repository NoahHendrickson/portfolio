import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useTexturePaused } from '../hooks/useTexturePaused'
import { LABEL, MARK } from '../introTimeline'
import {
  DEFAULT_SWATCHES,
  FACE_GLYPHS,
  GLYPH_SIZE,
  LEAF_FAMILIES,
  LEAF_GLYPHS,
  MARK_SLOT,
  resolveSlot,
  SHAPE_GLYPHS,
  THIN_FACE_GLYPHS,
  type Glyph,
  type Swatch,
} from '../pixelTexture'
import { LANDING_SETTINGS } from '../textureSettings'

/*
  The pixel texture's canvas (Nov 11 2026), and `HomeTexture`, which puts it
  on the home page; the controls that tune it live in `TexturePlayground`
  (dev only). It's the ASCII-art texture from a couple of identity
  references (a shape built from a grid of character tiles, the characters
  cycling), with the rail's pixel faces and the logo's single leaves standing
  in for the characters.

  One canvas. A cell is 20 glyph units: an 18-unit tile, the 16-unit glyph
  inside it. A unit is a whole number of device pixels, so every square lands
  crisp. Each glyph is pre-drawn once per colour as a sprite; a frame redraws
  only the cells that changed.
*/

export type Shape = 'circle' | 'mark' | 'edge'
/** The glyph sets a texture draws from; any mix of them, never none. */
export type GlyphSet = 'faces' | 'leaves' | 'shapes'
export type Palette = 'mono' | 'leaf'
export type Size = 'S' | 'M' | 'L'
export type Speed = 'slow' | 'normal' | 'fast'
/**
 * How the shape's cells mix their treatments. `tiles` is every cell a tile;
 * `scatter` rolls each cell on its own (and re-rolls some as they change);
 * `patches` gives each region one treatment and colour, the way the
 * references block a section out in solid squares beside one of bare marks;
 * `density` ranks them by how much of the cell they cover, like an ASCII ramp:
 * solid where the light is brightest, then tiles, frames, bare glyphs;
 * `bare` is every cell a bare glyph, no squares.
 */
export type Mix = 'tiles' | 'scatter' | 'patches' | 'density' | 'bare'
export type Outline = 'tile' | 'ink'
/** `thin` the faces redrawn in the leaves' 1-unit lines; `bold` the rail's 2-unit faces. */
export type FaceWeight = 'thin' | 'bold'

const CELL_UNITS = 20
/** CSS px per glyph unit, before rounding to device pixels. */
const UNIT: Record<Size, number> = { S: 1, M: 1.5, L: 2 }
const SPEED: Record<Speed, number> = { slow: 0.4, normal: 1, fast: 2.2 }
/**
 * A fitted grid (the logo) always fills the same room; its size is how many
 * cells each of the mark's squares is cut into, a side — L one, M 2 × 2,
 * S 3 × 3 — so the leaf holds its size and only its grain changes.
 */
const FIT_GRAIN: Record<Size, number> = { S: 3, M: 2, L: 1 }
/** The background field's glyphs, as a share of the text colour. */
const FAINT = 0.09
/**
 * The ripple: a `ring` grows from a point, a `sweep` is a straight band moving
 * away from a side (from the centre, out both ways). `RIPPLE_FROM` is where
 * either starts.
 */
export type RippleKind = 'off' | 'ring' | 'sweep'
export type RippleFrom = 'centre' | 'top' | 'bottom' | 'left' | 'right' | 'bottom-left'
/** How far a cell is from where the ripple starts, in cells. */
function rippleDistance(kind: RippleKind, from: RippleFrom, x: number, y: number, cols: number, rows: number) {
  const right = cols - 1
  const bottom = rows - 1
  if (kind === 'sweep') {
    if (from === 'left') return x
    if (from === 'right') return right - x
    if (from === 'top') return y
    if (from === 'bottom') return bottom - y
    if (from === 'bottom-left') return (x + bottom - y) / Math.SQRT2
    return Math.abs(x - right / 2)
  }
  const [ox, oy] =
    from === 'left'
      ? [0, bottom / 2]
      : from === 'right'
        ? [right, bottom / 2]
        : from === 'top'
          ? [right / 2, 0]
          : from === 'bottom'
            ? [right / 2, bottom]
            : from === 'bottom-left'
              ? [0, bottom]
              : [right / 2, bottom / 2]
  return Math.hypot(x - ox, y - oy)
}

/**
 * The faint background glyphs: `full` fills every cell outside the shape,
 * `near` keeps only the rows next to it (`NEAR_ROWS`, at the grain), fading
 * out row by row, and `none` leaves the ground bare.
 */
export type Field = 'full' | 'near' | 'none'
const NEAR_ROWS = 2
/** The outermost near row's strength, as a share of the first's. */
const NEAR_FADE = 0.45

/** The field under the ripple's front. */
const FAINT_LIT = 0.4
/** How thick the ripple's front is, in cells. */
const BAND = 1.2
/** Lit-side light for the circle's shading: up and to the left, towards the viewer. */
const LIGHT = (() => {
  const v = [-0.45, -0.55, 0.7]
  const n = Math.hypot(...v)
  return v.map((x) => x / n)
})()
/** The circle's tile tones, darkest to lightest, as a mix from the ground to the text colour. */
const TONES = [0.32, 0.5, 0.72, 1]
const ACCENTS = 3

/*
  Streaks and flow, studied off the Softcrow recording (Nov 11 2026). A
  streak is a run of cells along one row that collapses into thin bars — a
  third of a cell tall, one per cell with the tiles' gaps between, in mixed
  colours — and slides left to right, the cells it leaves coming back with
  new glyphs. Flow drifts the patch seeds, so the regions of colour and
  treatment ooze and reshape instead of holding still.
*/
/** Most streaks running at once, and the gap between new ones (ms, at normal speed). */
const STREAK_MAX = 5
const STREAK_GAP: [number, number] = [220, 900]
/** A streak's length and speed, in cells and cells a second. */
const STREAK_LEN: [number, number] = [3, 11]
const STREAK_SPEED: [number, number] = [14, 32]
/** A bar's height as a share of the cell. */
const STREAK_BAR = 0.3
/** Chance a cell in a streak takes a colour of its own rather than the streak's. */
const STREAK_MIX = 0.3
/** Patch seeds' drift (cells a second) and how often the regions are re-read (ms). */
const FLOW_SPEED: [number, number] = [0.5, 1.4]
const FLOW_STEP_MS = 140

/**
 * The Edge shape's line, traced off a sketch (Nov 11 2026): a wavering edge
 * that comes in from the top, bellies out, doubles back on itself under the
 * middle and leaves off the bottom, with everything left of it filled — the
 * shape running off the canvas's top, bottom and left. Points are shares of
 * the sketch's frame, `[x, y]`, top to bottom, smoothed by a Catmull-Rom
 * spline. The doubling back means it isn't a function of `y`, so the fill is
 * a polygon, rasterised to the grid.
 */
const EDGE_LINE: [number, number][] = [
  [0.128, 0],
  [0.162, 0.042],
  [0.239, 0.117],
  [0.265, 0.214],
  [0.293, 0.291],
  [0.32, 0.342],
  [0.309, 0.379],
  [0.239, 0.434],
  [0.151, 0.493],
  [0.128, 0.575],
  [0.132, 0.601],
  [0.159, 0.628],
  [0.244, 0.646],
  [0.379, 0.624],
  [0.441, 0.623],
  [0.453, 0.657],
  [0.379, 0.745],
  [0.355, 0.819],
  [0.356, 0.884],
  [0.389, 0.914],
  [0.462, 0.956],
  [0.524, 0.986],
  [0.534, 1],
]
/** How far the sketch's x runs per row: 1 is its own square frame; the canvas is wider, so the line stretches a little to use it. */
const EDGE_STRETCH = 1.4
/** The sway's pace; its reach is the line's (`SWAY_REACH`). */
const SWAY_PACE = 0.00035
/**
 * Taper eases the line back to its side over the grid's last rows (a
 * smoothstep on its reach), so the shape slopes away at the foot instead of
 * being cut off by the grid's bottom row. `short` touches only the last 12%,
 * keeping the line's own shape above it; `long`, a third, reaches up into
 * the line's lower bulge and reshapes it (tried first for the landing page
 * and backed out, Nov 11 2026).
 */
export type Taper = 'off' | 'short' | 'long'
const TAPER_SHARE: Record<Taper, number> = { off: 0, short: 0.12, long: 0.35 }

/**
 * The "no3y" wordmark drawn into the grid (`wordmark`, Nov 11 2026): the
 * intro's `LABEL`, each of its blocks `WORDMARK_BLOCK` cells square (the larger
 * past `WORDMARK_BIG_COLS` columns), its foot `WORDMARK_FOOT` rows off the
 * grid's bottom (clear of the scroll hint), and its right end reaching
 * `WORDMARK_REACH` of the way into the Edge's frame, so the `y`'s arm runs
 * into the shape. The field's fade (`EDGE_FADE`) spares it and the cells
 * round it, out to `WORDMARK_HALO`.
 */
const WORDMARK_BLOCK = { small: 3, big: 4 }
const WORDMARK_BIG_COLS = 100
const WORDMARK_FOOT = 4
const WORDMARK_REACH = 0.45
const WORDMARK_HALO = 5
/**
 * The follow blob (`follow`, Nov 11 2026, prototype B on Hi): a blob of the
 * texture that trails the pointer and sheds droplets of it. Sizes in cells,
 * times in ms. The head eases after the pointer (`FOLLOW_EASE`, a rate a
 * second); `FOLLOW_SATELLITES` balls circle it so its outline keeps changing;
 * a droplet drops every `DROP_EVERY` cells it travels, and now and then while
 * it sits still, each drifting off and shrinking away. The shape is re-read
 * every `FOLLOW_STEP_MS`.
 */
const FOLLOW_RADIUS = 6.2
const FOLLOW_EASE = 7
/**
 * The satellites: `[orbit x, orbit y, pace, size]` — each on its own
 * stretched orbit at its own pace (signed for direction), so the lobes they
 * push out never line up and the outline never settles round. Their sizes
 * pulse a fifth either way.
 */
const FOLLOW_SATELLITES: [number, number, number, number][] = [
  [3.9, 2.2, 0.0011, 3.2],
  [2.5, 4.2, -0.0008, 2.8],
  [4.8, 2.9, 0.0006, 2.4],
  [3.2, 3.4, -0.0014, 2.1],
]
/** The space the blob is read from wobbles this far (cells), slowly, so its edge wanders like an amoeba's. */
const FOLLOW_WARP = 1.6
/**
 * Content the blob keeps off (`avoid`): it fades out within `AVOID_SOFT`
 * cells of a line of text or a button, `AVOID_PAD` short of it, so it stops
 * in a soft edge round the copy. The faint field glyphs fade there too.
 */
const AVOID_PAD = 0.6
const AVOID_SOFT = 3
/**
 * How far off content the blob's head settles when the pointer is over it:
 * just past the soft edge, so the blob presses against the content and slides
 * along it rather than fading away.
 */
const AVOID_SETTLE = AVOID_PAD + AVOID_SOFT + 0.5
/** How often the content to keep off is re-read, scrolls aside (ms). */
const AVOID_READ_MS = 250
const FOLLOW_STEP_MS = 40
const DROP_EVERY = 1.1
const DROP_MAX = 40
const DROP_LIFE: [number, number] = [900, 1700]
const SHED_GAP: [number, number] = [320, 700]
/**
 * The pointer trail (`trail`): the pointer clears a hole in the texture,
 * `TRAIL_REACH` cells round it (times the grain), ringed by a cell of the
 * accent (`TRAIL_RIM`), something the texture never does on its own, so the
 * pointer reads against the motion. Once the pointer moves on, each cell comes
 * back with a new glyph after `TRAIL_MS` plus up to `TRAIL_SCATTER`, so the
 * hole fills in a cell at a time.
 */
const TRAIL_MS = 350
const TRAIL_SCATTER = 700
const TRAIL_REACH = 2.4
const TRAIL_RIM = 1
/** Pausing scatters every cell away from the pointer, each fading over this long (ms). */
const DISPERSE_LIFE: [number, number] = [700, 1300]

/** Rows kept clear above and below the upright wordmark, at least. */
const UPRIGHT_MARGIN = 1
/** The share of the Edge's frame, from its far side, the texture fades in over. */
const EDGE_FADE = 0.12

/** How often the swaying line is re-rasterised; it moves a cell at a time anyway. */
const SWAY_STEP_MS = 110

/**
 * A second line for the landing page's tall, narrow box (Nov 11 2026): the
 * sketch's own top only reaches 13–30% across, which in that box read as a
 * near-straight sliver. This one starts well out, throws a big lobe, notches
 * in sharply, swells again, cuts a deep inlet and runs out along a shelf before
 * settling. Shares of the box: `x` is the reach from the side, `y` down. The
 * top lobe was rounded off and the second drawn back (0.76 to 0.6) the same
 * day, both having read as spiky peaks.
 */
const LANDING_LINE: [number, number][] = [
  [0.62, 0],
  [0.78, 0.05],
  [0.85, 0.1],
  [0.8, 0.145],
  [0.62, 0.185],
  [0.45, 0.22],
  [0.42, 0.26],
  [0.52, 0.3],
  [0.6, 0.34],
  [0.58, 0.38],
  [0.48, 0.43],
  [0.3, 0.47],
  [0.24, 0.53],
  [0.34, 0.57],
  [0.6, 0.6],
  [0.72, 0.62],
  [0.74, 0.66],
  [0.56, 0.72],
  [0.46, 0.79],
  [0.5, 0.86],
  [0.62, 0.92],
  [0.7, 1],
]

/**
 * A gentle line, the scrolling home's for a day (Dec 6 2026) and now the playground's alone: two soft swells, the lower
 * a little fuller, with no notch or inlet, in a narrow strip down the window's
 * right side.
 */
const WAVE_LINE: [number, number][] = [
  [0.48, 0],
  [0.62, 0.08],
  [0.7, 0.16],
  [0.64, 0.25],
  [0.48, 0.34],
  [0.4, 0.42],
  [0.48, 0.51],
  [0.68, 0.6],
  [0.8, 0.69],
  [0.72, 0.78],
  [0.54, 0.87],
  [0.46, 0.94],
  [0.48, 1],
]

export type EdgeLine = 'sketch' | 'landing' | 'wave'
/** How far each line sways, in cells: the wave, having less shape of its own, moves more. */
const SWAY_REACH: Record<EdgeLine, number> = { sketch: 1.1, landing: 1.1, wave: 1.8 }

/** A line's points sampled along a Catmull-Rom spline, in its own shares. */
function sampleLine(p: [number, number][]): [number, number][] {
  const out: [number, number][] = []
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)]
    const p1 = p[i]
    const p2 = p[i + 1]
    const p3 = p[Math.min(p.length - 1, i + 2)]
    for (let step = 0; step < 8; step++) {
      const t = step / 8
      const t2 = t * t
      const t3 = t2 * t
      const at = (k: 0 | 1) =>
        0.5 *
        (2 * p1[k] +
          (-p0[k] + p2[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
          (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)
      out.push([at(0), at(1)])
    }
  }
  out.push(p[p.length - 1])
  return out
}

const EDGE_SAMPLES: Record<EdgeLine, [number, number][]> = {
  sketch: sampleLine(EDGE_LINE),
  landing: sampleLine(LANDING_LINE),
  wave: sampleLine(WAVE_LINE),
}
const SCATTER: [Kind, number][] = [
  ['tile', 0.42],
  ['ink', 0.32],
  ['solid', 0.12],
  ['frame', 0.14],
]
/** Dealt round the patch seeds in turn, so every treatment shows up. */
const PATCH_KINDS: Kind[] = ['tile', 'ink', 'solid', 'frame', 'ink', 'tile']
/**
 * Patch size: grid cells per patch seed, so the count follows the grid's area
 * (11 seeds over the whole grid, the first version, read as a few big blocks).
 */
export type PatchSize = 'S' | 'M' | 'L'
const CELLS_PER_PATCH: Record<PatchSize, number> = { S: 12, M: 26, L: 60 }
/**
 * How patches bleed into each other: `reach` is how far either side of a
 * border (cells) a cell may take the neighbouring patch, more likely the
 * nearer the border; `warp` bends the borders off Voronoi's straight lines.
 */
export type Bleed = 'none' | 'some' | 'lots'
const BLEED: Record<Bleed, { reach: number; warp: number }> = {
  none: { reach: 0, warp: 0 },
  some: { reach: 2, warp: 1.4 },
  lots: { reach: 4, warp: 2.6 },
}

function weighted(table: [Kind, number][]) {
  let r = Math.random()
  for (const [kind, weight] of table) {
    r -= weight
    if (r <= 0) return kind
  }
  return table[0][0]
}

/**
 * `field` the faint background glyph; inside the shape, `tile` a filled square
 * with the glyph cut into it, `ink` the glyph alone in the cell's colour,
 * `solid` the square with no glyph, `frame` an outlined square round the glyph.
 */
type Kind = 'field' | 'tile' | 'ink' | 'solid' | 'frame'
type Cell = {
  x: number
  y: number
  kind: Kind
  /** Its colour when it has no leaf slot (the field, the outline, Mono). */
  color: string
  /** Its leaf colour slot (`resolveSlot`), or -1. */
  slot: number
  /** Whether a change may roll the cell a new treatment (`scatter`). */
  reroll: boolean
  /** Its light level (0–3), so a new treatment can be recoloured to match. */
  level: number
  /** Index into the active glyph list, or -1 for a blank tile. */
  glyph: number
  next: number
  /** Distance from where the ripple starts, in cells. */
  d: number
  ripple: number
  /** Under the ripple's front, drawn brighter. */
  lit: boolean
  /** Under the pointer's trail: 1 cleared, 2 on the hole's accent rim. */
  warm: 0 | 1 | 2
  touched: number
  /** How many cells out from the shape (0 inside it), for a `near` field. */
  near: number
  /** On the shape's rim, where a cell may break up into a bare glyph. */
  rim: boolean
  /** The patch seed it belongs to, so flow knows when that changes. */
  seed: number
  /** A streak's bar over the cell: a leaf slot, or a literal colour under Mono. */
  dash: { slot: number; color: string } | null
}

const rand = (min: number, max: number) => min + Math.random() * (max - min)

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.trim().replace('#', '')
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h.slice(0, 6)
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** `#rrggbb` or `rgb(r, g, b)` to its channels. */
function channels(colour: string): [number, number, number] {
  if (colour.startsWith('#')) return hexToRgb(colour)
  const [r = 0, g = 0, b = 0] = colour.match(/\d+(\.\d+)?/g)?.map(Number) ?? []
  return [r, g, b]
}

/** How long a pause takes to drain the colour out, or a play to bring it back (ms). */
const GREY_FADE_MS = 520

/** Blends two colours, each `#rrggbb` or `rgb(r, g, b)` (a grey from `shade` is the latter). */
function mix(a: string, b: string, t: number) {
  const [ar, ag, ab] = channels(a)
  const [br, bg, bb] = channels(b)
  const c = (x: number, y: number) => Math.round(x + (y - x) * t)
  return `rgb(${c(ar, br)}, ${c(ag, bg)}, ${c(ab, bb)})`
}

/** Resolves a token to `#rrggbb` through a 2D context, whatever form the stylesheet wrote it in. */
function resolveColor(probe: HTMLElement, name: string, fallback: string) {
  const raw = getComputedStyle(probe).getPropertyValue(name).trim()
  const ctx = document.createElement('canvas').getContext('2d')
  if (!raw || !ctx) return fallback
  ctx.fillStyle = fallback
  ctx.fillStyle = raw
  const out = ctx.fillStyle
  return out.startsWith('#') ? out : fallback
}

function useThemeVersion() {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const observer = new MutationObserver(() => setVersion((v) => v + 1))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])
  return version
}

type TextureProps = {
  shape: Shape
  glyphs: GlyphSet[]
  palette: Palette
  mixMode: Mix
  speed: Speed
  ripple: RippleKind
  rippleFrom?: RippleFrom
  label: string
  /** A fixed glyph unit, the grid then running as many cells as fit; or, with `fit`, how finely the grid is cut (`FIT_GRAIN`). */
  size?: Size
  /** Or a square grid this many cells across (times the grain), filling the width and the window. */
  fit?: number
  /** Literal ground and text colours, painted under the canvas, in place of the page's. */
  colors?: { ground: string; text: string }
  /** The logo's outline: filled tiles, or bare glyphs. */
  outline?: Outline
  /** Rounds the canvas's corners (with `colors`, where it is a card). */
  radius?: number
  faceWeight?: FaceWeight
  /** The leaf colours (under the Leaf palette), by slot. */
  swatches?: Swatch[]
  /** The Edge shape's line drifts side to side. */
  sway?: boolean
  /** Rows of cells collapse into bars that slide left to right. */
  streaks?: boolean
  /** The patch regions drift and reshape. */
  flow?: boolean
  patchSize?: PatchSize
  bleed?: Bleed
  /** Flips the Edge to come in from the right, its streaks running right to left. */
  mirror?: boolean
  /**
   * Sizes the grid off its wrapper's own width and height (which the caller
   * sets) rather than the window's, and seats it in the wrapper's top corner
   * on the shape's side.
   */
  fill?: boolean
  /** Extra styles for the wrapper (a placement, a mask). */
  wrapStyle?: CSSProperties
  field?: Field
  /** The Edge slopes away to its side at the foot (`TAPER_SHARE`). */
  taper?: Taper
  /** Which line the Edge follows. */
  edgeLine?: EdgeLine
  /** Holds the texture still where it is (and stops the pointer stirring it), without rebuilding it. */
  paused?: boolean
  /**
   * The Edge's frame width (CSS px) for a box this wide and tall, when the line should
   * span less than the whole box; it's measured from the shape's side, and
   * the cells past its far side fade out (`EDGE_FADE`). Keep the function's
   * identity stable (module scope), since a new one rebuilds the grid.
   */
  edgeWidth?: (boxWidth: number, boxHeight: number) => number
  /**
   * Draws the "no3y" wordmark into the grid: `foot` along the grid's foot, its
   * right end running into the Edge (`WORDMARK_*`); `upright` turned a
   * quarter anticlockwise (read bottom to top, the `n` at the foot), as tall as
   * the grid allows and centred across it, on its own — the Edge's line is
   * left out.
   */
  wordmark?: false | 'foot' | 'upright'
  /**
   * A blob of the texture follows the pointer, shedding droplets, in place of
   * the Edge's line (`FOLLOW_*`). Pausing scatters it away from the pointer
   * rather than greying it, and playing again grows it back under the pointer.
   */
  follow?: boolean
  /**
   * A selector for content the follow blob keeps off. A match marked
   * `data-texture-avoid="text"` is read line by line (its text's line boxes),
   * `"links"` link by link (the project cards), `"buttons"` button by button
   * (the rail's tabs), `"self"` by its own box, and any other match by its
   * row's boxes (a row of buttons; lone wrappers are stepped through). They
   * are re-read on any scroll, since content scrolling past a canvas that
   * holds still moves them.
   */
  avoid?: string
  /** Seats the upright wordmark this far (CSS px) in from the shape's side, rather than centred. */
  wordmarkInset?: number
  /** The pointer clears a hole with an accent rim that fills back in (`TRAIL_*`), in place of the stir. */
  trail?: boolean
}

export function TextureCanvas({
  shape,
  glyphs,
  palette,
  mixMode,
  speed,
  ripple,
  rippleFrom = 'centre',
  label,
  size = 'M',
  fit,
  colors,
  outline = 'ink',
  radius: cornerRadius,
  faceWeight = 'thin',
  swatches = DEFAULT_SWATCHES,
  sway = true,
  streaks = true,
  flow = true,
  patchSize = 'M',
  bleed = 'some',
  mirror = false,
  fill = false,
  wrapStyle,
  field = 'near',
  taper = 'off',
  edgeLine = 'sketch',
  paused = false,
  edgeWidth: edgeWidthFor,
  wordmark = false,
  follow = false,
  avoid,
  wordmarkInset,
  trail = false,
}: TextureProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  // The swatches repaint the cells in place rather than rebuild the grid, so
  // dragging a colour picker doesn't reshuffle the texture under it.
  const swatchesRef = useRef(swatches)
  const repaintRef = useRef<(() => void) | null>(null)
  // Idles while off screen (the home page scrolls it away under the projects),
  // and while paused — read through a ref, so pausing holds the frame as it is.
  const visibleRef = useRef(true)
  const pausedRef = useRef(paused)
  // Paused, the texture also goes grey (like the button that paused it):
  // `greyRef` is read at draw time, and a change cross-fades by laying a copy
  // of the frame as it was over a repaint and fading the copy out.
  const greyRef = useRef(paused)
  const fadeRef = useRef<HTMLCanvasElement | null>(null)
  // The follow blob scatters and regrows instead (set by the build effect).
  const disperseRef = useRef<(() => void) | null>(null)
  const reformRef = useRef<(() => void) | null>(null)
  // Restarts the rAF loop after idling off-screen or while paused.
  const wakeRef = useRef<(() => void) | null>(null)
  useEffect(() => {
    pausedRef.current = paused
    if (follow) {
      // The blob scatters; a wordmark stays and eases to grey (`greyAmount`).
      greyRef.current = paused
      if (paused) disperseRef.current?.()
      else reformRef.current?.()
      wakeRef.current?.()
      return
    }
    if (!paused) wakeRef.current?.()
    if (greyRef.current === paused) return
    greyRef.current = paused
    const canvas = canvasRef.current
    const fade = fadeRef.current
    const repaint = repaintRef.current
    if (!canvas || !fade || !repaint) return
    fade.width = canvas.width
    fade.height = canvas.height
    fade.getContext('2d')?.drawImage(canvas, 0, 0)
    fade.style.transition = 'none'
    fade.style.opacity = '1'
    repaint()
    const frame = requestAnimationFrame(() => {
      fade.style.transition = `opacity ${GREY_FADE_MS}ms ease`
      fade.style.opacity = '0'
    })
    return () => cancelAnimationFrame(frame)
  }, [paused, follow])
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const observer = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting
      if (entry.isIntersecting) wakeRef.current?.()
    })
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    swatchesRef.current = swatches
    repaintRef.current?.()
  }, [swatches])
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const themeVersion = useThemeVersion()
  const [box, setBox] = useState({ width: 0, height: 0 })

  // The grid follows the panel's width and the window's height: from its own
  // top for the playground, which opens on screen, and the whole window for a
  // fitted grid further down.
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const measure = () => {
      const width = wrap.clientWidth
      const height = fill
        ? wrap.clientHeight
        : fit
          ? Math.max(320, window.innerHeight - 120)
          : Math.max(320, Math.round(window.innerHeight - wrap.getBoundingClientRect().top - 80))
      setBox((prev) => (prev.width === width && prev.height === height ? prev : { width, height }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(wrap)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [fit, fill])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || box.width === 0) return

    const dpr = window.devicePixelRatio || 1
    // A fitted grid's cell is whatever whole number of device pixels fills the
    // room, so its glyph unit is the largest whole one that fits inside it.
    const grain = fit ? FIT_GRAIN[size] : 1
    const fitted = fit ? fit * grain : 0
    const cell = fit
      ? Math.max(6, Math.floor((Math.min(box.width, box.height) * dpr) / fitted))
      : CELL_UNITS * Math.max(1, Math.round(UNIT[size] * dpr))
    const u = Math.max(1, Math.floor(cell / CELL_UNITS))
    // The glyph sits centred in the cell; the tile is inset half as far.
    const glyphOff = Math.floor((cell - GLYPH_SIZE * u) / 2)
    const inset = Math.max(1, Math.floor(glyphOff / 2))
    // On a 1x screen the finest grain can cut a cell smaller than a glyph's 16
    // pixels; there the glyph is scaled down to fit inside the tile instead.
    const squeezed = glyphOff < 1
    const glyphAt = (spr: HTMLCanvasElement, px: number, py: number) =>
      squeezed
        ? ctx.drawImage(spr, px + 1, py + 1, cell - 2, cell - 2)
        : ctx.drawImage(spr, px + glyphOff, py + glyphOff)
    const cols = fit ? fitted : Math.max(8, Math.floor((box.width * dpr) / cell))
    const maxRows = Math.max(8, Math.floor((box.height * dpr) / cell))
    // The edge takes the whole box: it runs off the sides rather than sitting in a square.
    const rows = fit
      ? fitted
      : shape === 'mark'
        ? Math.min(maxRows, Math.max(MARK.length + 4, Math.min(cols, maxRows)))
        : shape === 'edge'
          ? maxRows
          : Math.min(cols, maxRows)
    canvas.width = cols * cell
    canvas.height = rows * cell
    canvas.style.width = `${(cols * cell) / dpr}px`
    canvas.style.height = `${(rows * cell) / dpr}px`

    const ground = colors?.ground ?? resolveColor(canvas, '--color-bg-primary', '#171615')
    const text = colors?.text ?? resolveColor(canvas, '--color-text-primary', '#ecede6')
    const accent = resolveColor(canvas, '--color-orange', '#f95b1c')

    // Each set on takes an equal share of the cells, whatever its size, so
    // the shapes' nineteen don't swamp the five faces.
    const faces = faceWeight === 'thin' ? THIN_FACE_GLYPHS : FACE_GLYPHS
    const groups: Glyph[][] = (['faces', 'leaves', 'shapes'] as const)
      .filter((id) => glyphs.includes(id))
      .map((id) => (id === 'faces' ? faces : id === 'leaves' ? LEAF_GLYPHS : SHAPE_GLYPHS))
    if (groups.length === 0) groups.push(faces)
    const set: Glyph[] = groups.flat()
    const starts = groups.map((_, i) => groups.slice(0, i).reduce((n, group) => n + group.length, 0))
    const pick = (not = -1) => {
      if (set.length < 2) return 0
      let g = not
      while (g === not) {
        const i = Math.floor(Math.random() * groups.length)
        g = starts[i] + Math.floor(Math.random() * groups[i].length)
      }
      return g
    }

    // One sprite per glyph and colour, drawn at device pixels.
    const sprites = new Map<string, HTMLCanvasElement>()
    const sprite = (g: number, ink: string) => {
      const key = `${g}|${ink}`
      let s = sprites.get(key)
      if (!s) {
        s = document.createElement('canvas')
        s.width = s.height = GLYPH_SIZE * u
        const sctx = s.getContext('2d')!
        sctx.fillStyle = ink
        for (const [x, y, w, h] of set[g].rects) sctx.fillRect(x * u, y * u, w * u, h * u)
        sprites.set(key, s)
      }
      return s
    }

    // Patches: each cell takes the nearest of a few scattered seeds' leaf
    // colour (and, under `patches`, its treatment).
    // Under flow they drift (in cells a second, so a finer grain drifts as
    // fast on screen), bouncing off a margin round the grid.
    const seedCount = Math.max(6, Math.min(180, Math.round((cols * rows) / (CELLS_PER_PATCH[patchSize] * grain * grain))))
    const seeds = Array.from({ length: seedCount }, (_, i) => {
      const angle = rand(0, Math.PI * 2)
      const pace = rand(...FLOW_SPEED) * grain
      return {
        x: rand(0, cols),
        y: rand(0, rows),
        vx: Math.cos(angle) * pace,
        vy: Math.sin(angle) * pace,
        // Dealt in turn while there are few, so each colour and treatment shows
        // up; at random past that, so they don't pair off the same way every time.
        family: i < LEAF_FAMILIES.length ? i : Math.floor(Math.random() * LEAF_FAMILIES.length),
        kind: i < PATCH_KINDS.length ? PATCH_KINDS[i] : PATCH_KINDS[Math.floor(Math.random() * PATCH_KINDS.length)],
      }
    })
    // The borders: warped by a few slow waves (fixed per build, so flow moves
    // the seeds, not the wobble), and dithered within `reach` of a border by
    // each cell's own fixed chance, so a border holds still between steps.
    // Precompute each cell's warped coordinates once so flow never recomputes trig.
    const { reach, warp } = BLEED[bleed]
    const total = cols * rows
    const phase = Array.from({ length: 4 }, () => rand(0, Math.PI * 2))
    const jitter = Float32Array.from({ length: total }, () => Math.random())
    const warpX = new Float32Array(total)
    const warpY = new Float32Array(total)
    const wAmp = warp * grain
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x
        warpX[idx] =
          x + wAmp * (Math.sin((y * 0.31) / grain + phase[0]) + 0.5 * Math.sin(((y * 0.73 + x * 0.21) / grain) + phase[1]))
        warpY[idx] =
          y + wAmp * (Math.sin((x * 0.29) / grain + phase[2]) + 0.5 * Math.sin(((x * 0.67 - y * 0.19) / grain) + phase[3]))
      }
    }
    const seedX = new Float32Array(seedCount)
    const seedY = new Float32Array(seedCount)
    for (let i = 0; i < seedCount; i++) {
      seedX[i] = seeds[i].x
      seedY[i] = seeds[i].y
    }
    const span = reach * grain
    const seedIndexAt = (x: number, y: number) => {
      const idx = y * cols + x
      const wx = warpX[idx]
      const wy = warpY[idx]
      let first = 0
      let second = 0
      let d1 = Infinity
      let d2 = Infinity
      for (let i = 0; i < seedCount; i++) {
        const dx = seedX[i] - wx
        const dy = seedY[i] - wy
        const d = dx * dx + dy * dy
        if (d < d1) {
          d2 = d1
          second = first
          d1 = d
          first = i
        } else if (d < d2) {
          d2 = d
          second = i
        }
      }
      if (reach > 0) {
        const gap = Math.sqrt(d2) - Math.sqrt(d1)
        if (gap < span && (jitter[idx] ?? 1) < 0.5 * (1 - gap / span)) return second
      }
      return first
    }
    const seedAt = (x: number, y: number) => seeds[seedIndexAt(x, y)]

    /** A treatment for a cell inside the shape, at light `level` (0–3); `rim` cells may break up into bare glyphs. */
    const treat = (x: number, y: number, level: number, rim: boolean): Kind => {
      // A bare glyph would leave holes in the wordmark's letters.
      if (word?.[y * cols + x]) {
        const kind = treatShape(x, y, level, false)
        return kind === 'ink' ? 'tile' : kind
      }
      return treatShape(x, y, level, rim)
    }
    const treatShape = (x: number, y: number, level: number, rim: boolean): Kind => {
      if (rim && Math.random() < 0.45) return 'ink'
      if (mixMode === 'scatter') return weighted(SCATTER)
      if (mixMode === 'patches') return seedAt(x, y).kind
      if (mixMode === 'bare') return 'ink'
      if (mixMode === 'density')
        return level >= 3 ? (Math.random() < 0.4 ? 'solid' : 'tile') : level === 2 ? 'tile' : level === 1 ? 'frame' : 'ink'
      return 'tile'
    }
    /**
     * A cell's paint at `level`: a tone under Mono, a leaf colour slot under
     * Leaf. A bare glyph or frame never drops to the dimmest tones, or it
     * vanishes on the ground.
     */
    const paintAt = (x: number, y: number, level: number, kind: Kind) => {
      const l = kind === 'ink' || kind === 'frame' ? Math.max(level, 2) : level
      return palette === 'mono'
        ? { color: mix(ground, text, TONES[l]), slot: -1 }
        : { color: text, slot: seedAt(x, y).family * 2 + (l >= 2 ? 1 : 0) }
    }

    const cx = (cols - 1) / 2
    const cy = (rows - 1) / 2
    const radius = Math.min(cols, rows) / 2 - 1.5
    const markX = Math.floor((cols - MARK.length * grain) / 2)
    const markY = Math.floor((rows - MARK.length * grain) / 2)
    const now0 = performance.now()
    const blank = (kind: Kind) => kind === 'tile' && Math.random() < 0.06

    // The Edge: the line in cell coordinates, nudged sideways by `phase`, the
    // area left of it filled on a grid-sized canvas (a cell is in when its
    // pixel is mostly covered), and each cell's distance to the line for its
    // light level — brightest along the edge, darkening inwards.
    // A box the caller sized (`fill`) is the line's own frame, its full width;
    // elsewhere the line keeps near the sketch's proportions.
    const edgeWidth = edgeWidthFor
      ? Math.min(cols, Math.max(1, (edgeWidthFor(box.width, box.height) * dpr) / cell))
      : fill
        ? cols
        : Math.min(cols, rows * EDGE_STRETCH)

    // The wordmark: a fixed set of cells that are always in the shape, laid
    // into the Edge's mask below. `wordEdge` marks its outline cells, which
    // take the bright tones (and, under Leaf, the highlights).
    const word = wordmark && shape === 'edge' ? new Uint8Array(cols * rows) : null
    const wordEdge = word ? new Uint8Array(cols * rows) : null
    const upright = wordmark === 'upright'
    // The Edge's own line: left out under the upright word and the follow blob.
    const lineOn = !upright && !follow
    if (word && upright) {
      // Blocks as large as fit the height (and the width, three across), the
      // word turned so the label's left end lands at the foot and the tops of
      // its letters face left.
      const length = LABEL[0].length
      const block = Math.max(1, Math.min(Math.floor((rows - 2 * UPRIGHT_MARGIN) / length), Math.floor(cols / LABEL.length)))
      const tall = length * block
      const wide = LABEL.length * block
      const inset = wordmarkInset === undefined ? null : Math.round((wordmarkInset * dpr) / cell)
      const left = inset === null ? Math.floor((cols - wide) / 2) : mirror ? cols - inset - wide : inset
      const top = Math.floor((rows - tall) / 2)
      for (let ly = 0; ly < wide; ly++) {
        for (let lx = 0; lx < tall; lx++) {
          if (LABEL[Math.floor(ly / block)][Math.floor(lx / block)] !== 'X') continue
          const gx = left + ly
          const gy = top + tall - 1 - lx
          if (gx >= 0 && gy >= 0 && gx < cols && gy < rows) word[gy * cols + gx] = 1
        }
      }
    } else if (word) {
      const block = cols >= WORDMARK_BIG_COLS ? WORDMARK_BLOCK.big : WORDMARK_BLOCK.small
      const wide = LABEL[0].length * block
      const tall = LABEL.length * block
      const frameLeft = mirror ? cols - edgeWidth : 0
      const right = mirror ? Math.round(frameLeft + edgeWidth * WORDMARK_REACH) : Math.round(edgeWidth * (1 - WORDMARK_REACH))
      const left = Math.max(0, mirror ? right - wide : right)
      const top = Math.max(0, rows - WORDMARK_FOOT - tall)
      for (let y = 0; y < tall; y++) {
        for (let x = 0; x < wide; x++) {
          if (LABEL[Math.floor(y / block)][Math.floor(x / block)] !== 'X') continue
          const gx = left + x
          const gy = top + y
          if (gx < cols && gy < rows) word[gy * cols + gx] = 1
        }
      }
    }
    if (word && wordEdge) {
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x
          if (!word[i]) continue
          const out = (nx: number, ny: number) => nx < 0 || ny < 0 || nx >= cols || ny >= rows || !word[ny * cols + nx]
          if (out(x - 1, y) || out(x + 1, y) || out(x, y - 1) || out(x, y + 1)) wordEdge[i] = 1
        }
      }
    }

    // Past the Edge frame's far side the cells fade out, over its last
    // `EDGE_FADE`, except round the wordmark (rings of neighbours out to
    // `WORDMARK_HALO`, fading over the last few), so it and its near field
    // stay whole. Without a narrower frame there is no fade (the caller masks).
    let fade: Float32Array | null = null
    if (edgeWidthFor) {
      fade = new Float32Array(cols * rows)
      const span = Math.max(1, edgeWidth * EDGE_FADE)
      const start = mirror ? cols - edgeWidth : edgeWidth
      const halo = new Uint8Array(cols * rows).fill(WORDMARK_HALO + 1)
      if (word) {
        let ring: number[] = []
        word.forEach((on, i) => {
          if (on) {
            halo[i] = 0
            ring.push(i)
          }
        })
        for (let step = 1; step <= WORDMARK_HALO && ring.length; step++) {
          const next: number[] = []
          for (const i of ring) {
            const x = i % cols
            const y = (i - x) / cols
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const nx = x + dx
                const ny = y + dy
                if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue
                const j = ny * cols + nx
                if (halo[j] <= step) continue
                halo[j] = step
                next.push(j)
              }
            }
          }
          ring = next
        }
      }
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x
          const along = mirror ? (x + 0.5 - start) / span : (start - x - 0.5) / span
          const ramp = Math.min(1, Math.max(0, along))
          const near = halo[i] <= NEAR_ROWS ? 1 : Math.max(0, 1 - (halo[i] - NEAR_ROWS) / (WORDMARK_HALO - NEAR_ROWS + 1))
          fade[i] = Math.max(ramp, near)
        }
      }
    }

    const edgeMask = shape === 'edge' ? document.createElement('canvas') : null
    const edgeField = (phase: number) => {
      const line = EDGE_SAMPLES[edgeLine].map(([nx, ny]): [number, number] => {
        const drift = sway
          ? SWAY_REACH[edgeLine] * (Math.sin(Math.PI * 2 * ny * 1.6 + phase) + 0.4 * Math.sin(Math.PI * 2 * ny * 3.1 - phase * 1.7))
          : 0
        // Tapering scales the reach (sway included) down to nothing at the foot.
        const share = TAPER_SHARE[taper]
        const t = share ? Math.min(1, Math.max(0, (1 - ny) / share)) : 1
        const x = (nx * edgeWidth + drift) * t * t * (3 - 2 * t)
        return [mirror ? cols - x : x, ny * rows]
      })
      const mctx = edgeMask!.getContext('2d', { willReadFrequently: true })!
      edgeMask!.width = cols
      edgeMask!.height = rows
      mctx.clearRect(0, 0, cols, rows)
      // Upright, the word stands on its own (and the follow blob is its own
      // shape): no line, nothing filled.
      if (lineOn) {
        mctx.beginPath()
        // Closed round the side the shape fills from.
        const side = mirror ? cols + 2 : -2
        mctx.moveTo(side, -2)
        mctx.lineTo(line[0][0], -2)
        for (const [x, y] of line) mctx.lineTo(x, y)
        mctx.lineTo(line[line.length - 1][0], rows + 2)
        mctx.lineTo(side, rows + 2)
        mctx.closePath()
        mctx.fill()
      }
      const alpha = mctx.getImageData(0, 0, cols, rows).data
      const inside = new Uint8Array(cols * rows)
      const dist = new Float32Array(cols * rows)
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x
          inside[i] = alpha[i * 4 + 3] > 127 ? 1 : 0
          if (!inside[i]) {
            // A wordmark cell outside the line: its outline bright, its inside
            // dim (and past the rim's 0.9, so it never breaks into bare glyphs).
            if (word?.[i]) {
              inside[i] = 1
              dist[i] = wordEdge![i] ? 1 : 4
            }
            continue
          }
          let best = Infinity
          for (const [lx, ly] of line) best = Math.min(best, (lx - x - 0.5) ** 2 + (ly - y - 0.5) ** 2)
          dist[i] = Math.sqrt(best)
        }
      }
      return { inside, dist }
    }
    const edgeLevel = (dist: number) => (dist < 1.2 ? 3 : dist < 3 ? 2 : dist < 6 ? 1 : 0)
    const edge = shape === 'edge' ? edgeField(0) : null

    const cells: Cell[] = []
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const dx = x - cx
        const dy = y - cy
        const d = Math.hypot(dx, dy)
        let kind: Kind = 'field'
        let paint = { color: text, slot: -1 }
        let reroll = false
        let cellLevel = 0
        let rim = false
        if (shape === 'circle') {
          const r = d / radius
          if (r <= 1) {
            const nz = Math.sqrt(Math.max(0, 1 - r * r))
            const lit = Math.max(0, (dx / radius) * LIGHT[0] + (dy / radius) * LIGHT[1] + nz * LIGHT[2])
            const level = Math.min(TONES.length - 1, Math.floor(lit * TONES.length))
            rim = r > 0.9
            kind = treat(x, y, level, rim)
            paint = paintAt(x, y, level, kind)
            reroll = true
            cellLevel = level
          }
        } else if (edge) {
          const i = y * cols + x
          if (edge.inside[i]) {
            const level = edgeLevel(edge.dist[i])
            rim = edge.dist[i] < 0.9
            kind = treat(x, y, level, rim)
            paint = paintAt(x, y, level, kind)
            reroll = true
            cellLevel = level
          }
        } else {
          const ch = MARK[Math.floor((y - markY) / grain)]?.[Math.floor((x - markX) / grain)] ?? '.'
          // The outline stays in the text colour, so the leaves keep their edges.
          if (ch === 'k') kind = outline
          else if (ch !== '.') {
            const level = ch === ch.toUpperCase() ? 3 : 1
            kind = treat(x, y, level, false)
            paint = palette === 'mono' ? paintAt(x, y, level, kind) : { color: text, slot: MARK_SLOT[ch] }
            reroll = true
            cellLevel = level
          }
        }
        cells.push({
          x,
          y,
          kind,
          ...paint,
          reroll,
          level: cellLevel,
          glyph: blank(kind) ? -1 : pick(),
          next: now0 + (still ? Infinity : rand(0, 3000)),
          d: rippleDistance(ripple, rippleFrom, x, y, cols, rows),
          ripple: 0,
          lit: false,
          warm: 0,
          touched: 0,
          near: 0,
          rim,
          seed: reroll ? seedIndexAt(x, y) : -1,
          dash: null,
        })
      }
    }

    // Read fresh each time: the swaying edge moves cells in and out.
    const shapeCells = () => cells.filter((c) => c.kind !== 'field')

    // Each cell's distance out from the shape, counted in rings of
    // neighbours (diagonals too) up to the near field's reach; anything
    // further is left at `reach + 1`. Returns the cells whose distance
    // changed, so a swaying edge can redraw just those.
    const nearReach = NEAR_ROWS * grain
    const nearBuf = new Uint16Array(total)
    const measureNear = () => {
      nearBuf.fill(nearReach + 1)
      let ring: number[] = []
      for (let i = 0; i < total; i++) {
        if (cells[i].kind !== 'field') {
          nearBuf[i] = 0
          ring.push(i)
        }
      }
      for (let step = 1; step <= nearReach && ring.length; step++) {
        const out: number[] = []
        for (let r = 0; r < ring.length; r++) {
          const i = ring[r]
          const x = i % cols
          const y = (i - x) / cols
          for (let dy = -1; dy <= 1; dy++) {
            const ny = y + dy
            if (ny < 0 || ny >= rows) continue
            const rowOff = ny * cols
            for (let dx = -1; dx <= 1; dx++) {
              const nx = x + dx
              if (nx < 0 || nx >= cols) continue
              const j = rowOff + nx
              if (nearBuf[j] <= step) continue
              nearBuf[j] = step
              out.push(j)
            }
          }
        }
        ring = out
      }
      const changed: Cell[] = []
      for (let i = 0; i < total; i++) {
        const c = cells[i]
        if (c.near !== nearBuf[i]) {
          c.near = nearBuf[i]
          changed.push(c)
        }
      }
      return changed
    }
    measureNear()
    /** A field cell's strength, or 0 where the field doesn't reach. */
    const fieldAlpha = (c: Cell) => {
      if (field === 'none') return 0
      if (field === 'full') return c.lit ? FAINT_LIT : FAINT
      if (c.near > nearReach) return 0
      const fade = nearReach > 1 ? 1 - ((c.near - 1) / (nearReach - 1)) * (1 - NEAR_FADE) : 1
      return (c.lit ? FAINT_LIT : FAINT) * fade
    }
    const accents = new Set<Cell>()

    // Takes a new inside / distance map (optionally bounded to a sub-rect): cells
    // the shape passes over come in or go out, and the ones that stay take their
    // new light level's colour (their treatment holds, so the inside doesn't churn).
    // The near field follows only when a cell entered or left the shape.
    const applyInside = (
      next: { inside: Uint8Array; dist: Float32Array; bounds?: [number, number, number, number] },
      out: Set<Cell>,
    ) => {
      const [bx0, by0, bx1, by1] = next.bounds ?? [0, 0, cols - 1, rows - 1]
      let shapeChanged = false
      for (let y = by0; y <= by1; y++) {
        const rowOff = y * cols
        for (let x = bx0; x <= bx1; x++) {
          const i = rowOff + x
          const c = cells[i]
          const was = c.kind !== 'field'
          if (!next.inside[i]) {
            if (!was) continue
            shapeChanged = true
            accents.delete(c)
            c.kind = 'field'
            c.color = text
            c.slot = -1
            c.reroll = false
            c.level = 0
            out.add(c)
            continue
          }
          const level = edgeLevel(next.dist[i])
          if (!was) {
            shapeChanged = true
            const rim = next.dist[i] < 0.9
            const kind = treat(x, y, level, rim)
            const paint = paintAt(x, y, level, kind)
            c.kind = kind
            c.reroll = true
            c.level = level
            c.rim = rim
            c.seed = seedIndexAt(x, y)
            c.color = paint.color
            c.slot = paint.slot
            if (blank(kind)) c.glyph = -1
            out.add(c)
          } else if (level !== c.level) {
            c.level = level
            const paint = paintAt(x, y, level, c.kind)
            c.color = paint.color
            c.slot = paint.slot
            out.add(c)
          }
        }
      }
      if (shapeChanged && field === 'near') {
        const nearChanged = measureNear()
        for (let i = 0; i < nearChanged.length; i++) out.add(nearChanged[i])
      }
    }

    // Cached canvas rect so pointermove / scroll / aim never trigger synchronous layout.
    let canvasRect = canvas.getBoundingClientRect()
    const refreshCanvasRect = () => {
      canvasRect = canvas.getBoundingClientRect()
    }

    // Content to keep off: DOM geometry is measured once (and on DOM/resize/font
    // changes, never during active scroll), stored in scroll-independent canvas cell
    // coords, then projected on every scroll frame with pure arithmetic and a
    // tight bounding-box spatial pass over `avoidMap`.
    type CachedAvoidBox = {
      scroller: HTMLElement | null
      x0: number
      y0: number
      x1: number
      y1: number
    }
    let cachedAvoidBoxes: CachedAvoidBox[] = []
    let avoidSy = 0
    let avoidRects: [number, number, number, number][] = []
    const avoidMap = avoid ? new Float32Array(total).fill(1) : null
    const nextAvoidBuf = avoid ? new Float32Array(total) : null
    const findScroller = (el: HTMLElement): HTMLElement | null => {
      let cur = el.parentElement
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const oy = getComputedStyle(cur).overflowY
        if (oy === 'auto' || oy === 'scroll') return cur
        cur = cur.parentElement
      }
      return null
    }
    const projectAvoid = (out?: Set<Cell>) => {
      if (!avoidMap || !nextAvoidBuf) return
      const sy = avoidSy
      const visible: [number, number, number, number][] = []
      const scrollCache = new Map<HTMLElement, number>()
      for (let i = 0; i < cachedAvoidBoxes.length; i++) {
        const b = cachedAvoidBoxes[i]
        let dy = 0
        if (b.scroller) {
          let st = scrollCache.get(b.scroller)
          if (st === undefined) {
            st = b.scroller.scrollTop * sy
            scrollCache.set(b.scroller, st)
          }
          dy = st
        }
        const y0 = b.y0 - dy
        const y1 = b.y1 - dy
        if (y1 < -AVOID_SETTLE || y0 > rows + AVOID_SETTLE) continue
        visible.push([b.x0, y0, b.x1, y1])
      }
      avoidRects = visible
      nextAvoidBuf.fill(1)
      const reach = AVOID_PAD + AVOID_SOFT
      const reach2 = reach * reach
      const pad2 = AVOID_PAD * AVOID_PAD
      for (let r = 0; r < visible.length; r++) {
        const [x0, y0, x1, y1] = visible[r]
        const gx0 = Math.max(0, Math.floor(x0 - reach))
        const gx1 = Math.min(cols - 1, Math.ceil(x1 + reach))
        const gy0 = Math.max(0, Math.floor(y0 - reach))
        const gy1 = Math.min(rows - 1, Math.ceil(y1 + reach))
        for (let y = gy0; y <= gy1; y++) {
          const cy = y + 0.5
          const dy = cy < y0 ? y0 - cy : cy > y1 ? cy - y1 : 0
          const dy2 = dy * dy
          if (dy2 >= reach2) continue
          const rowOff = y * cols
          for (let x = gx0; x <= gx1; x++) {
            const cx = x + 0.5
            const dx = cx < x0 ? x0 - cx : cx > x1 ? cx - x1 : 0
            const d2 = dx * dx + dy2
            if (d2 >= reach2) continue
            const i = rowOff + x
            if (d2 <= pad2) {
              nextAvoidBuf[i] = 0
            } else {
              const t = (Math.sqrt(d2) - AVOID_PAD) / AVOID_SOFT
              const clear = t * t * (3 - 2 * t)
              if (clear < nextAvoidBuf[i]) nextAvoidBuf[i] = clear
            }
          }
        }
      }
      for (let i = 0; i < total; i++) {
        const clear = nextAvoidBuf[i]
        if (Math.abs(clear - avoidMap[i]) > 0.01) {
          avoidMap[i] = clear
          if (out) {
            const c = cells[i]
            // Skip invisible empty field cells so scroll never clears already-empty pixels.
            if (c.kind !== 'field' || field === 'full' || c.near <= nearReach) out.add(c)
          }
        }
      }
    }
    const measureAvoidDOM = (out?: Set<Cell>) => {
      if (!avoidMap || !avoid) return
      refreshCanvasRect()
      const frame = canvasRect
      if (!frame.width || !frame.height) return
      const sx = cols / frame.width
      const sy = rows / frame.height
      avoidSy = sy
      const avoidRoots = Array.from(document.querySelectorAll<HTMLElement>(avoid))
      const nextCached: CachedAvoidBox[] = []
      const pushBox = (scroller: HTMLElement | null, scrollOffsetY: number, r: DOMRect) => {
        if (!r.width || !r.height) return
        nextCached.push({
          scroller,
          x0: (r.left - frame.left) * sx,
          y0: (r.top - frame.top) * sy + scrollOffsetY,
          x1: (r.right - frame.left) * sx,
          y1: (r.bottom - frame.top) * sy + scrollOffsetY,
        })
      }
      for (const root of avoidRoots) {
        const scroller = findScroller(root)
        const scrollOffsetY = scroller ? scroller.scrollTop * sy : 0
        const mode = root.dataset.textureAvoid
        if (mode === 'links' || mode === 'buttons') {
          for (const el of root.querySelectorAll(mode === 'links' ? 'a' : 'button')) {
            pushBox(scroller, scrollOffsetY, el.getBoundingClientRect())
          }
        } else if (mode === 'self') {
          pushBox(scroller, scrollOffsetY, root.getBoundingClientRect())
        } else if (mode === 'text') {
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
          const range = document.createRange()
          const pieces: DOMRect[] = []
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            // A closed popover is laid out but not showing.
            if (!node.textContent?.trim() || node.parentElement?.closest('[inert]')) continue
            range.selectNodeContents(node)
            for (const r of range.getClientRects()) if (r.width && r.height) pieces.push(r)
          }
          for (const img of root.querySelectorAll('img, svg')) {
            if (img.closest('[inert]')) continue
            const r = img.getBoundingClientRect()
            if (r.width && r.height) pieces.push(r)
          }
          pieces.sort((a, b) => a.top - b.top)
          const lines: { top: number; bottom: number; left: number; right: number }[] = []
          for (const r of pieces) {
            const line = lines.find((l) => r.top < l.bottom - 4 && r.bottom > l.top + 4)
            if (line) {
              line.top = Math.min(line.top, r.top)
              line.bottom = Math.max(line.bottom, r.bottom)
              line.left = Math.min(line.left, r.left)
              line.right = Math.max(line.right, r.right)
            } else lines.push({ top: r.top, bottom: r.bottom, left: r.left, right: r.right })
          }
          for (const l of lines) {
            pushBox(scroller, scrollOffsetY, new DOMRect(l.left, l.top, l.right - l.left, l.bottom - l.top))
          }
        } else {
          let row: Element = root
          while (row.children.length === 1) row = row.children[0]
          for (const child of row.children) {
            pushBox(scroller, scrollOffsetY, child.getBoundingClientRect())
          }
        }
      }
      cachedAvoidBoxes = nextCached
      projectAvoid(out)
    }
    measureAvoidDOM()
    // Re-measure DOM avoid boxes only when layout/content actually changes (tab swap,
    // font load, reveal settle), never on every scroll tick.
    let avoidDomDirty = false
    let scrollSettleTimer = 0
    let avoidMutationObserver: MutationObserver | null = null
    if (avoidMap && avoid) {
      document.fonts?.ready.then(() => {
        avoidDomDirty = true
      })
      avoidMutationObserver = new MutationObserver(() => {
        avoidDomDirty = true
      })
      avoidMutationObserver.observe(document.body, { childList: true, subtree: true })
    }

    // The nearest point at least `AVOID_SETTLE` off all content: straight
    // out of a box the point is in, or on along the way it already lies from
    // one; past that (a gap between two boxes too narrow to settle in), the
    // nearest clear point on a ring search.
    const distToContent = (x: number, y: number) => {
      let d = Infinity
      for (const [x0, y0, x1, y1] of avoidRects) {
        d = Math.min(d, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1)))
      }
      return d
    }
    const pushOut = (x: number, y: number): [number, number] => {
      if (!avoidRects.length || distToContent(x, y) >= AVOID_SETTLE) return [x, y]
      const candidates: [number, number][] = []
      for (const [x0, y0, x1, y1] of avoidRects) {
        const cx = Math.min(x1, Math.max(x0, x))
        const cy = Math.min(y1, Math.max(y0, y))
        const d = Math.hypot(x - cx, y - cy)
        if (d === 0) {
          candidates.push([x0 - AVOID_SETTLE, y], [x1 + AVOID_SETTLE, y], [x, y0 - AVOID_SETTLE], [x, y1 + AVOID_SETTLE])
        } else if (d < AVOID_SETTLE) {
          candidates.push([cx + ((x - cx) / d) * AVOID_SETTLE, cy + ((y - cy) / d) * AVOID_SETTLE])
        }
      }
      let best: [number, number] | null = null
      let bestD = Infinity
      for (const [cx, cy] of candidates) {
        if (distToContent(cx, cy) < AVOID_SETTLE - 0.01) continue
        const d = Math.hypot(cx - x, cy - y)
        if (d < bestD) {
          bestD = d
          best = [cx, cy]
        }
      }
      if (best) return best
      for (let r = 0.5; r <= 40; r += 0.5) {
        for (let k = 0; k < 32; k++) {
          const a = (k / 32) * Math.PI * 2
          const cx = x + Math.cos(a) * r
          const cy = y + Math.sin(a) * r
          if (distToContent(cx, cy) >= AVOID_SETTLE) return [cx, cy]
        }
      }
      return [x, y]
    }

    // The follow blob: a head easing after the pointer with satellites
    // circling it, and droplets it leaves behind, summed as metaballs. Its
    // cells are brightest on the outline (a rim that breaks into bare glyphs)
    // and dimmer inward. It waits right of centre until the pointer comes.
    type Drop = { x: number; y: number; vx: number; vy: number; r: number; born: number; life: number }
    const blob = follow
      ? {
          x: cols * 0.72,
          y: rows * 0.45,
          tx: cols * 0.72,
          ty: rows * 0.45,
          dropX: cols * 0.72,
          dropY: rows * 0.45,
          drops: [] as Drop[],
          grow: pausedRef.current ? 0 : 1,
          growTo: pausedRef.current ? 0 : 1,
        }
      : null
    // The blob plus any wordmark, which always stays in. Reuses typed arrays and
    // tracks dirty bounds so every tick touches only the blob's small region.
    const blobInside = blob ? new Uint8Array(total) : null
    const blobDist = blob ? new Float32Array(total) : null
    if (blobInside && blobDist && word) {
      for (let i = 0; i < total; i++) {
        if (word[i]) {
          blobInside[i] = 1
          blobDist[i] = wordEdge![i] ? 1 : 4
        }
      }
    }
    let prevBlobBounds: [number, number, number, number] | null = null
    let blobSeeded = false
    const blobField = (now: number) => {
      const inside = blobInside!
      const dist = blobDist!
      if (prevBlobBounds) {
        const [px0, py0, px1, py1] = prevBlobBounds
        for (let y = py0; y <= py1; y++) {
          const rowOff = y * cols
          for (let x = px0; x <= px1; x++) {
            const i = rowOff + x
            if (word?.[i]) {
              inside[i] = 1
              dist[i] = wordEdge![i] ? 1 : 4
            } else {
              inside[i] = 0
              dist[i] = 0
            }
          }
        }
      }
      if (!blob) return { inside, dist }
      const balls: { x: number; y: number; r2: number }[] = []
      const head = FOLLOW_RADIUS * blob.grow
      if (head > 0.2) {
        balls.push({ x: blob.x, y: blob.y, r2: head * head })
        for (let k = 0; k < FOLLOW_SATELLITES.length; k++) {
          const [ox, oy, pace, size] = FOLLOW_SATELLITES[k]
          const angle = now * pace + k * 1.6
          const tilt = k * 0.9
          const cx = Math.cos(angle) * ox
          const cy = Math.sin(angle) * oy
          const r = size * (1 + 0.2 * Math.sin(now * 0.0019 + k * 1.3)) * blob.grow
          const ct = Math.cos(tilt)
          const st = Math.sin(tilt)
          balls.push({
            x: blob.x + (cx * ct - cy * st) * blob.grow,
            y: blob.y + (cx * st + cy * ct) * blob.grow,
            r2: r * r,
          })
        }
      }
      for (let k = 0; k < blob.drops.length; k++) {
        const d = blob.drops[k]
        const left = 1 - (now - d.born) / d.life
        if (left > 0) {
          const r = d.r * left ** 0.7
          balls.push({ x: d.x, y: d.y, r2: r * r })
        }
      }
      if (!balls.length) {
        const bounds = prevBlobBounds ?? undefined
        prevBlobBounds = null
        return { inside, dist, bounds: blobSeeded ? bounds : undefined }
      }
      // Only the box the balls can reach is summed.
      let x0 = cols
      let x1 = 0
      let y0 = rows
      let y1 = 0
      for (let k = 0; k < balls.length; k++) {
        const b = balls[k]
        const reach = Math.sqrt(b.r2) * 2.5 + FOLLOW_WARP * 1.5
        if (b.x - reach < x0) x0 = b.x - reach
        if (b.x + reach > x1) x1 = b.x + reach
        if (b.y - reach < y0) y0 = b.y - reach
        if (b.y + reach > y1) y1 = b.y + reach
      }
      const nx0 = Math.max(0, Math.floor(x0))
      const nx1 = Math.min(cols - 1, Math.ceil(x1))
      const ny0 = Math.max(0, Math.floor(y0))
      const ny1 = Math.min(rows - 1, Math.ceil(y1))
      const t1 = now * 0.0009
      const t2 = now * 0.0013
      const t3 = now * 0.0008
      const t4 = now * 0.0011
      for (let y = ny0; y <= ny1; y++) {
        const rowOff = y * cols
        const sinY = Math.sin((y + 0.5) * 0.33 + t1)
        for (let x = nx0; x <= nx1; x++) {
          const wx = x + 0.5 + FOLLOW_WARP * (sinY + 0.5 * Math.sin((x + y) * 0.21 - t2))
          const wy = y + 0.5 + FOLLOW_WARP * (Math.sin((x + 0.5) * 0.29 - t3) + 0.5 * Math.sin((x - y) * 0.19 + t4))
          let sum = 0
          for (let k = 0; k < balls.length; k++) {
            const b = balls[k]
            const dx = wx - b.x
            const dy = wy - b.y
            const d2 = dx * dx + dy * dy
            sum += b.r2 / (d2 > 0.01 ? d2 : 0.01)
          }
          // Near content the field dies away, so the edge stops short of it (O(1) lookup).
          if (avoidMap && sum >= 1) {
            const ax = wx < 0 ? 0 : wx >= cols ? cols - 1 : wx | 0
            const ay = wy < 0 ? 0 : wy >= rows ? rows - 1 : wy | 0
            sum *= avoidMap[ay * cols + ax]
          }
          if (sum < 1) continue
          const i = rowOff + x
          inside[i] = 1
          dist[i] = sum < 1.3 ? 0.5 : sum < 2.2 ? 2 : sum < 4 ? 4 : 7
        }
      }
      const nextBounds: [number, number, number, number] = [nx0, ny0, nx1, ny1]
      const union: [number, number, number, number] = prevBlobBounds
        ? [
            Math.min(prevBlobBounds[0], nx0),
            Math.min(prevBlobBounds[1], ny0),
            Math.max(prevBlobBounds[2], nx1),
            Math.max(prevBlobBounds[3], ny1),
          ]
        : nextBounds
      prevBlobBounds = nextBounds
      const bounds = blobSeeded ? union : undefined
      blobSeeded = true
      return { inside, dist, bounds }
    }
    if (blob && blob.grow > 0) applyInside(blobField(now0), new Set())
    if (palette === 'mono') {
      const pool = shapeCells()
      while (accents.size < Math.min(ACCENTS, pool.length)) accents.add(pool[Math.floor(Math.random() * pool.length)])
    }

    // Paused, every colour turns a grey of its own brightness between the
    // ground and the text, so the patches still read, just quietly.
    // Under `follow` the grey eases in and out (`greyAmount`, stepped by
    // the loop over `GREY_FADE_MS`) rather than cross-fading the frame, since
    // the scatter redraws every frame; the scattering particles keep their
    // colour (`shadeOff`).
    const greys = new Map<string, string>()
    let greyAmount = follow && greyRef.current ? 1 : 0
    let shadeOff = false
    const shade = (colour: string) => {
      const amount = follow ? greyAmount : greyRef.current ? 1 : 0
      if (amount <= 0 || shadeOff) return colour
      let grey = greys.get(colour)
      if (!grey) {
        const [r, g, b] = channels(colour)
        const light = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
        grey = mix(ground, text, 0.12 + 0.3 * light)
        greys.set(colour, grey)
      }
      if (amount >= 1) return grey
      const step = Math.round(amount * 20) / 20
      const key = `${colour}|${step}`
      let blend = greys.get(key)
      if (!blend) {
        blend = mix(colour, grey, step)
        greys.set(key, blend)
      }
      return blend
    }

    // Transparent pixels still cost the compositor on every scroll frame.
    // Keep the canvas and its coordinates fixed. Only the bare pointer effect
    // has empty space outside the blob, its droplets and their faint halo.
    const bareFollow = follow && !word && field !== 'full' && !colors?.ground
    // Round out to whole cells so a few pixels of travel don't invalidate
    // the clip on every frame of the scatter.
    const insetPx = (distance: number) => (Math.max(0, Math.floor(distance / cell)) * cell) / dpr
    const clip = (left: number, top: number, right: number, bottom: number) => {
      canvas.style.clipPath = left >= right || top >= bottom
        ? 'inset(100%)'
        : `inset(${insetPx(top)}px ${insetPx(canvas.width - right)}px ${insetPx(canvas.height - bottom)}px ${insetPx(left)}px)`
    }
    const clipBlob = () => {
      if (!bareFollow) return
      if (!prevBlobBounds) return clip(0, 0, 0, 0)
      const [x0, y0, x1, y1] = prevBlobBounds
      clip(
        (x0 - nearReach) * cell,
        (y0 - nearReach) * cell,
        (x1 + nearReach + 1) * cell,
        (y1 + nearReach + 1) * cell,
      )
    }
    canvas.style.clipPath = ''
    clipBlob()

    const draw = (c: Cell) => {
      const px = c.x * cell
      const py = c.y * cell
      ctx.clearRect(px, py, cell, cell)
      // The wordmark keeps whole near content (whatever covers it, covers it).
      const i = c.y * cols + c.x
      const faded = (fade ? fade[i] : 1) * (avoidMap && !word?.[i] ? avoidMap[i] : 1)
      if (faded <= 0 || c.warm === 1) return
      ctx.globalAlpha = faded
      paintCell(c, px, py, faded)
      ctx.globalAlpha = 1
    }
    const paintCell = (c: Cell, px: number, py: number, faded: number) => {
      // A leaf slot with every swatch off falls back to the text colour.
      const own = c.slot >= 0 ? (resolveSlot(swatchesRef.current, c.slot) ?? text) : c.color
      const ink = shade(accents.has(c) || c.warm === 2 ? accent : c.lit ? text : own)
      const side = cell - 2 * inset
      if (c.dash && c.kind !== 'field') {
        const bar = Math.max(u, Math.round(cell * STREAK_BAR))
        ctx.fillStyle = shade(
          c.dash.slot >= 0 ? (resolveSlot(swatchesRef.current, c.dash.slot) ?? text) : c.dash.color,
        )
        ctx.fillRect(px + inset, py + Math.round((cell - bar) / 2), side, bar)
        return
      }
      if (c.kind === 'field') {
        const alpha = fieldAlpha(c)
        if (c.glyph < 0 || alpha === 0) return
        ctx.globalAlpha = alpha * faded
        glyphAt(sprite(c.glyph, text), px, py)
        return
      }
      if (c.kind === 'tile' || c.kind === 'solid') {
        ctx.fillStyle = ink
        ctx.fillRect(px + inset, py + inset, side, side)
        if (c.kind === 'tile' && c.glyph >= 0) glyphAt(sprite(c.glyph, ground), px, py)
        return
      }
      if (c.kind === 'frame') {
        ctx.fillStyle = ink
        ctx.fillRect(px + inset, py + inset, side, u)
        ctx.fillRect(px + inset, py + cell - inset - u, side, u)
        ctx.fillRect(px + inset, py + inset, u, side)
        ctx.fillRect(px + cell - inset - u, py + inset, u, side)
      }
      if (c.glyph >= 0) glyphAt(sprite(c.glyph, ink), px, py)
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    cells.forEach(draw)
    repaintRef.current = () => cells.forEach(draw)

    const rate = SPEED[speed]
    const flip = (c: Cell) => {
      // Under `scatter` a change sometimes deals the cell a new treatment too,
      // so the solids and frames wander rather than sit in place.
      if (mixMode === 'scatter' && c.reroll && Math.random() < 0.25) {
        const kind = weighted(SCATTER)
        if (kind !== c.kind) {
          c.kind = kind
          // The logo's leaf colours are the mark's own, whatever the treatment.
          if (shape !== 'mark' || palette === 'mono') Object.assign(c, paintAt(c.x, c.y, c.level, kind))
        }
      }
      c.glyph = blank(c.kind) ? -1 : pick(c.glyph)
    }
    const dirty = new Set<Cell>()
    // The trail's lit cells and when each goes back. Cleared by the frame
    // loop, or under reduced motion (no loop) by a timer.
    const warmUntil = new Map<Cell, number>()
    let coolTimer = 0
    const cool = (now: number) => {
      warmUntil.forEach((until, c) => {
        if (now < until) return
        warmUntil.delete(c)
        c.warm = 0
        flip(c)
        dirty.add(c)
      })
    }
    const coolStill = () => {
      coolTimer = 0
      cool(performance.now())
      dirty.forEach(draw)
      dirty.clear()
      if (warmUntil.size) coolTimer = window.setTimeout(coolStill, 60)
    }

    // The pointer stirs the cells it passes over — a direct response, so it
    // runs under reduced motion too.
    // Heard on the window, so copy laid over the canvas doesn't stop it.
    const onMove = (event: PointerEvent) => {
      const rect = canvasRect
      if (
        pausedRef.current ||
        !rect.width ||
        !rect.height ||
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        return
      const gx = ((event.clientX - rect.left) / rect.width) * cols
      const gy = ((event.clientY - rect.top) / rect.height) * rows
      const t = performance.now()
      const radius = (trail ? TRAIL_REACH : 1.8) * grain
      const outer = trail ? radius + TRAIL_RIM * grain : radius
      const reach = Math.ceil(outer)
      for (let y = Math.floor(gy - reach); y <= gy + reach; y++) {
        for (let x = Math.floor(gx - reach); x <= gx + reach; x++) {
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue
          const dist = Math.hypot(x + 0.5 - gx, y + 0.5 - gy)
          if (dist > outer) continue
          const c = cells[y * cols + x]
          if (trail) {
            // Cleared inside, rimmed outside; a cleared cell stays cleared
            // until it comes back, rather than turning rim as the pointer leaves.
            const warm = dist <= radius ? 1 : c.warm === 1 ? 1 : 2
            warmUntil.set(c, t + TRAIL_MS + Math.random() * TRAIL_SCATTER)
            if (warm !== c.warm) {
              c.warm = warm
              dirty.add(c)
            }
            continue
          }
          if (t - c.touched < 300) continue
          c.touched = t
          flip(c)
          dirty.add(c)
        }
      }
      if (still) {
        dirty.forEach(draw)
        dirty.clear()
        if (warmUntil.size && !coolTimer) coolTimer = window.setTimeout(coolStill, 60)
      }
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    // The follow blob's target: the pointer, in cells (a little past the
    // grid's edges at most). Heard on the window like the stir, and kept up
    // while paused, so playing again grows the blob where the pointer is.
    // The pointer's last place on screen is kept, so a scroll (which moves
    // the canvas under a still pointer) re-aims it too.
    let pointer: { x: number; y: number } | null = null
    const aim = () => {
      if (!blob || !pointer) return
      const rect = canvasRect
      if (!rect.width || !rect.height) return
      // Over content, the head settles on the nearest clear point beside it.
      ;[blob.tx, blob.ty] = pushOut(
        Math.min(cols + 2, Math.max(-2, ((pointer.x - rect.left) / rect.width) * cols)),
        Math.min(rows + 2, Math.max(-2, ((pointer.y - rect.top) / rect.height) * rows)),
      )
    }
    const onFollow = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY }
      aim()
    }
    // A scroll (captured, so one inside any scroller — Hi's panel — is heard)
    // updates avoid rects via pure arithmetic (zero DOM reads during scroll),
    // and schedules a single DOM re-measure once scrolling settles.
    let scrolled = false
    // When the last scroll landed: the content's boxes are re-read only once it's quiet.
    let lastScrollAt = 0
    let stillRefresh: (() => void) | null = null
    let stillFrame = 0
    // The box that pins the canvas to the window, if one does (none with a transformed
    // ancestor, which `offsetParent` then names): a scroll outside it can't move the canvas,
    // so there's nothing to measure mid-scroll.
    let pin: HTMLElement | null = canvas
    while (pin && getComputedStyle(pin).position !== 'fixed') pin = pin.parentElement
    if (pin?.offsetParent) pin = null
    const onScroll = (event: Event) => {
      const outside = pin && event.target !== pin && event.target instanceof Node && event.target.contains(pin)
      if (!outside && event.target instanceof Node && event.target.contains(canvas)) {
        refreshCanvasRect()
      }
      scrolled = true
      lastScrollAt = performance.now()
      if (avoidMap) {
        window.clearTimeout(scrollSettleTimer)
        scrollSettleTimer = window.setTimeout(() => {
          avoidDomDirty = true
        }, 250)
      }
      if (stillRefresh && !stillFrame) {
        stillFrame = requestAnimationFrame(() => {
          stillFrame = 0
          stillRefresh?.()
        })
      }
    }
    if (blob) {
      window.addEventListener('pointermove', onFollow, { passive: true })
    }
    if (blob || !fill) {
      window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    }

    let frame = 0
    if (!still) {
      const maxD = cells.reduce((m, c) => Math.max(m, c.d), 0) + 1
      const rippleMs = 1600 / rate
      const ripplePeriod = 5200 / rate
      let rippleId = 0
      let rippleStart = now0 + 1200
      let nextAccent = now0 + 900 / rate
      let nextSway = now0 + SWAY_STEP_MS
      let nextFlow = now0 + FLOW_STEP_MS
      let lastFlow = now0
      let nextStreak = now0 + 600 / rate
      let nextFollow = now0
      let nextAvoid = now0 + AVOID_READ_MS
      let nextShed = now0 + rand(...SHED_GAP)
      let last = now0

      // The scatter on pause: every cell showing becomes a particle flung
      // away from the blob's head (faster the nearer it was), slowing and
      // fading out; the grid underneath is emptied, so it ends blank.
      type Particle = { cell: Cell; x: number; y: number; vx: number; vy: number; life: number }
      let dispersal: { parts: Particle[]; start: number } | null = null
      const disperse = () => {
        if (!blob) return
        const now = performance.now()
        const parts: Particle[] = []
        for (const c of cells) {
          // The wordmark stays put (it greys instead).
          if (word?.[c.y * cols + c.x]) {
            c.dash = null
            continue
          }
          const showing = c.kind !== 'field' || (c.glyph >= 0 && fieldAlpha(c) > 0)
          if (showing) {
            const dx = c.x + 0.5 - blob.x
            const dy = c.y + 0.5 - blob.y
            const d = Math.max(0.3, Math.hypot(dx, dy))
            const pace = rand(6, 14) * (0.7 + 2.4 / (1 + d * 0.35))
            parts.push({
              cell: { ...c },
              x: c.x * cell,
              y: c.y * cell,
              vx: ((dx / d) * pace + rand(-1.5, 1.5)) * cell,
              vy: ((dy / d) * pace + rand(-1.5, 1.5)) * cell,
              life: rand(...DISPERSE_LIFE),
            })
          }
          accents.delete(c)
          Object.assign(c, { kind: 'field', color: text, slot: -1, reroll: false, level: 0, dash: null })
          c.near = nearReach + 1
        }
        running.length = 0
        blob.drops = []
        blob.grow = 0
        blob.growTo = 0
        if (blobInside && blobDist) {
          for (let i = 0; i < total; i++) {
            if (word?.[i]) {
              blobInside[i] = 1
              blobDist[i] = wordEdge![i] ? 1 : 4
            } else {
              blobInside[i] = 0
              blobDist[i] = 0
            }
          }
        }
        prevBlobBounds = null
        // The near field closes round what's left (the wordmark).
        if (field === 'near') measureNear()
        dispersal = { parts, start: now }
      }
      const stepDispersal = (now: number, dt: number) => {
        if (!dispersal) return
        // What stays (the wordmark and its near field) greying under the
        // particles, which keep their colour.
        greyAmount = Math.min(1, greyAmount + (dt * 1000) / GREY_FADE_MS)
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        // With no word and no full field nothing's left under them, so the grid is skipped
        // (the scrolling home scatters as the page starts to move).
        const bare = !word && field !== 'full'
        if (!bare) cells.forEach(draw)
        shadeOff = true
        let alive = false
        // After the last particle fades the clip is empty until the blob reforms.
        let x0 = canvas.width
        let y0 = canvas.height
        let x1 = 0
        let y1 = 0
        const drag = Math.exp(-dt * 1.8)
        for (const p of dispersal.parts) {
          const t = (now - dispersal.start) / p.life
          if (t >= 1) continue
          alive = true
          p.x += p.vx * dt
          p.y += p.vy * dt
          p.vx *= drag
          p.vy *= drag
          const left = (1 - t) ** 1.5
          ctx.globalAlpha = left
          const x = Math.round(p.x)
          const y = Math.round(p.y)
          x0 = Math.min(x0, x)
          y0 = Math.min(y0, y)
          x1 = Math.max(x1, x + cell)
          y1 = Math.max(y1, y + cell)
          paintCell(p.cell, x, y, left)
          ctx.globalAlpha = 1
        }
        if (bareFollow) clip(x0, y0, x1, y1)
        shadeOff = false
        if (!alive) {
          dispersal = null
          // Nothing stayed to turn grey, so the blob comes back in colour.
          greyAmount = bare ? 0 : 1
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          if (!bare) cells.forEach(draw)
        }
      }
      // Playing again: the blob grows back from nothing under the pointer.
      const reform = () => {
        if (!blob) return
        blob.x = blob.dropX = blob.tx
        blob.y = blob.dropY = blob.ty
        blob.growTo = 1
        // The content may have moved while it was away.
        avoidDomDirty = true
        nextAvoid = 0
      }
      disperseRef.current = disperse
      reformRef.current = reform

      type Streak = { y: number; head: number; from: number; len: number; speed: number; covered: Cell[] }
      const running: Streak[] = []
      /** A streak's colour: a leaf slot under Leaf, a light tone (now and then the accent) under Mono. */
      const streakPaint = () =>
        palette === 'mono'
          ? { slot: -1, color: Math.random() < 0.15 ? accent : mix(ground, text, TONES[2 + Math.floor(Math.random() * 2)]) }
          : { slot: Math.floor(Math.random() * 8), color: text }
      const spawnStreak = (y: number) => {
        const row = cells.slice(y * cols, (y + 1) * cols).filter((c) => c.kind !== 'field')
        if (!row.length) return
        // Mostly from the side the shape comes in from, so the bars sweep across it.
        const pick = Math.floor(Math.random() ** 2 * row.length)
        const start = row[mirror ? row.length - 1 - pick : pick].x
        running.push({
          y,
          head: start,
          from: start,
          len: Math.round(rand(...STREAK_LEN) * grain),
          speed: rand(...STREAK_SPEED) * grain * rate,
          covered: [],
        })
      }

      const tick = (now: number) => {
        frame = 0
        if (!visibleRef.current || (pausedRef.current && !dispersal)) {
          last = now
          return
        }
        const dt = Math.min(0.1, (now - last) / 1000)
        last = now
        // On active scroll, project cached avoid rects with pure arithmetic (zero DOM reads).
        // Only re-measure the DOM when mutations/fonts/settle marked it dirty and not mid-scroll.
        if (avoidMap) {
          if (scrolled) {
            scrolled = false
            projectAvoid(dirty)
            aim()
          } else if (now >= nextAvoid && (avoidDomDirty || now - lastScrollAt > AVOID_READ_MS)) {
            // Every `AVOID_READ_MS` while nothing scrolls, as before: a card
            // springing in (`Reveal`), a hover or a reflow moves content without
            // a DOM mutation, so the mutation flag alone would leave stale boxes.
            avoidDomDirty = false
            nextAvoid = now + AVOID_READ_MS
            measureAvoidDOM(dirty)
            aim()
            // Only just growing back: it starts where the content now leaves room.
            if (blob && blob.growTo === 1 && blob.grow < 0.3) {
              blob.x = blob.dropX = blob.tx
              blob.y = blob.dropY = blob.ty
            }
          }
        }
        if (dispersal) {
          stepDispersal(now, dt)
          frame = requestAnimationFrame(tick)
          return
        }
        if (warmUntil.size) cool(now)
        for (const c of cells) {
          if (now >= c.next) {
            flip(c)
            // Empty field cells still change glyph, but have nothing to paint.
            if (c.kind !== 'field' || fieldAlpha(c) > 0) dirty.add(c)
            c.next = now + (c.kind === 'field' ? rand(1800, 9000) : rand(500, 3600)) / rate
          }
        }
        if (ripple !== 'off' && now >= rippleStart) {
          const front = ((now - rippleStart) / rippleMs) * maxD
          if (rippleId === 0 || front > maxD) {
            rippleId += 1
            for (const c of cells) {
              if (c.lit) {
                c.lit = false
                dirty.add(c)
              }
            }
            rippleStart = now + (rippleId === 1 ? 0 : ripplePeriod - rippleMs)
          } else {
            for (const c of cells) {
              if (c.ripple !== rippleId && c.d <= front) {
                c.ripple = rippleId
                flip(c)
                dirty.add(c)
              }
              const lit = Math.abs(c.d - front) < BAND * grain
              if (lit !== c.lit) {
                c.lit = lit
                dirty.add(c)
              }
            }
          }
        }
        // The edge sways: cells the line passes over come in or go out, and
        // the ones that stay take their new light level's colour (their
        // treatment holds, so the inside doesn't churn).
        if (edge && sway && lineOn && now >= nextSway) {
          nextSway = now + SWAY_STEP_MS
          applyInside(edgeField((now - now0) * SWAY_PACE * rate), dirty)
        }
        // The follow blob: the head eases after the pointer every frame, it
        // drops a droplet every `DROP_EVERY` cells it travels (left behind,
        // drifting off) and sheds one now and then while still (thrown out
        // from its edge); the shape is re-read every `FOLLOW_STEP_MS`.
        if (blob) {
          // Playing again, the wordmark's grey eases back out.
          if (greyAmount > 0) {
            greyAmount = Math.max(0, greyAmount - (dt * 1000) / GREY_FADE_MS)
            for (const c of cells) if (c.kind !== 'field') dirty.add(c)
          }
          const ease = 1 - Math.exp(-dt * FOLLOW_EASE)
          blob.x += (blob.tx - blob.x) * ease
          blob.y += (blob.ty - blob.y) * ease
          blob.grow += (blob.growTo - blob.grow) * (1 - Math.exp(-dt * 5))
          const drop = (x: number, y: number, vx: number, vy: number, r: number) => {
            blob.drops.push({ x, y, vx, vy, r, born: now, life: rand(...DROP_LIFE) / rate })
            if (blob.drops.length > DROP_MAX) blob.drops.shift()
          }
          const moved = Math.hypot(blob.x - blob.dropX, blob.y - blob.dropY)
          if (blob.grow > 0.5 && moved > DROP_EVERY) {
            const nx = (blob.x - blob.dropX) / moved
            const ny = (blob.y - blob.dropY) / moved
            const side = rand(-1, 1) * FOLLOW_RADIUS * 0.6
            drop(blob.x - nx * FOLLOW_RADIUS * 0.5 - ny * side, blob.y - ny * FOLLOW_RADIUS * 0.5 + nx * side, -nx * rand(0.5, 1.5), -ny * rand(0.5, 1.5), rand(1.3, 2.2))
            blob.dropX = blob.x
            blob.dropY = blob.y
          }
          if (blob.grow > 0.5 && now >= nextShed) {
            nextShed = now + rand(...SHED_GAP) / rate
            const angle = rand(0, Math.PI * 2)
            const pace = rand(1.5, 3)
            drop(
              blob.x + Math.cos(angle) * FOLLOW_RADIUS * 0.8,
              blob.y + Math.sin(angle) * FOLLOW_RADIUS * 0.8,
              Math.cos(angle) * pace,
              Math.sin(angle) * pace,
              rand(1, 1.7),
            )
          }
          for (const d of blob.drops) {
            d.x += d.vx * dt
            d.y += d.vy * dt
            const drag = Math.exp(-dt * 0.8)
            d.vx *= drag
            d.vy *= drag
          }
          blob.drops = blob.drops.filter((d) => now - d.born < d.life)
          if (now >= nextFollow) {
            nextFollow = now + FOLLOW_STEP_MS
            applyInside(blobField(now), dirty)
            clipBlob()
          }
        }
        // Streaks: start a few (sometimes two or three rows together, the way
        // they come in the recording), slide each one's run of bars along its
        // row over the shape's cells, and give back the cells it leaves with
        // a fresh glyph.
        if (streaks && now >= nextStreak) {
          nextStreak = now + rand(...STREAK_GAP) / rate
          if (running.length < STREAK_MAX) {
            const y = Math.floor(Math.random() * rows)
            const band = Math.random() < 0.35 ? 1 + Math.floor(Math.random() * 2) : 0
            for (let k = 0; k <= band; k++) if (y + k < rows) spawnStreak(y + k)
          }
        }
        for (let i = running.length - 1; i >= 0; i--) {
          const streak = running[i]
          // Left to right, or mirrored, right to left.
          streak.head += (mirror ? -1 : 1) * streak.speed * dt
          const headX = Math.floor(streak.head)
          const tailX = mirror ? headX + streak.len - 1 : headX - streak.len + 1
          const lo = mirror ? Math.max(0, headX) : Math.max(streak.from, tailX)
          const hi = mirror ? Math.min(streak.from, tailX) : Math.min(cols - 1, headX)
          const under: Cell[] = []
          for (let x = lo; x <= hi; x++) {
            const c = cells[streak.y * cols + x]
            if (c.kind !== 'field') under.push(c)
          }
          for (const c of streak.covered) {
            if (under.includes(c)) continue
            c.dash = null
            flip(c)
            dirty.add(c)
          }
          const base = streakPaint()
          for (const c of under) {
            if (c.dash) continue
            c.dash = Math.random() < STREAK_MIX ? streakPaint() : base
            dirty.add(c)
          }
          streak.covered = under
          if (mirror ? tailX < 0 : tailX >= cols) running.splice(i, 1)
        }
        // Flow: drift the seeds and re-read which patch each cell is in; a
        // cell that's changed patch takes the new one's colour, and under
        // Patches its treatment.
        if (flow && now >= nextFlow) {
          // Capped, so coming back on screen doesn't jump the seeds across the grid.
          const step = Math.min(0.3, (now - lastFlow) / 1000)
          lastFlow = now
          nextFlow = now + FLOW_STEP_MS
          for (let i = 0; i < seedCount; i++) {
            const seed = seeds[i]
            seed.x += seed.vx * step * rate
            seed.y += seed.vy * step * rate
            if (seed.x < -3 || seed.x > cols + 3) seed.vx *= -1
            if (seed.y < -3 || seed.y > rows + 3) seed.vy *= -1
            seedX[i] = seed.x
            seedY[i] = seed.y
          }
          for (const c of cells) {
            if (!c.reroll) continue
            const s = seedIndexAt(c.x, c.y)
            if (s === c.seed) continue
            c.seed = s
            if (mixMode === 'patches') c.kind = treat(c.x, c.y, c.level, c.rim)
            if (shape !== 'mark' || palette === 'mono') Object.assign(c, paintAt(c.x, c.y, c.level, c.kind))
            dirty.add(c)
          }
        }
        if (palette === 'mono' && now >= nextAccent) {
          nextAccent = now + rand(700, 1800) / rate
          const pool = shapeCells().filter((c) => !accents.has(c))
          if (accents.size >= ACCENTS) {
            const old = [...accents][Math.floor(Math.random() * accents.size)]
            accents.delete(old)
            dirty.add(old)
          }
          if (pool.length) {
            const fresh = pool[Math.floor(Math.random() * pool.length)]
            accents.add(fresh)
            dirty.add(fresh)
          }
        }
        dirty.forEach(draw)
        dirty.clear()
        frame = requestAnimationFrame(tick)
      }
      const wake = () => {
        if (!frame && visibleRef.current && (!pausedRef.current || dispersal)) {
          last = performance.now()
          frame = requestAnimationFrame(tick)
        }
      }
      wakeRef.current = wake
      wake()
    }

    // Reduced motion: no loop, but the content to keep off still scrolls and
    // swaps with the tab. Project on scroll (zero DOM reads) and re-measure on DOM changes.
    let stillTimer = 0
    if (still && avoidMap) {
      stillRefresh = () => {
        const changed = new Set<Cell>()
        if (avoidDomDirty) {
          avoidDomDirty = false
          measureAvoidDOM(changed)
        } else {
          projectAvoid(changed)
        }
        if (blob && blob.grow > 0) {
          applyInside(blobField(now0), changed)
          clipBlob()
        }
        changed.forEach(draw)
      }
      stillTimer = window.setInterval(() => {
        if (performance.now() - lastScrollAt <= AVOID_READ_MS) return
        avoidDomDirty = true
        stillRefresh?.()
      }, AVOID_READ_MS)
    }

    return () => {
      avoidMutationObserver?.disconnect()
      window.clearTimeout(scrollSettleTimer)
      window.clearInterval(stillTimer)
      window.clearTimeout(coolTimer)
      cancelAnimationFrame(stillFrame)
      repaintRef.current = null
      disperseRef.current = null
      reformRef.current = null
      wakeRef.current = null
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointermove', onFollow)
      window.removeEventListener('scroll', onScroll, { capture: true })
    }
  }, [box, shape, glyphs, palette, mixMode, size, fit, colors, outline, faceWeight, speed, ripple, rippleFrom, sway, streaks, flow, patchSize, bleed, mirror, field, taper, edgeLine, fill, edgeWidthFor, wordmark, follow, avoid, wordmarkInset, trail, still, themeVersion])

  return (
    <div
      ref={wrapRef}
      style={{
        width: '100%',
        display: 'flex',
        justifyContent: fill ? (mirror ? 'flex-end' : 'flex-start') : 'center',
        alignItems: 'flex-start',
        ...(fill ? { height: '100%', contain: 'strict' } : null),
        ...wrapStyle,
      }}
    >
      <div style={{ position: 'relative', lineHeight: 0 }}>
        <canvas
          ref={canvasRef}
          aria-label={label}
          role="img"
          style={{ background: colors?.ground, borderRadius: cornerRadius }}
        />
        <canvas
          ref={fadeRef}
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            opacity: 0,
            pointerEvents: 'none',
            borderRadius: cornerRadius,
          }}
        />
      </div>
    </div>
  )
}

/**
 * The texture on Hi's first screen: the Landing preset's Edge, mirrored to
 * come in from the window's right edge. The caller places and sizes it; the
 * grid fills that box from its top right, the line reaching across its whole
 * width, and the box's far edge is softened (`mask`) so the field doesn't
 * stop on a hard line.
 */
export function HomeTexture({
  style,
  edgeWidth,
  wordmark = false,
  follow = false,
  avoid,
  wordmarkInset,
}: {
  style?: CSSProperties
  /** As `TextureCanvas`'s: the Edge spans this much of a wider box, which then fades in-canvas rather than by mask. */
  edgeWidth?: (boxWidth: number, boxHeight: number) => number
  wordmark?: false | 'foot' | 'upright'
  /** As `TextureCanvas`'s: a blob that follows the pointer instead of the Edge (no fade, since it goes anywhere). */
  follow?: boolean
  /** As `TextureCanvas`'s: content the follow blob keeps off. */
  avoid?: string
  /** As `TextureCanvas`'s: the upright wordmark's distance in from the right. */
  wordmarkInset?: number
}) {
  const paused = useTexturePaused()
  const mask = edgeWidth || follow ? null : 'linear-gradient(to right, transparent 0, #000 12%)'
  return (
    <TextureCanvas
      {...LANDING_SETTINGS}
      paused={paused}
      mirror
      fill
      edgeWidth={edgeWidth}
      wordmark={wordmark}
      follow={follow}
      avoid={avoid}
      wordmarkInset={wordmarkInset}
      label={
        follow && wordmark
          ? 'The word no3y standing upright, and a blob that follows the pointer, built of pixel faces, leaves and shapes'
          : follow
          ? 'A blob of pixel faces, leaves and shapes that follows the pointer'
          : wordmark === 'upright'
          ? 'The word no3y, standing upright, built of pixel faces, leaves and shapes'
          : wordmark
            ? 'The word no3y and a wavering edge, built of pixel faces, leaves and shapes'
            : 'A wavering edge of pixel faces, leaves and shapes'
      }
      wrapStyle={{
        ...(mask ? { maskImage: mask, WebkitMaskImage: mask } : null),
        ...style,
      }}
    />
  )
}
