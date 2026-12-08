import type { GlyphBox } from './brandArt'

/*
  The split-flap fold drawn on one canvas (`FlapBoard` in `FlipText.tsx`, Dec 7 2026).
  Each flipping letter used to be two elements turning in CSS 3D, and the browser gives
  every one of those a layer of its own, plus one to each neighbour it overlaps: a line
  mid-flip was dozens of layers to manage a frame, most of what made scrolling the home
  page stutter. This draws the same fold (the same perspective, easing and clipping) into
  one canvas laid over the line, and the line goes back to plain text once it has landed.

  A face is drawn once into an atlas when a cell turns to it, then the fold copies it out
  in thin rows, each widened as much as the perspective brings it toward you. A fold
  erases what's under it rather than painting the page's color, so it works on any ground.
*/

/** ms each half takes to fold. */
const HALF_MS = 55
/** The fold's `perspective()`, in em. */
const DEPTH = 3
/** ms a line keeps its canvas after a change, for the next one. */
const KEEP_MS = 5000

export type CoverFace = { kind: 'tile' | 'ink' | 'solid'; boxes: GlyphBox[]; color: string }
export type PictureFace = { image: HTMLImageElement | null }
export type FlapFace = string | CoverFace | PictureFace

/** One cell's face box in the canvas's own pixels, and where its two faces sit in the atlas. */
type Slot = { x: number; y: number; w: number; half: number; left: number; width: number; mid: number; atlasX: number }

/** `cubic-bezier(0.42, 0, 1, 1)`, CSS's `ease-in`. */
function easeIn(x: number) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  let lo = 0
  let hi = 1
  for (let i = 0; i < 14; i++) {
    const s = (lo + hi) / 2
    const at = 1.26 * (1 - s) * (1 - s) * s + 3 * (1 - s) * s * s + s * s * s
    if (at < x) lo = s
    else hi = s
  }
  const s = (lo + hi) / 2
  return 3 * (1 - s) * s * s + s * s * s
}
/** Screen px from the middle of a line down to its baseline, read off the page once for each font and size. */
const baselines = new Map<string, number>()
function baseline(host: HTMLElement, key: string) {
  const known = baselines.get(key)
  if (known !== undefined) return known
  const line = document.createElement('span')
  line.style.cssText = 'position:absolute;top:0;left:0;visibility:hidden;white-space:pre'
  const foot = document.createElement('span')
  foot.style.cssText = 'display:inline-block;width:0;height:0'
  line.append('x', foot)
  host.append(line)
  const box = line.getBoundingClientRect()
  const drop = foot.getBoundingClientRect().bottom - (box.top + box.height / 2)
  line.remove()
  // Until the site's own font is in, this is the fallback's.
  if (document.fonts.status === 'loaded') baselines.set(key, drop)
  return drop
}

/** Grows a canvas to at least this size; never shrinks it, since every resize is a new buffer. */
function fit(canvas: HTMLCanvasElement, width: number, height: number) {
  if (canvas.width < width) canvas.width = width
  if (canvas.height < height) canvas.height = height
}

const easeOut = (x: number) => 1 - easeIn(1 - x)

export class FlapCanvas {
  private ctx: CanvasRenderingContext2D
  private ink: CanvasRenderingContext2D
  private slots: Slot[] = []
  private rowHeight = 0
  private em = 0
  private color = ''
  private font = ''
  private rise = 0
  private idle = 0

  private host: HTMLElement
  private canvas: HTMLCanvasElement
  private atlas: HTMLCanvasElement

  /** The atlas has to be in the page too: a canvas takes the site's font smoothing from where it sits. */
  constructor(host: HTMLElement, canvas: HTMLCanvasElement, atlas: HTMLCanvasElement) {
    this.host = host
    this.canvas = canvas
    this.atlas = atlas
    this.ctx = canvas.getContext('2d')!
    this.ink = atlas.getContext('2d')!
  }

