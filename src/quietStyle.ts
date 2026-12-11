/*
  The quiet project layout's values (Dec 6 2026, the user's pick, "quiet scroll"): media on its own
  backdrop with no card round it, big two-tone text in place of headings, and the smaller close-ups on
  light cards with their text inside. The components are `Quiet.tsx`; kept apart for Fast Refresh.
*/

/**
  The column: a 16:9 clip shows whole with air round it. It takes 72% of the window up to 1944 wide, so
  a 16-inch MacBook gets about 1240 and a 14-inch about 1090 (1400 and 1240 read too big).
*/
export const QUIET_MAX = 'min(100vw - 96px, clamp(900px, min((100svh - 160px) * 16 / 9, 72vw), 1400px))'
export const QUIET_RADIUS = 20
/** A close-up's own corner, inside its light card. */
export const QUIET_INNER_RADIUS = 12
/** The thin border an inset surface runs round its stage. */
export const QUIET_INSET = QUIET_RADIUS - QUIET_INNER_RADIUS
/** Between cards, and between a clip and the cards under it. */
export const QUIET_GAP = 24
/** Between a picture and the text cards that belong to it. */
export const QUIET_TUCK = 12
/** The second tone of the text. */
export const QUIET_SOFT = 'color-mix(in srgb, var(--color-text-primary) 60%, transparent)'
/** The light cards: a step off the page, in either theme. */
export const QUIET_PANEL = 'color-mix(in srgb, var(--color-text-primary) 7%, var(--color-bg-primary))'
export const QUIET_SHADOW = '0 0 0 1px rgb(0 0 0 / 0.14), 0 18px 40px -16px rgb(60 35 10 / 0.38)'
/** A link to a section (`#projects`) stops with its text this far down. */
export const QUIET_SCROLL_STOP = 96

/** The type on the light cards that carry a paragraph (a close-up's card too, Dec 7 2026, the user's ask). */
export const quietCardText = (isMobile: boolean) => ({ fontSize: isMobile ? 18 : 20, lineHeight: 1.45, letterSpacing: '-0.01em' })

export const quietSectionGap = (isMobile: boolean) => (isMobile ? 88 : 168)

/** Splits text after its first sentence (or its first colon), for the two tones. */
export function splitLead(text: string): [string, string] {
  const at = text.search(/[.:?] /)
  return at < 0 ? [text, ''] : [text.slice(0, at + 1), text.slice(at + 1)]
}
