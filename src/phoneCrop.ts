import type { CSSProperties } from 'react'

/**
 * A mockup's crop on a phone (Nov 30 2026): the part of the picture to show, as shares of its width
 * and height. A window on a wallpaper fitted to a phone's width drew its UI text at 3 to 5px, so on
 * phone widths each mockup shows this region instead, filling its frame (`PhoneCrop`). Each is set by
 * hand off the image (for a clip, off frames across its whole length), so nothing it's about is cut.
 */
export type PhoneCropRect = { x: number; y: number; w: number; h: number }

/** The cropped frame's ratio, as a CSS `aspect-ratio`, for a picture of `aspect` (width / height). */
export function cropAspect(crop: PhoneCropRect, aspect: number): string {
  return `${(crop.w * aspect).toFixed(4)} / ${crop.h.toFixed(4)}`
}

/** A box holding the whole picture, placed so `crop` fills its (cropped) container. */
export function cropInner(crop: PhoneCropRect): CSSProperties {
  return {
    position: 'absolute',
    left: `${(-crop.x / crop.w) * 100}%`,
    top: `${(-crop.y / crop.h) * 100}%`,
    width: `${100 / crop.w}%`,
    height: `${100 / crop.h}%`,
  }
}

/** Parses a CSS ratio such as `16 / 9` or `2560/1440` to a number. */
export function ratioOf(aspect: string): number {
  const [w, h] = aspect.split('/').map((n) => Number(n.trim()))
  return h ? w / h : w
}

/**
 * A window on a wallpaper is cropped to the window plus an even band of the wallpaper round it,
 * about 8px a side on a 390 phone (`bandAround`), so its own corners and shadow show and no sliver
 * of wallpaper is left at only one edge (Nov 30 2026: a crop just inside the window put the card's
 * corners over its traffic lights, and left uneven slivers top and bottom).
 */
const BAND = 8 / 390
/**
 * `win` is the window's box as shares of the picture; `aspect` the picture's width / height; `screens`
 * how many screens wide the crop draws (2 in the hero's swipe, `PhoneSwipe`), so the band stays ~8px.
 */
export function bandAround(win: PhoneCropRect, aspect: number, screens = 1): PhoneCropRect {
  const band = BAND / screens
  const bx = (band * win.w) / (1 - 2 * band)
  const by = bx * aspect
  return { x: win.x - bx, y: win.y - by, w: win.w + 2 * bx, h: win.h + 2 * by }
}

/**
 * The no3y Code clips share one frame (2560 × 1440): the window at x 0.116 to 0.884, y 0.062 to
 * 0.938 once each clip's camera has pulled back, measured off 24 frames across each (the zoomed
 * stretches stay inside it).
 */
export const NO3Y_WINDOW_CROP: PhoneCropRect = bandAround({ x: 0.116, y: 0.062, w: 0.768, h: 0.876 }, 16 / 9)
/** The hero and the theme slider's three pictures (one frame): the window at x 0.122 to 0.878, y 0.069 to 0.932. */
export const NO3Y_HERO_CROP: PhoneCropRect = bandAround({ x: 0.122, y: 0.069, w: 0.756, h: 0.863 }, 16 / 9)
/** The same window two screens wide, in the hero's swipe (`PhoneSwipe`). */
export const NO3Y_HERO_SWIPE: PhoneCropRect = bandAround({ x: 0.122, y: 0.069, w: 0.756, h: 0.863 }, 16 / 9, 2)

/** A wide mockup's width in the phone lightbox (`TapToEnlarge`): about a laptop's view of it, to pan. */
export const PHONE_ENLARGE_WIDTH = 1100
