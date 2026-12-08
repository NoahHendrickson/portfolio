import { FACE_GLYPHS, GLYPH_SIZE, LANDING_SWATCHES, LEAF_GLYPHS, SHAPE_GLYPHS } from '../pixelTexture'

/** The figure and the balls are drawn on squares of this many world px. */
export const SQUARE = 4

export const COLORS = LANDING_SWATCHES.map((swatch) => swatch.value)
export const GLYPHS = [...FACE_GLYPHS, ...LEAF_GLYPHS, ...SHAPE_GLYPHS]

/* --------------------------------------------------------------- figure -- */

export type Pose = 'idle' | 'run' | 'jump' | 'fall' | 'wall' | 'hit'
export type Cell = [x: number, y: number]
/** `ink` is the lines, `face` the inside of the head (the page's color). */
export type Figure = { ink: Cell[]; face: Cell[] }

/** The figure's box, in squares; its feet are on the last row and it's centred on x 0. */
export const FIGURE_ROWS = 17
/** A run is this many drawn frames, so it steps like pixel art rather than swinging smoothly. */
export const RUN_FRAMES = 8

const HEAD = ['.XXXXX.', 'X.....X', 'X.....X', 'X.....X', 'X.....X', '.XXXXX.']

function line(cells: Cell[], x0: number, y0: number, x1: number, y1: number) {
  const steps = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))))
  for (let i = 0; i <= steps; i++) cells.push([Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps)])
}

/** Two bones from a joint, angles from straight down, forward positive. */
function limb(cells: Cell[], x: number, y: number, upper: number, lower: number, length: number) {
  const kx = x + Math.sin(upper) * length
  const ky = y + Math.cos(upper) * length
  line(cells, x, y, kx, ky)
  line(cells, kx, ky, kx + Math.sin(lower) * length, ky + Math.cos(lower) * length)
}

const FIGURE_CACHE = new Map<string, Figure>()
const GHOST_INK_CACHE = new WeakMap<Figure, Cell[]>()

/** The stick figure facing right. `phase` is the run's frame. Cached so each frame allocates nothing. */
export function figure(pose: Pose, phase = 0, blink = false): Figure {
  const step = pose === 'run' ? phase : 0
  const key = `${pose}|${step}|${blink ? 1 : 0}`
  const cached = FIGURE_CACHE.get(key)
  if (cached) return cached

  const ink: Cell[] = []
  const face: Cell[] = []
  const p = (step / RUN_FRAMES) * Math.PI * 2
  const bob = pose === 'run' && Math.abs(Math.sin(p)) < 0.5 ? -1 : 0
  const hip = 11 + bob
  const arm = 7 + bob

  HEAD.forEach((row, y) => [...row].forEach((ch, x) => (ch === 'X' ? ink : face).push([x - 3, y + bob])))
  // The four corners aren't part of the head.
  const corner = ([x, y]: Cell) => (x === -3 || x === 3) && (y === bob || y === 5 + bob)
  const inside = face.filter((cell) => !corner(cell))
  if (pose === 'hit') {
    ink.push([-1, 2], [1, 2], [0, 3])
  } else if (!blink) {
    ink.push([-1, 2 + bob], [1, 2 + bob], [-1, 3 + bob], [1, 3 + bob])
  } else {
    ink.push([-1, 3 + bob], [1, 3 + bob])
  }
  line(ink, 0, 6 + bob, 0, hip)

  if (pose === 'run') {
    for (const side of [0, Math.PI]) {
      const swing = Math.sin(p + side)
      // The shin trails as its leg comes forward.
      limb(ink, 0, hip, swing * 0.95, swing * 0.95 - Math.max(0.1, Math.cos(p + side)) * 1.3, 2.7)
      limb(ink, 0, arm, -swing * 0.9, -swing * 0.9 + 1.2, 2.5)
    }
  } else if (pose === 'jump') {
    limb(ink, 0, hip, 1.2, 0.1, 2.5)
    limb(ink, 0, hip, -0.5, -0.9, 2.7)
    limb(ink, 0, arm, 1.7, 2.3, 2.5)
    limb(ink, 0, arm, -1.1, -0.5, 2.5)
  } else if (pose === 'wall') {
    // Hanging on a wall in front of it: hands up against it, one knee braced.
    line(ink, 0, arm + 1, 3, arm - 1)
    line(ink, 0, arm + 2, 3, arm + 2)
    limb(ink, 0, hip, 1.3, 0.3, 2.6)
    limb(ink, 0, hip, 0.2, -0.5, 2.8)
  } else if (pose === 'fall' || pose === 'hit') {
    limb(ink, 0, hip, 0.6, 0.2, 2.6)
    limb(ink, 0, hip, -0.6, -0.3, 2.6)
    limb(ink, 0, arm, 1.7, 2.4, 2.5)
    limb(ink, 0, arm, -1.7, -2.4, 2.5)
  } else {
    line(ink, 0, hip, -2, 16)
    line(ink, 0, hip, 2, 16)
    for (const side of [-1, 1]) {
      line(ink, 0, arm, side * 2, arm + 1)
      line(ink, side * 2, arm + 1, side * 3, 11)
    }
  }
  const built: Figure = { ink: ink.map(([x, y]): Cell => [x, Math.min(16, y)]), face: inside }
  FIGURE_CACHE.set(key, built)
  return built
}

