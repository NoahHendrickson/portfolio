import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { glyphPath } from '../brandArt'
import { PICTURE, withoutPicture } from '../flipPicture'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { FLIP_STYLE } from '../layout'
import { FACE_GLYPHS, LANDING_SWATCHES, LEAF_GLYPHS, SHAPE_GLYPHS } from '../pixelTexture'

/*
  Changing text (Dec 4 2026, the scrolling home page), two ways (`mode`,
  defaulting to `FLIP_STYLE` in `layout.ts`):

  `flap`, a split-flap board: when `text` changes, every character position
  flips like a departures board, through a few random letters, onto its new
  character. Positions flip one after another down the line (`STAGGER`), so
  the change runs left to right. Each flip is the board's two halves: the old
  letter's top half folds down over the middle and the new letter's bottom half
  folds down after it (`.flap-*` in `index.css`), over a still copy of the new
  top and old bottom.

  `texture`, the home texture washing over the word: every position whose
  character changes is covered for a beat by one of the texture's cells (a
  tile with a glyph cut into it, a bare glyph or a solid square, in a landing
  colour), which may swap its glyph or colour once or twice as the texture's
  own cells do, and clears onto the new character. The covers run left to
  right on the same kind of stagger (`.tflip-*` in `index.css`).

  `texture-flap`, the split-flap board flipping through texture cells: each
  position that changes flips like `flap`, but through one to three of the
  texture's cells rather than random letters, onto its new character, and the
  positions start at random across the line (`SCATTER`) rather than in a
  left-to-right run.

  Either way the board state lives here rather than in each cell, so a cell
  that moves to another word as the line rewraps (words are kept whole with
  `nowrap`) keeps where it was in its change. A cell's width is its final
  letter's the whole time, so the line wraps once, at the start, rather than at
  every step.
*/

export type FlipMode = 'flap' | 'texture' | 'texture-flap'

type Props = {
  /** What the board shows. An empty string clears it, so passing the words later flips them in from blank. */
  text: string
  style?: CSSProperties
  className?: string
  as?: 'span' | 'h1' | 'h2' | 'p'
  /** What a `PICTURE` character in `text` draws: it flips in and out like a letter (`.flap-picture`). */
  picture?: ReactNode
  /**
   * Takes over from `picture` on (the picture and the words after it) while the board is at
   * rest, so they can be a real link or popover; they flip as plain cells. Draw it the same size.
   */
  link?: ReactNode
  /** How a change shows: a split-flap flip, the texture covering each letter, or a split-flap flip through texture cells. */
  mode?: FlipMode
}

export default function FlipText({ mode = FLIP_STYLE, ...props }: Props) {
  if (mode === 'texture') return <TextureBoard {...props} />
  return <FlapBoard textured={mode === 'texture-flap'} {...props} />
}

/**
 * The line laid out: words of the target kept whole with a `<wbr>` after each
 * space, trailing cells (an older, longer line changing away) riding after the
 * last word, and the plain text for screen readers.
 */
function Line({
  text,
  length,
  atRest,
  link,
  renderCell,
  style,
  className,
  as: Tag = 'span',
}: Omit<Props, 'mode' | 'picture'> & { length: number; atRest: boolean; renderCell: (i: number) => ReactNode }) {
  const target = [...text]
  const groups: { start: number; end: number; space: boolean }[] = []
  let start = 0
  for (let i = 0; i <= target.length; i++) {
    if (i === target.length || target[i] === ' ') {
      if (i > start) groups.push({ start, end: i, space: false })
      if (i < target.length) groups.push({ start: i, end: i + 1, space: true })
      start = i + 1
    }
  }
  if (length > target.length) {
    groups.push({ start: target.length, end: length, space: false })
  }

  // Outside the hidden cells, since a screen reader and the keyboard need to reach it.
  const linkAt = link && atRest ? target.indexOf(PICTURE) : -1
  const linked = linkAt >= 0

  return (
    <Tag className={className} style={style}>
      <span className="sr-only">{withoutPicture(linked ? target.slice(0, linkAt).join('') : text)}</span>
      <span aria-hidden>
        {groups.filter((group) => !linked || group.start < linkAt).map((group) =>
          group.space ? (
            <span key={`s${group.start}`}>
              {renderCell(group.start)}
              <wbr />
            </span>
          ) : (
            <span key={`w${group.start}`} style={{ whiteSpace: 'nowrap' }}>
              {Array.from({ length: group.end - group.start }, (_, k) => renderCell(group.start + k))}
            </span>
          ),
        )}
      </span>
      {linked && link}
    </Tag>
  )
}

/* ------------------------------------------------------------------ flap */

