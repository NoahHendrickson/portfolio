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
 * The no3y Code captures share one frame (2560 × 1440): the window from about x 0.11 to 0.88 and
 * y 0.05 to 0.97 on the wallpaper, in the stills and through every clip once its camera has pulled
 * back (the zoomed stretches stay inside it). A phone shows the window alone, edge to edge.
 */
export const NO3Y_WINDOW_CROP: PhoneCropRect = { x: 0.117, y: 0.05, w: 0.764, h: 0.91 }
/** The hero and the theme slider's three pictures (one frame): the window at x 0.121 to 0.875, y 0.069 to 0.93. */
export const NO3Y_HERO_CROP: PhoneCropRect = { x: 0.121, y: 0.069, w: 0.754, h: 0.861 }

/** A wide mockup's width in the phone lightbox (`TapToEnlarge`): about a laptop's view of it, to pan. */
export const PHONE_ENLARGE_WIDTH = 1100