/** Deduplicated ink cells for translucent ghosts so overlapping limbs never double-darken. */
export function ghostInk(body: Figure): Cell[] {
  const cached = GHOST_INK_CACHE.get(body)
  if (cached) return cached
  const seen = new Set<number>()
  const unique: Cell[] = []
  for (const cell of body.ink) {
    const key = ((cell[0] + 32) << 8) | (cell[1] + 32)
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(cell)
  }
  GHOST_INK_CACHE.set(body, unique)
  return unique
}

export const cellsPath = (cells: Cell[]) => cells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('')

/* ----------------------------------------------------------------- ball -- */

/** A ball's width in squares. */
export const BALL_SQUARES = 12
/** The ball's round edge, as a run of squares a row. */
export const BALL_SPANS: [from: number, to: number][] = Array.from({ length: BALL_SQUARES }, (_, y) => {
  const r = BALL_SQUARES / 2
  const half = Math.round(Math.sqrt(r * r - (y + 0.5 - r) ** 2))
  return [r - half, r + half]
})

/* -------------------------------------------------------------- texture -- */

/** Draws one texture cell into `ctx` at `(ox, oy)` at `size` device px. */
function paintCell(ctx: CanvasRenderingContext2D, ox: number, oy: number, glyph: number, color: string, size: number, bare: boolean) {
  const at = (unit: number) => Math.round((unit * size) / 20)
  ctx.fillStyle = color
  if (!bare) {
    const x0 = at(1)
    const y0 = at(1)
    ctx.fillRect(ox + x0, oy + y0, at(19) - x0, at(19) - y0)
  }
  const inset = (20 - GLYPH_SIZE) / 2
  for (const [x, y, w, h] of GLYPHS[glyph].rects) {
    const x0 = at(x + inset)
    const y0 = at(y + inset)
    const rw = at(x + inset + w) - x0
    const rh = at(y + inset + h) - y0
    if (bare) ctx.fillRect(ox + x0, oy + y0, rw, rh)
    else ctx.clearRect(ox + x0, oy + y0, rw, rh)
  }
}

/**
 * One cell of the home texture: an 18-unit tile in a 20-unit cell with a
 * glyph cut clean through it, `size` device px across. `bare` is the glyph
 * alone in the color, with no tile.
 */
export function cellSprite(glyph: number, color: string, size: number, bare = false) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  paintCell(canvas.getContext('2d')!, 0, 0, glyph, color, size, bare)
  return canvas
}