  /** Reads where each cell sits and sizes the canvas round them all. The atlas comes back empty. */
  measure(cells: HTMLElement[]) {
    const { canvas, host } = this
    const style = getComputedStyle(host)
    const size = parseFloat(style.fontSize)
    canvas.style.display = 'block'
    canvas.style.left = '0px'
    canvas.style.top = '0px'
    canvas.style.width = '100px'
    // Screen px to a CSS px here: a parent can shrink the line with `zoom`.
    const probe = canvas.getBoundingClientRect()
    const zoom = probe.width / 100 || 1
    const boxes = cells.map((cell) => cell.getBoundingClientRect())
    const scale = window.devicePixelRatio || 1
    const em = size * zoom
    const padX = 0.08 * em
    const padY = 0.12 * em
    const left = Math.floor((Math.min(...boxes.map((b) => b.left)) - 0.5 * em) * scale)
    const top = Math.floor((Math.min(...boxes.map((b) => b.top)) - 0.5 * em) * scale)
    const right = Math.ceil((Math.max(...boxes.map((b) => b.right)) + 0.5 * em) * scale)
    const bottom = Math.ceil((Math.max(...boxes.map((b) => b.bottom)) + 0.5 * em) * scale)

    let atlasX = 0
    let tallest = 0
    this.slots = boxes.map((box) => {
      const fx = (box.left - padX) * scale - left
      const fy = (box.top - padY) * scale - top
      const width = (box.width + 2 * padX) * scale
      const height = (box.height + 2 * padY) * scale
      const x = Math.floor(fx)
      const mid = fy + height / 2
      const half = Math.ceil(height / 2)
      const w = Math.ceil(fx + width) - x
      const slot = { x, y: Math.round(mid) - half, w, half, left: fx - x, width, mid: mid - (Math.round(mid) - half), atlasX }
      atlasX += w + 2
      tallest = Math.max(tallest, half * 2)
      return slot
    })
    this.rowHeight = tallest + 2
    window.clearTimeout(this.idle)
    fit(this.atlas, atlasX, this.rowHeight * 2)
    fit(canvas, right - left, bottom - top)
    canvas.style.width = `${canvas.width / scale / zoom}px`
    canvas.style.height = `${canvas.height / scale / zoom}px`
    canvas.style.left = `${(left / scale - probe.left) / zoom}px`
    canvas.style.top = `${(top / scale - probe.top) / zoom}px`

    this.em = em * scale
    this.color = style.color
    this.font = `${style.fontStyle} ${style.fontWeight} ${this.em}px ${style.fontFamily}`
    this.rise = baseline(host, `${this.font} ${style.lineHeight}`) * scale
  }

