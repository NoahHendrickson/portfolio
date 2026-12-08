/**
 * The dark shell's horizontal rhythm, shared by every page — `App`'s two tabs,
 * the blocks that pad themselves inside them (`Header`, `Experience`), and the
 * full-width project pages (`ProjectStory`, the Invisible studies, `WorkGate`).
 */

/** Page gutter, 120 of the file's 1512 frame. */
export const PAGE_GUTTER = 120

/**
 * The widest tablet the desktop split still runs on (iPad Pro 12.9 landscape).
 * Below the mobile breakpoint (900) the tabs go single-column on a 20px inset
 * and project pages on `PROJECT_MOBILE_PAD`, so this band — 901 to 1366 — is
 * where the desktop geometry has to survive on a screen a third narrower than
 * the frame it was drawn at.
 */
export const TABLET_MAX = 1366

/**
 * Where the Work grid can run three columns. Below this the 14" / 1512 frame
 * keeps the file's two-column 937 panel; from here the panel is allowed to
 * grow and the extra column fills the empty band before the leaf strip.
 */
export const WIDE_MIN = 1680

/**
 * The gutter, held flat at the file's 120 from tablet width up and scaled in
 * proportion below it.
 *
 * A flat 120 a side is 16% of the 1512 frame but a quarter of an iPad's width,
 * and it comes out of the content column twice: at 1024 the Me tab's copy is
 * left on a ~355px measure and the Design tab's cards are squeezed to ~200px
 * each, with the shader strip beside them unaffected. Scaling it against
 * `TABLET_MAX` rather than the frame width means the expression resolves to
 * exactly 120 at every width the desktop layout was actually designed for —
 * nothing above the tablet band moves.
 */
export const pageGutter = () =>
  `min(${PAGE_GUTTER}px, ${((PAGE_GUTTER / TABLET_MAX) * 100).toFixed(3)}vw)`

/**
 * The reference width the gutters centre against — `ProjectStory`'s 1600 cap,
 * the widest page in the site.
 *
 * Every page's content column is some share of the viewport, so past the
 * design width it keeps widening while the copy inside stays on its own
 * measure — the text ends up pinned to the far left of a large empty column.
 * Splitting the slack past this width into the gutters re-centres it.
 *
 * There is deliberately **one** reference width rather than one per page:
 * centring each page against its own content width gave every route a
 * different left edge on a big screen, so the tabs and copy jumped sideways
 * on navigation. Anchoring the formula to `100vw` (not `100%`) keeps it
 * container-independent — the same string yields the same left edge whether
 * the padded block is the full page or a `vw`-sized column. Pages with
 * narrower content keep their own max-widths and left-align to this edge.
 */
export const SHELL_MAX = 1600

/**
 * Horizontal page padding: `pageGutter()` until the viewport passes
 * `SHELL_MAX`, then whatever keeps that reference width centred. Call sites
 * keep their own mobile inset, where there is nothing to centre.
 */
export const shellPad = () =>
  `max(${pageGutter()}, calc((100vw - ${SHELL_MAX}px) / 2))`

/**
 * The widest the centred copy column grows on a large screen. 700 is the
 * stacked-page measure at the 1512 frame; past that the text looked pinned
 * in a widening column, so it follows the viewport a little, then stops.
 */
export const COPY_MAX = 840

/**
 * The centred copy column. Holds `width` through the design width, then
 * follows 45vw up to `COPY_MAX` so the measure opens a little on a big
 * screen without running away.
 */
export const copyMeasure = (width: number, cap = COPY_MAX) =>
  `min(${cap}px, max(${width}px, 45vw))`

/**
 * Inset to either edge of a centred copy column. Uses the same
 * `copyMeasure` as the column itself, so Back and Contact stay on its
 * edges as it grows. Never tighter than `shellPad()`, so on a narrow
 * viewport they stay on the page gutter with the copy (which then fills
 * the column).
 */
export const copyPad = (width: number, cap = COPY_MAX) =>
  `max(${shellPad()}, calc((100vw - ${copyMeasure(width, cap)}) / 2))`

/**
 * Right inset of a left-aligned copy column that starts at `shellPad()`.
 * Same floor as `copyPad`, so Contact sits on the text's right edge until
 * the column fills and both sides collapse to the page gutter.
 */
export const flushTrailingPad = (width: number) =>
  `max(${shellPad()}, calc(100vw - ${width}px - ${shellPad()}))`

/*
  The project pages' frame — the Meridial onboarding study's, shared so every
  project page lines up with every other: one capped column centred on a 48px
  pad (Back, Contact, the intro and every section on its edges), the hero
  breaking out of it, and each section's heading and copy flush left on a
  880 measure.
*/
/** The project pages' column. */
export const PROJECT_MAX = 1160
/** The measure for a project page's copy — every section's heading and body. */
export const PROJECT_COPY_MAX = 880
/**
 * A project page's section copy — 16px at every width (Nov 4 2026; it ran the
 * intro's 20 / 18 `body-xl` until then). The intro description keeps `body-xl`.
 */