/** ms between the first flips of neighbouring characters. */
const STAGGER = 16
/** ms each letter shows before the next flip. */
const STEP = 70
/** ms a flap takes: the top half's fold, then the bottom half's. */
const FLAP_MS = 110
/** Random letters a cell passes through, at least / at most. */
const MIN_STEPS = 1
const MAX_STEPS = 4
const POOL = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
/** Texture cells a `texture-flap` position flips through, at least / at most, before its letter. */
const TEXTURE_MIN_STEPS = 1
const TEXTURE_MAX_STEPS = 3
/** ms over which `texture-flap` positions start, each at a random point in it, so the line flips all over at once. */
const SCATTER = 220

/** What a flap shows: a letter, or (under `texture-flap`) one of the texture's cells. */
type Face = string | Cover

type Cell = {
  prev: Face
  cur: Face
  /** When the cell last flipped, for how long its flaps stay up. */
  at: number
  /** The faces still to show, the target letter last. */
  queue: Face[]
  /** When the next one shows. */
  next: number
}

/** A cell at rest on `ch`. */
function settled(ch: string): Cell {
  return { prev: ch, cur: ch, at: -FLAP_MS, queue: [], next: 0 }
}

function randomSteps(target: string, textured: boolean) {
  const [min, max] = textured ? [TEXTURE_MIN_STEPS, TEXTURE_MAX_STEPS] : [MIN_STEPS, MAX_STEPS]
  const count = min + Math.floor(Math.random() * (max - min + 1))
  const steps: Face[] = []
  for (let i = 0; i < count; i++) steps.push(textured ? rollCover() : POOL[Math.floor(Math.random() * POOL.length)])
  steps.push(target)
  return steps
}

/** A flap's face drawn: the letter, the picture, or the texture cell standing in for one. */
function drawFace(f: Face, picture: ReactNode) {
  if (f === PICTURE) return <span className="flap-picture">{picture}</span>
  return typeof f === 'string' ? f : <TextureCover cover={f} />
}

/** What holds a cell's width: its letter, or an empty box the picture's size. */
function Sizer({ ch }: { ch: string }) {
  // The zero-width space gives the box a baseline, so it sits on the line as a letter does.
  return ch === PICTURE ? <span className="flap-sizer flap-picture-box">{'\u200b'}</span> : <span className="flap-sizer">{ch}</span>
}

function FlapBoard({ text, picture, textured = false, ...rest }: Omit<Props, 'mode'> & { textured?: boolean }) {
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  /** The loop's working board, mutated frame to frame; `board` is the copy each render draws. */
  const cells = useRef<Cell[]>([...text].map(settled))
  /** The board as last drawn, and the frame time it was drawn at (what each cell's flaps are timed against). */
  const [board, setBoard] = useState(() => ({ cells: [...text].map(settled), now: 0 }))
  const draw = (now: number) => setBoard({ cells: cells.current.map((cell) => ({ ...cell })), now })
  const frame = useRef(0)

  useLayoutEffect(() => {
    const target = [...text]
    const start = performance.now()

    if (still) {
      cells.current = target.map(settled)
      draw(start)
      return
    }

    const length = Math.max(cells.current.length, target.length)
    const next: Cell[] = []
    for (let i = 0; i < length; i++) {
      const cell = cells.current[i] ?? settled('')
      const want = target[i] ?? ''
      // Already showing it and not on its way anywhere else: leave it be.
      if (cell.cur === want && cell.queue.length === 0) {
        next.push(cell)
        continue
      }
      // Mid-flip cells carry on from the letter they're on.
      const delay = textured ? Math.random() * SCATTER : i * STAGGER
      next.push({ ...cell, queue: randomSteps(want, textured), next: start + delay })
    }
    cells.current = next

    const run = () => {
      const t = performance.now()
      let busy = false
      for (const cell of cells.current) {
        if (cell.queue.length && t >= cell.next) {
          cell.prev = cell.cur
          cell.cur = cell.queue.shift()!
          cell.at = t
          cell.next = t + STEP
        }
        if (cell.queue.length || t - cell.at < FLAP_MS) busy = true
      }
      if (!busy) {
        // Settled: drop the trailing blanks a longer old line left behind.
        while (cells.current.length > target.length && cells.current[cells.current.length - 1].cur === '') {
          cells.current.pop()
        }
      }
      draw(t)
      frame.current = busy ? requestAnimationFrame(run) : 0
    }
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(run)
    return () => cancelAnimationFrame(frame.current)
  }, [text, still, textured])

  const { cells: shown, now } = board
  const target = [...text]
  const face = (f: Face) => drawFace(f, picture)

  const renderCell = (i: number) => {
    const cell = shown[i]
    if (!cell) return null
    // Sized by the letter it lands on, so the line only reflows once (a texture cell has no width of its own).
    const sizer = target[i] ?? (typeof cell.cur === 'string' ? cell.cur : '')
    const flipping = now - cell.at < FLAP_MS && cell.prev !== cell.cur
    if (!flipping) {
      return (
        <span key={i} className="flap" data-blank={sizer === ' ' || undefined}>
          <Sizer ch={sizer} />
          <span className="flap-face">{face(cell.cur)}</span>
        </span>
      )
    }
    return (
      <span key={i} className="flap" data-blank={sizer === ' ' || undefined}>
        <Sizer ch={sizer} />
        <span className="flap-face flap-top">{face(cell.cur)}</span>
        <span className="flap-face flap-bottom">{face(cell.prev)}</span>
        {/* Keyed by the flip's time so each step restarts the fold. */}
        <span key={`t${cell.at}`} className="flap-face flap-top flap-fold-top">
          {face(cell.prev)}
        </span>
        <span key={`b${cell.at}`} className="flap-face flap-bottom flap-fold-bottom">
          {face(cell.cur)}
        </span>
      </span>
    )
  }

  const atRest =
    shown.length === target.length &&
    shown.every((cell, i) => cell.cur === target[i] && cell.queue.length === 0 && now - cell.at >= FLAP_MS)

  return <Line text={text} length={shown.length} atRest={atRest} renderCell={renderCell} {...rest} />
}

