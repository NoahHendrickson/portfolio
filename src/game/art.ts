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

/** The stick figure facing right. `phase` is the run's frame. */
export function figure(pose: Pose, phase = 0, blink = false): Figure {
  const ink: Cell[] = []
  const face: Cell[] = []
  const p = (phase / RUN_FRAMES) * Math.PI * 2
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
  return { ink: ink.map(([x, y]): Cell => [x, Math.min(16, y)]), face: inside }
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

/**
 * One cell of the home texture: an 18-unit tile in a 20-unit cell with a
 * glyph cut clean through it, `size` device px across. `bare` is the glyph
 * alone in the color, with no tile.
 */
export function cellSprite(glyph: number, color: string, size: number, bare = false) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const at = (unit: number) => Math.round((unit * size) / 20)
  const rect = (x: number, y: number, w: number, h: number) => [at(x), at(y), at(x + w) - at(x), at(y + h) - at(y)] as const
  ctx.fillStyle = color
  if (!bare) ctx.fillRect(...rect(1, 1, 18, 18))
  const inset = (20 - GLYPH_SIZE) / 2
  for (const [x, y, w, h] of GLYPHS[glyph].rects) {
    if (bare) ctx.fillRect(...rect(x + inset, y + inset, w, h))
    else ctx.clearRect(...rect(x + inset, y + inset, w, h))
  }
  return canvas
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

/** A fixed pick for a tile, so the ground keeps its glyphs as it scrolls past. */
export function hash(x: number, y: number) {
  let h = Math.imul(x + 1013, 374761393) ^ Math.imul(y + 677, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return (h ^ (h >>> 16)) >>> 0
}