export const PROJECT_BODY = {
  fontSize: 'var(--text-section-body)',
  fontWeight: 400,
  lineHeight: 1.5,
  letterSpacing: '0',
} as const
/** How wide a hero runs past the column. */
export const PROJECT_WIDE_MAX = 1320
/** Between a project page's sections, and from a section's copy to its media. */
export const PROJECT_SECTION_GAP = { desktop: 160, mobile: 96 } as const
export const PROJECT_STACK_GAP = { desktop: 64, mobile: 40 } as const

/**
 * A project page's horizontal padding on desktop: 48, or whatever centres
 * `PROJECT_MAX`. Mobile pages use `PROJECT_MOBILE_PAD`.
 */
export const projectPad = () => `max(48px, calc((100vw - ${PROJECT_MAX}px) / 2))`

/**
 * A hero that breaks out of the column to `PROJECT_WIDE_MAX`, centred on it and
 * never closer than 48 to the viewport. Spread onto a block that is a direct
 * child of the column (so `100%` is the column). Preflight caps an `img` at its
 * container, hence `maxWidth: 'none'`.
 */
export const projectWide = () => {
  const width = `min(${PROJECT_WIDE_MAX}px, calc(100vw - 96px))`
  return {
    width,
    maxWidth: 'none',
    marginLeft: `calc((100% - ${width}) / 2)`,
    alignSelf: 'flex-start',
  } as const
}

/**
 * Project-page gutter below 900. Display titles wrap against the glass on the
 * 20px the tabs use, so these full-bleed pages take a step up. Header reads
 * the same value via `barInset` so Back / Contact stay on the copy's edge.
 */
export const PROJECT_MOBILE_PAD = '32px'

/**
 * The home rail's cream spine, glued to the viewport's left edge. Home centres
 * its panel on the dark area to the spine's right, so `App` needs the width
 * as well as `HomeRail`.
 */
export const RAIL_SPINE = 48

/**
 * How the Hi tab's project bento is drawn (`rounded` since Nov 9 2026; `ruled`
 * was on trial from Nov 5). `ruled` squares the cards off and divides them with 1px rules instead of gaps — the
 * horizontal ones running the whole width of the dark area, from the rail's
 * spine to the viewport's right edge, with the four-leaf mark at every point a
 * rule meets the centre one. `rounded` is the staggered bento with 16px
 * corners and the hover ring.
 */
export const HOME_BENTO: 'ruled' | 'rounded' = 'rounded'

/**
 * Which project list Hi runs (Nov 30 2026, on trial): `featured` puts five
 * projects in a two-column bento at their usual size (no3y Code, the three
 * Invisible studies, D2 Conflux) and the rest under them as small squares,
 * three to a row; `bento` is every project in the staggered bento, drawn the
 * `HOME_BENTO` way. `HOME_BENTO` only applies under `bento`.
 */
export const HOME_LAYOUT: 'featured' | 'bento' = 'featured'

/**
 * How a project page's hero shows on a phone (Nov 30 2026, on trial): on, the whole picture runs
 * two screens wide in a sideways scroller that snaps between its left and right halves
 * (`PhoneSwipe`); off, the hand-set crop that fills one screen (`PhoneCrop`).
 */
export const PHONE_HERO_SWIPE = true

/**
 * Whether Hi's first screen carries the pixel texture (`HomeTexture`, Nov 11
 * 2026): the Texture tab's Landing preset, its edge coming in from the
 * window's right side (and, with `HOME_WORDMARK`, the "no3y" wordmark).
 */
export const HOME_TEXTURE = true

/**
 * Draws Hi's "no3y" wordmark into the texture (Nov 11 2026): the texture's
 * canvas spans the whole first screen, its Edge kept to the strip right of the
 * copy, and the word laid into the same grid at the screen's foot, left of the
 * Edge with the `y` running into it, so it takes the patches, streaks and
 * stir. Off, the faint solid `LogoWatermark` shows over the texture instead.
 */
export const HOME_WORDMARK = true

/**
 * How no3y Code's page is laid out (Dec 6 2026, the user's pick of the project page mockups; the other
 * projects took it Dec 7): `quiet` sets its media straight on the page on their own
 * backdrops, with two-tone text and light cards for the close-ups (`Quiet.tsx`,
 * `No3yQuietSections.tsx`); `curved` is the curved cards every project page ran before.
 */
export const NO3Y_STYLE: 'quiet' | 'curved' = 'quiet'

/**
 * Which home page `/` renders (Dec 4 2026, on trial on `t3/scrolling-project-flipboard-redesign`):
 * `scroll` is one page with no tabs (`ScrollHome`): the copy held on the left while the projects'
 * mockups scroll past on the right, the headline flipping like a departures board to each project's
 * as it arrives. `tabs` is the vertical-tab home with the rail.
 */
export const HOME_STYLE: 'scroll' | 'tabs' = 'scroll'

/**
 * How `FlipText` changes the scrolling home's headline and lines (Dec 4 2026, on trial):
 * `texture` covers each changing letter for a beat with one of the home texture's cells (a
 * tile with a glyph cut in, a bare glyph or a solid square, in a landing color), washing left
 * to right and clearing onto the new letter; `flap` flips each letter like a departures board;
 * `texture-flap` (the default since the same evening) flips like `flap` but through texture cells
 * in place of random letters, the letters starting at random across the line rather than left to right.
 */
export const FLIP_STYLE: 'flap' | 'texture' | 'texture-flap' = 'texture-flap'