  /** Draws `face` into one of the cell's two places in the atlas. */
  load(index: number, row: number, face: FlapFace) {
    const { ink, em } = this
    const slot = this.slots[index]
    const height = slot.half * 2
    const x0 = slot.atlasX
    const y0 = row * this.rowHeight
    ink.clearRect(x0, y0, slot.w + 1, height + 1)
    if (face === '' || face === ' ') return
    const cx = x0 + slot.left + slot.width / 2
    const cy = y0 + slot.mid
    ink.save()
    ink.beginPath()
    ink.rect(x0, y0, slot.w, height)
    ink.clip()
    if (typeof face === 'string') {
      ink.font = this.font
      ink.fillStyle = this.color
      ink.fillText(face, cx - ink.measureText(face).width / 2, Math.round(cy + this.rise))
    } else if ('image' in face) {
      // `.flap-picture`: a circle with its gap after it, the two centred together.
      const d = 1.04 * em
      const px = cx - 0.62 * em
      if (face.image?.complete && face.image.naturalWidth) {
        ink.beginPath()
        ink.arc(px + d / 2, cy, d / 2, 0, Math.PI * 2)
        ink.clip()
        ink.imageSmoothingQuality = 'high'
        ink.drawImage(face.image, px, cy - d / 2, d, d)
      }
    } else {
      // `.tflip-cover`, its edges on whole pixels.
      const w = Math.max(slot.width - 0.06 * em, 0.42 * em)
      const h = 0.8 * em
      const mid = cy - 0.04 * em
      ink.fillStyle = face.color
      if (face.kind !== 'ink') {
        const x = Math.round(cx - w / 2)
        const y = Math.round(mid - h / 2)
        ink.fillRect(x, y, Math.round(cx + w / 2) - x, Math.round(mid + h / 2) - y)
      }
      if (face.kind !== 'solid') {
        if (face.kind === 'tile') ink.globalCompositeOperation = 'destination-out'
        const unit = Math.min(w, h) / 18
        for (const box of face.boxes) {
          const x = Math.round(cx + (box.x - 8) * unit)
          const y = Math.round(mid + (box.y - 8) * unit)
          ink.fillRect(x, y, Math.round(cx + (box.x + box.w - 8) * unit) - x, Math.round(mid + (box.y + box.h - 8) * unit) - y)
        }
      }
    }
    ink.restore()
  }

  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
  }

  /** A landed cell, its face whole. */
  rest(index: number, row: number) {
    const s = this.slots[index]
    this.ctx.drawImage(this.atlas, s.atlasX, row * this.rowHeight, s.w, s.half * 2, s.x, s.y, s.w, s.half * 2)
  }

  /** A cell `ms` into turning from the face in `from` to the one in `to`. */
  fold(index: number, from: number, to: number, ms: number) {
    const s = this.slots[index]
    const { half, w, x, y, atlasX } = s
    const fromY = from * this.rowHeight
    const toY = to * this.rowHeight
    this.ctx.drawImage(this.atlas, atlasX, toY, w, half, x, y, w, half)
    this.ctx.drawImage(this.atlas, atlasX, fromY + half, w, half, x, y + half, w, half)
    if (ms < HALF_MS) this.turn(s, fromY, -1, easeIn(ms / HALF_MS))
    else this.turn(s, toY, 1, 1 - easeOut((ms - HALF_MS) / HALF_MS))
  }

  /** One half turned `share` of the way to edge-on, about the cell's middle: the top half (-1) or the bottom (1). */
  private turn(s: Slot, atlasY: number, side: 1 | -1, share: number) {
    const { half, w, x, y, atlasX } = s
    const angle = (share * Math.PI) / 2
    const sin = Math.sin(angle)
    const cos = Math.cos(angle)
    const depth = DEPTH * this.em
    const middle = y + half
    const centre = x + w / 2
    const widest = depth / (depth - half * sin)
    const rows = Math.min(half, Math.max(4, Math.ceil((w * (widest - 1)) / 2)))
    let near = 0
    let edge = 0
    for (let i = 1; i <= rows; i++) {
      const far = Math.round((half * i) / rows)
      const reach = Math.round((far * cos * depth) / (depth - far * sin))
      if (reach > edge) {
        const grown = (w * depth) / (depth - ((near + far) / 2) * sin)
        const dx = centre - grown / 2
        const dy = side < 0 ? middle - reach : middle + edge
        const sy = atlasY + (side < 0 ? half - far : half + near)
        this.ctx.clearRect(dx, dy, grown, reach - edge)
        this.ctx.drawImage(this.atlas, atlasX, sy, w, far - near, dx, dy, grown, reach - edge)
        edge = reach
        near = far
      }
    }
  }

  /** Puts the canvas away, and gives its memory back once the line has sat still a while. */
  release() {
    this.canvas.style.display = 'none'
    window.clearTimeout(this.idle)
    this.idle = window.setTimeout(() => {
      this.canvas.width = this.canvas.height = 0
      this.atlas.width = this.atlas.height = 0
    }, KEEP_MS)
  }
}