/* --------------------------------------------------------------- texture */

/** ms between neighbouring characters' covers coming on. */
const COVER_STAGGER = 16
/** Up to this much more, at random, so the wash reads as the texture rather than a wipe. */
const COVER_JITTER = 24
/** ms a cover holds, at least / at most, before it clears onto the new letter. */
const COVER_MIN = 150
const COVER_MAX = 230
/**
 * The cell kinds a cover can be, weighted toward tiles as the Landing
 * texture's patches are: `tile` a filled square with a glyph cut into it,
 * `ink` the glyph alone, `solid` the square with no glyph.
 */
const COVER_KINDS: [CoverKind, number][] = [
  ['tile', 0.62],
  ['ink', 0.2],
  ['solid', 0.18],
]
/** How many times a cover swaps its glyph or colour while it holds: none, once, twice. */
const SWAP_WEIGHTS = [0.3, 0.45, 0.25]

type CoverKind = 'tile' | 'ink' | 'solid'
type Cover = { kind: CoverKind; glyph: number; color: string }

/**
 * The Landing texture's glyphs (its faces at the bold weight, the leaves and
 * the shapes), one path each on the 16-unit grid. Each set gets an equal share
 * of the covers however many glyphs it holds, as in the texture's `pick`.
 */
const GLYPH_SETS: string[][] = [FACE_GLYPHS, LEAF_GLYPHS, SHAPE_GLYPHS].map((set) =>
  set.map(glyphPath).filter(Boolean),
)
const GLYPHS = GLYPH_SETS.flat()
const SET_START = GLYPH_SETS.map((_, i) => GLYPH_SETS.slice(0, i).reduce((sum, set) => sum + set.length, 0))
const COLORS = LANDING_SWATCHES.filter((swatch) => swatch.on).map((swatch) => swatch.value)

const pickFrom = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]

function pickGlyph() {
  const set = Math.floor(Math.random() * GLYPH_SETS.length)
  return SET_START[set] + Math.floor(Math.random() * GLYPH_SETS[set].length)
}

function rollCover(): Cover {
  let r = Math.random()
  let kind = COVER_KINDS[0][0]
  for (const [k, weight] of COVER_KINDS) {
    r -= weight
    if (r <= 0) {
      kind = k
      break
    }
  }
  return { kind, glyph: pickGlyph(), color: pickFrom(COLORS) }
}

/** A cover's next look: a new glyph, and sometimes a new colour (a solid, having no glyph, always recolours). */
function swapCover(cover: Cover): Cover {
  const recolour = cover.kind === 'solid' || Math.random() < 0.4
  let color = cover.color
  while (recolour && color === cover.color) color = pickFrom(COLORS)
  return { ...cover, glyph: pickGlyph(), color }
}

type TCell = {
  /** What shows before the cover comes on. */
  from: string
  /** What shows once it clears. */
  to: string
  /** When the cover comes on and clears; equal when the cell is at rest. */
  start: number
  end: number
  cover: Cover
  /** When the cover swaps its look, soonest first. */
  swaps: number[]
}

const BLANK = (ch: string) => ch === '' || ch === ' '

/** A resting cell's cover is never seen (a new one is rolled when it's covered), so it needn't be random. */
const RESTING_COVER: Cover = { kind: 'tile', glyph: 0, color: COLORS[0] }

function restingOn(ch: string): TCell {
  return { from: ch, to: ch, start: 0, end: 0, cover: RESTING_COVER, swaps: [] }
}

