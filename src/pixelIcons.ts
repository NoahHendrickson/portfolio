import { HEART_ROWS } from './pixelFaces'

/**
 * For an icon leading a trigger set with `iconAlign="baseline"`: sat on the
 * baseline, an icon taller than the capitals towers over them, so this drops
 * it by half its overhang to centre it on the cap height (Geist's ~0.7em).
 * In `em`, so it holds if the body size changes.
 */
export function capCentre(size: number) {
  return `translateY(calc((${size}px - 0.7em) / 2))`
}

/**
 * The pixel icons ahead of the About me previews (Dec 10 2026, the user's ask:
 * all in the heart's pixel style): 7 rows tall, 2px a square like the rail's
 * glyphs, `#` the colour and `+` a lighter shine at the upper left.
 */
export type PixelIconArt = { rows: string[]; ink: Record<string, string> }
export const PIXEL_SQUARE = 2

/** "Onboarding flows": the heart, in Meridial's magenta (the onboarding page's accent). */
export const HEART_ICON: PixelIconArt = { rows: HEART_ROWS, ink: { '#': '#cb52b9', '+': '#e5a8dc' } }

/** "AI training interfaces": a sparkle, in a violet off Synapse's card. */
export const SPARKLE_ICON: PixelIconArt = {
  rows: ['...#...', '...#...', '..+##..', '#+#####', '..###..', '...#...', '...#...'],
  ink: { '#': '#8b5cf6', '+': '#c4b5fd' },
}

/** "Design systems": a component mark (four diamonds), in no3y Code's green. */
export const COMPONENT_ICON: PixelIconArt = {
  rows: ['...#...', '..+##..', '.#.#.#.', '+##.###', '.#.#.#.', '..###..', '...#...'],
  ink: { '#': '#26b846', '+': '#8be39e' },
}

/** The magnifying glass leads Explore & Apply alongside the heart and sparkle. */
export const SEARCH_ICON: PixelIconArt = {
  rows: ['.###...', '#+oo#..', '#ooo#..', '#ooo#..', '.####..', '....##.', '.....##'],
  ink: { '#': '#109769', '+': '#f0fff4', o: '#82e0b6' },
}