export type SpriteEntry = { canvas: HTMLCanvasElement; sx: number; sy: number; size: number }

const ATLAS_SIZE = 2048

/**
 * Packs cell sprites onto shared 2048x2048 atlas canvases so every tile draw
 * binds one GPU texture instead of switching between hundreds of small canvases.
 */
export class SpriteAtlas {
  private pages: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; x: number; y: number; rowH: number }[] = []
  private entries = new Map<number, SpriteEntry>()

  clear() {
    this.pages = []
    this.entries.clear()
  }

  get(glyph: number, colorIdx: number, color: string, size: number, bare = false): SpriteEntry {
    const key = (size << 14) | (colorIdx << 8) | (glyph << 1) | (bare ? 1 : 0)
    const hit = this.entries.get(key)
    if (hit) return hit

    const pad = size + 1
    let page = this.pages[this.pages.length - 1]
    if (!page || (page.x + pad > ATLAS_SIZE && page.y + page.rowH + pad > ATLAS_SIZE)) {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = ATLAS_SIZE
      page = { canvas, ctx: canvas.getContext('2d')!, x: 0, y: 0, rowH: 0 }
      this.pages.push(page)
    }
    if (page.x + pad > ATLAS_SIZE) {
      page.x = 0
      page.y += page.rowH
      page.rowH = 0
    }
    const sx = page.x
    const sy = page.y
    page.x += pad
    if (pad > page.rowH) page.rowH = pad

    paintCell(page.ctx, sx, sy, glyph, color, size, bare)
    const entry: SpriteEntry = { canvas: page.canvas, sx, sy, size }
    this.entries.set(key, entry)
    return entry
  }
}

/** A ball's skin: small cells of the texture on a dark ground, bigger than the ball so it can turn inside its edge. */
export function ballSkin(size: number, ground: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = ground
  ctx.fillRect(0, 0, size, size)
  const across = 4
  for (let y = 0; y < across; y++) {
    for (let x = 0; x < across; x++) {
      const cell = cellSprite(
        Math.floor(Math.random() * GLYPHS.length),
        COLORS[Math.floor(Math.random() * COLORS.length)],
        Math.ceil(size / across),
      )
      ctx.drawImage(cell, (x * size) / across, (y * size) / across)
    }
  }
  return canvas
}

export type BallStrip = { canvas: HTMLCanvasElement; frameSize: number; half: number }

/**
 * Pre-renders a ball skin's 8 discrete rotation steps clipped to `BALL_SPANS`,
 * turning per-ball save/clip/rotate/restore into a single drawImage call.
 */
export function ballStrip(skinSize: number, q: number, half: number, ground: string): BallStrip {
  const skin = ballSkin(skinSize, ground)
  const frameSize = Math.ceil(BALL_SQUARES * q)
  const canvas = document.createElement('canvas')
  canvas.width = frameSize * 8
  canvas.height = frameSize
  const ctx = canvas.getContext('2d')!
  for (let step = 0; step < 8; step++) {
    const ox = step * frameSize
    ctx.save()
    ctx.beginPath()
    for (let row = 0; row < BALL_SPANS.length; row++) {
      const [from, to] = BALL_SPANS[row]
      ctx.rect(ox + from * q, row * q, (to - from) * q, q)
    }
    ctx.clip()
    ctx.translate(ox + half, half)
    ctx.rotate((step * Math.PI) / 4)
    ctx.drawImage(skin, -skin.width / 2, -skin.height / 2)
    ctx.restore()
  }
  return { canvas, frameSize, half }
}

/** A fixed pick for a tile, so the ground keeps its glyphs as it scrolls past. */
export function hash(x: number, y: number) {
  let h = Math.imul(x + 1013, 374761393) ^ Math.imul(y + 677, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return (h ^ (h >>> 16)) >>> 0
}