const covered = (cell: TCell, t: number) => t >= cell.start && t < cell.end

function TextureBoard({ text, picture, ...rest }: Omit<Props, 'mode'>) {
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  /** The loop's working board, mutated frame to frame; `board` is the copy each render draws. */
  const cells = useRef<TCell[]>([...text].map(restingOn))
  /** The board as last drawn, and the frame time it was drawn at (what each cell's cover is timed against). */
  const [board, setBoard] = useState(() => ({ cells: [...text].map(restingOn), now: 0 }))
  const draw = (now: number) => setBoard({ cells: cells.current.map((cell) => ({ ...cell })), now })
  const frame = useRef(0)

  useLayoutEffect(() => {
    const target = [...text]
    const launch = performance.now()

    if (still) {
      cells.current = target.map(restingOn)
      draw(launch)
      return
    }

    const length = Math.max(cells.current.length, target.length)
    const next: TCell[] = []
    for (let i = 0; i < length; i++) {
      const cell = cells.current[i] ?? restingOn('')
      const want = target[i] ?? ''
      const on = launch + i * COVER_STAGGER + Math.random() * COVER_JITTER
      const hold = COVER_MIN + Math.random() * (COVER_MAX - COVER_MIN)
      if (covered(cell, launch)) {
        // Already under a cover: it holds on and clears onto the new letter instead.
        next.push({ ...cell, to: want, end: Math.max(cell.end, on + hold) })
        continue
      }
      const showing = launch < cell.start ? cell.from : cell.to
      // Showing it already (or blank going to blank): rest there, dropping any cover still to come.
      if (showing === want || (BLANK(showing) && BLANK(want))) {
        next.push(restingOn(want))
        continue
      }
      let r = Math.random()
      let count = 0
      while (count < SWAP_WEIGHTS.length - 1 && (r -= SWAP_WEIGHTS[count]) > 0) count++
      const swaps = Array.from({ length: count }, (_, k) => on + (hold * (k + 1)) / (count + 1))
      next.push({ from: showing, to: want, start: on, end: on + hold, cover: rollCover(), swaps })
    }
    cells.current = next

    const run = () => {
      const t = performance.now()
      let busy = false
      for (const cell of cells.current) {
        while (cell.swaps.length && t >= cell.swaps[0]) {
          cell.swaps.shift()
          cell.cover = swapCover(cell.cover)
        }
        if (t < cell.end) busy = true
      }
      if (!busy) {
        // Settled: drop the trailing blanks a longer old line left behind.
        while (cells.current.length > target.length && cells.current[cells.current.length - 1].to === '') {
          cells.current.pop()
        }
      }
      draw(t)
      frame.current = busy ? requestAnimationFrame(run) : 0
    }
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(run)
    return () => cancelAnimationFrame(frame.current)
  }, [text, still])

  const { cells: shown, now } = board
  const target = [...text]

  const renderCell = (i: number) => {
    const cell = shown[i]
    if (!cell) return null
    // Sized by the letter it lands on, so the line only reflows once.
    const sizer = target[i] ?? cell.to
    const under = covered(cell, now)
    const letter = now < cell.start ? cell.from : cell.to
    return (
      <span key={i} className="flap" data-blank={sizer === ' ' || undefined}>
        <Sizer ch={sizer} />
        {under ? <TextureCover cover={cell.cover} /> : <span className="flap-face">{drawFace(letter, picture)}</span>}
      </span>
    )
  }

  const atRest = shown.length === target.length && shown.every((cell, i) => cell.to === target[i] && now >= cell.end)

  return <Line text={text} length={shown.length} atRest={atRest} renderCell={renderCell} {...rest} />
}

/**
 * One texture cell over a letter: the box is the letter's width (never under
 * `.tflip-cover`'s floor) by most of the line's height, and the glyph sits in
 * the middle of it at 16/18 of the box's short side, as the texture's 16-unit
 * glyph sits in its 18-unit tile. A tile's glyph is painted in the page's
 * colour rather than masked out, which reads the same on the page's flat
 * ground without needing a mask id per cell.
 */
function TextureCover({ cover }: { cover: Cover }) {
  const d = GLYPHS[cover.glyph]
  const glyph = (fill: string) => (
    <svg x="0" y="0" width="100%" height="100%" viewBox="-1 -1 18 18" preserveAspectRatio="xMidYMid meet">
      <path d={d} fill={fill} />
    </svg>
  )
  return (
    <svg className="tflip-cover" shapeRendering="crispEdges" aria-hidden>
      {cover.kind !== 'ink' && <rect width="100%" height="100%" fill={cover.color} />}
      {cover.kind === 'tile' && glyph('var(--flap-ground, var(--color-bg-primary))')}
      {cover.kind === 'ink' && glyph(cover.color)}
    </svg>
  )
}
