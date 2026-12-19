import { lazy, Suspense } from 'react'
import { ArrowRight } from '@phosphor-icons/react'
import AppLink from '../AppLink'
import { glow } from '../glow'
import { useInView } from '../hooks/useInView'
import { NO3Y_CARD, WORK_FILTERS, type WorkCard } from '../data/workCards'
import { VARIANTS } from '../design-system/buttonStyles'
import { color, control, radius, space, type } from '../design-system/tokens'
import { MOBILE_WIDTH_QUERY } from '../hooks/useIsMobile'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { MARK, MARK_INK } from '../introTimeline'
import { HOME_BENTO, HOME_LAYOUT } from '../layout'
import Reveal from './Reveal'

/**
 * Every project under the Hi tab's copy, as a two-column bento (Nov 4 2026;
 * it ran one to a row until then) — the layout of a reference the user
 * shared, not its style. Each card is tuned on its own in `TUNES`: its shape,
 * and how its art fills it. `cover` fills the card and crops, optionally
 * zoomed in on a point (no3y Code's sidebar); `inset` sets the art smaller on
 * a fill of its own backdrop colour, so the background still runs the whole
 * card (D2 Conflux's window). Cards drop into whichever column
 * is shorter, so the columns stagger. On a screen with a mouse the title and
 * a View pill rise over the art's foot on hover or keyboard focus
 * (`.home-project-*` in `index.css`); touch puts the caption under the art.
 * Mobile is one column, the cards keeping their shapes (`rounded`); `ruled`
 * keeps the two columns, edge to edge. Either way a phone shows the art alone,
 * with no caption.
 *
 * no3y Code leads, then the rest in All's order from the old Work tab
 * (`WORK_FILTERS[0]`).
 *
 * Since Nov 30 2026 (`HOME_LAYOUT`, on trial) only five projects run in the
 * bento (`FEATURED_PLACEMENT`); the rest follow as small squares, four to a
 * row, each with its own square crop (`SQUARE_TUNES`). On a phone all of them
 * are squares in one even grid, two across on a 12 gap (`PHONE_GAP`).
 */

const HOVER_QUERY = '(hover: hover) and (pointer: fine)'

/**
 * no3y Code, then All's order — except that Apply comes ahead of Synapse
 * (Nov 5 2026), so the two trade places.
 */
const CARDS: WorkCard[] = (() => {
  const cards = [NO3Y_CARD, ...WORK_FILTERS[0].cards.filter((card) => card !== NO3Y_CARD)]
  const synapse = cards.findIndex((card) => card.href === '/work/invisible/synapse')
  const apply = cards.findIndex((card) => card.href === '/work/invisible/apply')
  if (synapse >= 0 && apply >= 0) [cards[synapse], cards[apply]] = [cards[apply], cards[synapse]]
  return cards
})()

/** The art a row shows, and the box it sits in. */
type RowArt = { src: string; srcSet?: string; alt: string; aspect: string }

/** The exports' own box (452.5 × 250 at 2x). */
const CARD_ASPECT = '905 / 500'

/**
 * no3y Code's page hero (`hero-fluted`, the card's own art), at its 16 / 9
 * with its cuts, so `sizes` picks the one that draws near 1:1.
 */
const NO3Y_ART: RowArt = {
  src: NO3Y_CARD.art.src,
  srcSet: NO3Y_CARD.art.srcSet,
  alt: NO3Y_CARD.art.alt,
  aspect: '16 / 9',
}

function rowArt(card: WorkCard): RowArt {
  if (card === NO3Y_CARD) return NO3Y_ART
  const whole = card.art.whole
  return {
    src: whole?.src ?? card.art.src,
    srcSet: whole?.srcSet ?? card.art.srcSet,
    alt: card.art.alt,
    aspect: CARD_ASPECT,
  }
}

/**
 * The art's corner: 24 (16 until Dec 2 2026, when the user wanted them rounder).
 * A phone keeps 16, since its squares are about half as wide.
 */
const CARD_RADIUS = radius['2xl']
const PHONE_CARD_RADIUS = radius.xl
/**
 * The hover ring: 1px wide (2 at first), 4px off the art (2 read too tight), so
 * its outer edge sits 5 out.
 */
const RING_WIDTH = 1
const RING_REACH = 5
/**
 * Which ring the cards wear: `cream` (Nov 4 2026, on trial) is one ring in the
 * site's cream with a soft cream glow on every card; `gradient` is each card's
 * own colours (`ring` in `TUNES`), the first version.
 */
const RING_STYLE: 'cream' | 'gradient' = 'cream'
const CREAM = 'var(--color-bg-cream)'
const CREAM_GLOW = 'color-mix(in srgb, var(--color-bg-cream) 18%, transparent)'

/**
 * A framed inset's edge: the D2 Conflux page's window hairline (white 10%),
 * drawn as an outline just inside the window so it reads on the dark panel
 * rather than vanishing into the yellow, and a lighter drop than the page's
 * (`0 16px 40px -12px` at 55%).
 */
const WINDOW_FRAME: React.CSSProperties = {
  outline: '1px solid rgb(255 255 255 / 0.1)',
  outlineOffset: '-1px',
  boxShadow: '0 8px 24px -8px rgb(0 0 0 / 0.35)',
}

/** Width over height, off a CSS `a / b` ratio. */
function ratio(aspect: string) {
  const [w, h] = aspect.split('/').map(Number)
  return w / h
}

/**
 * How one card shows its art. `shape` is the card's own ratio.
 * - `cover` fills the card and crops. `focus` is the point of the art that
 *   stays put (an `object-position`, so `0% 0%` holds the top-left corner),
 *   and `zoom` scales in about it.
 * - `inset` sits the art `width` across the card (a share of its width; over
 *   100% crops the art's own backdrop margin), on `bg`, the art's backdrop
 *   colour read off its edge pixels, so the seam doesn't show. `bottom` seats
 *   it on the card's floor, for the windows the exports already run off their
 *   foot; `center` floats it.
 */
type Tune = {
  shape: string
  art?: RowArt
  /**
   * The hover ring's gradient stops, read off the card's art (its plate and the
   * mockup's own colours), brightened where the art is dark so the ring shows
   * on the page.
   */
  ring?: string[]
} & (
  | { fit: 'cover'; focus?: string; zoom?: number }
  | {
      fit: 'inset'
      bg: string
      width: number
      anchor: 'center' | 'bottom'
      /**
       * Draws the window's edge in CSS (`WINDOW_FRAME`) — for art cut down to
       * the bare window, square-cornered, rather than one with its frame baked.
       */
      frame?: boolean
    }
)

/**
 * Each card's shape and fill, keyed by its href. The shapes run tall, wide and
 * square in turn down each column; `PLACEMENT` puts no3y Code, Apply, Noey brand
 * and How to PC on the left.
 */
const TUNES: Record<string, Tune> = {
  // In on the sidebar of the page's hero (Nov 30 2026): the window's top-left
  // corner with about the same wallpaper above and beside it, the nav rows,
  // Projects and the first thread groups down the card, cut just above
  // Working and just short of the composer. The ring is the wallpaper's
  // purple (lifted), orange and yellow.
  '/work/no3y-code': { ring: ['#a46be0', '#f49657', '#e8c147'], shape: '4 / 5', fit: 'cover', focus: '13% 3%', zoom: 1.5 },
  // The windows sit smaller on their plates, running off the card's floor.
  '/work/invisible/onboarding': { ring: ['#aa6aa4', '#cb52b9', '#f3d9ef'], shape: '3 / 2', fit: 'inset', bg: '#aa6aa4', width: 105, anchor: 'bottom' },
  // The builds window alone (`card-d2-window.jpg`, cut inside the export's
  // baked stroke with its rounded top corners squared off), framed in CSS the
  // way the D2 Conflux page frames its windows. 79.5% is where the window sat
  // in the whole export at 116%.
  '/work/stat-builder': {
    ring: ['#fed65a', '#ffb347', '#8fa3c4'],
    shape: '5 / 4',
    fit: 'inset',
    bg: '#fed65a',
    width: 79.5,
    anchor: 'bottom',
    frame: true,
    art: {
      src: '/work/bento/card-d2-window.jpg',
      srcSet:
        '/work/bento/card-d2-window-620.jpg 620w, /work/bento/card-d2-window-890.jpg 890w, /work/bento/card-d2-window.jpg 1240w',
      alt: 'D2 Conflux: the builds column, a list of stat builds, on yellow',
      aspect: '1240 / 920',
    },
  },
  // The plate is a gradient with dark corners baked in, so it crops: the
  // zoomed export, held on the prompt and Response A's annotate tip.
  '/work/invisible/synapse': { ring: ['#b48be0', '#7a4f9e'], shape: '4 / 5', fit: 'cover', focus: '0% 0%' },
  // The Explore list, from the nav rail to the selected (pink) project.
  '/work/invisible/apply': { ring: ['#d3efff', '#9fd4f5', '#cb52b9'], shape: '1 / 1', fit: 'cover', focus: '14% 0%' },
  '/work/pixel-art': { ring: ['#c3a918', '#fa3c00'], shape: '3 / 2', fit: 'inset', bg: '#2a2a2e', width: 100, anchor: 'center' },
  // The pattern carries on past any crop; LIME stays centred.
  '/work/nacho-box': { ring: ['#f9f18f', '#9be15d'], shape: '1 / 1', fit: 'cover' },
  '/work/how-to-pc': { ring: ['#00a2a2', '#de1440'], shape: '1 / 1', fit: 'inset', bg: '#00a2a2', width: 110, anchor: 'center' },
  // Drawn live (`LIVE_ART`) on the page's opposite colour, so `fit` only sizes the box. The ring
  // sits on the page, so it is the chips' teal, sky and violet at their mid steps, which read on both.
  '/work/thinking-states': { ring: ['#14b8a6', '#0ea5e9', '#8b5cf6'], shape: '3 / 2', fit: 'cover' },
  // The g alone, drawn for the card at its own 3 / 2. The ring is the magenta and white.
  '/work/cinnabar-sans': { ring: ['#771345', '#ffffff'], shape: '3 / 2', fit: 'cover' },
  // Made for the card at 4 / 5: the Today screen in an iPhone rising from the foot on electric blue.
  '/work/cinnabars': {
    ring: ['#2f5bff', '#f2f0eb'],
    shape: '4 / 5',
    fit: 'cover',
    art: {
      src: '/work/cinnabars/card-thumbnail.webp',
      alt: 'Cinnabars: the Today screen in an iPhone on electric blue, showing logged muscle-group pills and days since each group was last trained',
      aspect: '1200 / 1500',
    },
  },
  // Made for the card at its own 3 / 2, so it fills it whole. The ring is the leaf colours.
  '/work/noey-brand': {
    ring: ['#26b846', '#fcb01a', '#f95b1c', '#44aaf8'],
    shape: '3 / 2',
    fit: 'cover',
    art: {
      src: '/work/brand/card-thumbnail-edge.webp',
      alt: 'Noey brand: the leaf mark and word on a dark surface with the moving texture, glyph tiles, and two bright social posts in a notch',
      aspect: '1500 / 1000',
    },
  },
}

// The animation engine is only needed for a card in the last section.
const ChipShowcase = lazy(() => import('./thinking/ChipShowcase'))

function ChipPreview({ wide }: { wide: boolean }) {
  const [ref, near] = useInView<HTMLDivElement>('1600px')
  return (
    <div ref={ref} style={{ position: 'absolute', inset: 0, background: color.bg.inverse }}>
      {near && (
        <Suspense fallback={null}>
          <ChipShowcase wide={wide} />
        </Suspense>
      )}
    </div>
  )
}

/** Cards drawn live in place of their art: Thinking States' chips run on the card itself. */
const LIVE_ART: Record<string, (wide: boolean) => React.ReactNode> = {
  '/work/thinking-states': (wide) => <ChipPreview wide={wide} />,
}

const DEFAULT_TUNE: Tune = { shape: '5 / 4', fit: 'cover' }

function tuneFor(card: WorkCard): Tune {
  const tune = TUNES[card.href] ?? DEFAULT_TUNE
  // Synapse crops the zoomed export (the window from its top-left) rather
  // than the whole one.
  if (card.href === '/work/invisible/synapse' && card.art.whole) {
    return { ...tune, art: { src: card.art.src, srcSet: card.art.srcSet, alt: card.art.alt, aspect: '1392 / 769' } }
  }
  return tune
}

type Placed = { card: WorkCard; tune: Tune }

/**
 * Which column each card sits in, top to bottom. Pinned rather than dropped
 * into the shorter column: that greedy fill put Synapse second on the left and
 * Apply third on the right, and the two were swapped by hand (Nov 5 2026),
 * which the greedy fill can't give without reshuffling everything under them.
 * Each card keeps its own shape; Apply went square and Synapse 4 / 5 the same
 * day, so the two columns end about level again. A card missing from both (a
 * new one) goes to the shorter column.
 */
const PLACEMENT: [string[], string[]] = [
  // The brand page (Nov 12 2026) after Apply: at 3 / 2 it leaves the columns closest to level.
  ['/work/no3y-code', '/work/invisible/apply', '/work/noey-brand', '/work/how-to-pc'],
  [
    '/work/invisible/onboarding',
    '/work/stat-builder',
    '/work/thinking-states',
    // Cinnabar Interface (Nov 25 2026) here: at 3 / 2 the right column ends closest to the left.
    '/work/cinnabar-sans',
    '/work/invisible/synapse',
    '/work/pixel-art',
    '/work/nacho-box',
  ],
]

function columns(
  cards: WorkCard[],
  placement: [string[], string[]] = PLACEMENT,
  tune: (card: WorkCard) => Tune = tuneFor,
): [Placed[], Placed[]] {
  const byHref = new Map(cards.map((card) => [card.href, card]))
  const cols = placement.map((hrefs) =>
    hrefs.flatMap((href) => {
      const card = byHref.get(href)
      return card ? [{ card, tune: tune(card) }] : []
    }),
  ) as [Placed[], Placed[]]
  const height = (col: Placed[]) => col.reduce((sum, { tune }) => sum + 1 / ratio(tune.shape), 0)
  for (const card of cards) {
    if (placement.some((hrefs) => hrefs.includes(card.href))) continue
    cols[height(cols[0]) <= height(cols[1]) ? 0 : 1].push({ card, tune: tune(card) })
  }
  return cols
}

const COLUMNS = columns(CARDS)

/**
 * The `featured` layout (`HOME_LAYOUT`, Nov 30 2026): the five projects the
 * page leads on, in the bento at no more than their bento size, then the rest
 * as small squares. Each featured card keeps its bento shape except Synapse,
 * which goes from 4 / 5 to 4 / 3 so the columns end level with five cards: at
 * the 1000 panel the left runs 610 + 24 + 488 = 1122, the right
 * 325 + 24 + 390 + 24 + 366 = 1129.
 */
const FEATURED_PLACEMENT: [string[], string[]] = [
  ['/work/no3y-code', '/work/invisible/apply'],
  ['/work/invisible/onboarding', '/work/stat-builder', '/work/invisible/synapse'],
]
const FEATURED_HREFS = new Set(FEATURED_PLACEMENT.flat())
const FEATURED_SHAPES: Record<string, string> = { '/work/invisible/synapse': '4 / 3' }

function featuredTuneFor(card: WorkCard): Tune {
  const tune = tuneFor(card)
  const shape = FEATURED_SHAPES[card.href]
  return shape ? { ...tune, shape } : tune
}

const FEATURED_CARDS = CARDS.filter((card) => FEATURED_HREFS.has(card.href))
const FEATURED_COLUMNS = columns(FEATURED_CARDS, FEATURED_PLACEMENT, featuredTuneFor)
/**
 * Everything else, in `CARDS` order, as small squares, with the Noey brand card leading
 * (Nov 30 2026; it took Crisp's place, and Crisp came off the site Dec 9 2026).
 */
const MORE_CARDS = (() => {
  const cards = CARDS.filter((card) => !FEATURED_HREFS.has(card.href))
  const brand = cards.findIndex((card) => card.href === '/work/noey-brand')
  if (brand > 0) cards.unshift(...cards.splice(brand, 1))
  return cards
})()

/**
 * Each small card's square crop of its art, read off the exports so the
 * subject reads at ~240px. A card missing here crops its art from the centre.
 */
const SQUARE_TUNES: Record<string, Tune> = {
  // Drawn for the square.
  '/work/dither-studio': { shape: '1 / 1', fit: 'cover', ring: ['#a275f5', '#f8e987', '#f976dd'] },
  // The logo and word, a third of the card, on the art's own red.
  // Chips fit the card's width (`ChipShowcase` zooms to its box).
  '/work/thinking-states': { shape: '1 / 1', fit: 'cover' },
  // The g alone, centred, smaller (Dec 10 2026, the user's ask): the whole 3 / 2 art across the
  // square on its own plum, so the g is 40% of the square's height (60% when it cropped to cover).
  '/work/cinnabar-sans': {
    shape: '1 / 1',
    fit: 'inset',
    bg: glow('#98255f', '#771345', '#560a30'),
    width: 100,
    anchor: 'center',
    art: { src: '/work/cinnabar/card-g.svg', alt: 'Cinnabar Interface: a white lowercase g on plum', aspect: '3 / 2' },
  },
  // The phone's top: the island, Today, the week and the trained pills.
  // The app's icon rather than the phone (Nov 30 2026): the paper four-leaf mark on the
  // electric blue (the app's `assets/icon-only.png` and favicon), drawn full bleed with
  // no corner of its own, the mark at 45% of the square. The ring stays blue and paper.
  // Inset on the icon's own blue at 70% (Dec 10 2026, the user's ask: smaller), so the mark is
  // about 32% of the square.
  '/work/cinnabars': {
    shape: '1 / 1',
    fit: 'inset',
    bg: glow('#5f84ff', '#2f5bff', '#1a3fdb'),
    width: 70,
    anchor: 'center',
    art: {
      src: '/work/cinnabars/card-mark.svg',
      alt: 'Cinnabars: the app icon, a four-leaf mark in cream on electric blue',
      aspect: '1 / 1',
    },
  },
  // The stickers post alone, whole (Nov 30 2026; the thumbnail's texture over two
  // posts read busy): its own 1080 square export, square-cornered, so only the
  // card's corner rounds it. The ring is its purple and tile colours.
  // Inset on the post's own purple at 70% (Dec 10 2026, the user's ask: smaller).
  '/work/noey-brand': {
    shape: '1 / 1',
    fit: 'inset',
    bg: glow('#c548f6', '#a911e1', '#8307b6'),
    width: 70,
    anchor: 'center',
    ring: ['#a911e1', '#ff4f95', '#3cb5fc', '#8dff29'],
    art: {
      src: '/work/brand/card-stickers.webp',
      alt: 'Noey brand: a four by four sheet of colored tiles, each with a glyph cut in, on purple',
      aspect: '1080 / 1080',
    },
  },
  // One tile, centred on charcoal.
  '/work/pixel-art': {
    shape: '1 / 1',
    fit: 'inset',
    bg: glow('#45454d', '#2d2d32', '#1c1c20'),
    width: 50,
    anchor: 'center',
    art: {
      src: '/work/pixel-art/speaker-s-sight.webp',
      alt: 'Speaker’s Sight in pixel art: a white and red mask against a dark hood, in a gold frame on charcoal',
      aspect: '1 / 1',
    },
  },
  // The pattern carries on past the crop; LIME stays centred.
  '/work/nacho-box': { shape: '1 / 1', fit: 'cover' },
  // The title art across the teal.
  '/work/how-to-pc': {
    shape: '1 / 1',
    fit: 'inset',
    bg: glow('#1fc2bd', '#00a2a2', '#007f87'),
    width: 87.4,
    anchor: 'center',
    art: { src: '/work/how-to-pc/thumbnail.webp', alt: 'How to Build a PC: the title and graphics-card illustration on teal', aspect: '2 / 1' },
  },
  // The logo's mark in white on yellow. Ring in the icon's colors.
  '/work/clipster': {
    shape: '1 / 1',
    fit: 'inset',
    bg: glow('#ffc933', '#f2b200', '#dd9200'),
    width: 150,
    anchor: 'center',
    ring: ['#f5b13d', '#e481f8', '#2a86ff'],
    art: { src: '/work/quick-cut/card-mark.svg', alt: 'Clipster: the app’s ring and play mark in white on yellow', aspect: '3 / 2' },
  },
  // Its download page's ground with the cream mark over the middle (the card's `overlay`). Ring in its blue and cream.
  '/work/reverie': { shape: '1 / 1', fit: 'cover', ring: ['#3e75f5', '#7fd8ff'] },
}

/**
 * The small cards on a desktop are wide rectangles, two to a row (Dec 2 2026,
 * the user's ask): first 3 / 2 four across, then two across at the height
 * those had, which is 3 / 1. Each shows its art whole rather than cropped
 * into: an export on a flat backdrop is shrunk onto that colour until it fits
 * the height, and a pattern or a live field fills the card. A phone keeps the
 * squares, in one even grid with the featured five.
 */
const RECT_SHAPE = '3 / 1'
/** The share of a 3 / 1 card's width that art of `aspect` takes at the card's full height. */
const fitHeight = (aspect: number) => Math.round((aspect / 3) * 1000) / 10
const EXPORT_FIT = fitHeight(905 / 500)
const RECT_TUNES: Record<string, Tune> = {
  '/work/dither-studio': { shape: RECT_SHAPE, fit: 'cover' },
  // The whole 905 / 500 export on its own red.
  // Drawn live, laid out to the card's box.
  '/work/thinking-states': { shape: RECT_SHAPE, fit: 'cover' },
  // The 3 / 2 card whole, on its own plum.
  '/work/cinnabar-sans': { shape: RECT_SHAPE, fit: 'inset', bg: '#771345', width: fitHeight(3 / 2), anchor: 'center' },
  // The icon whole, on its own blue.
  '/work/cinnabars': {
    ...(SQUARE_TUNES['/work/cinnabars'] as Tune & { fit: 'cover' }),
    shape: RECT_SHAPE,
    fit: 'inset',
    bg: '#2f5bff',
    width: fitHeight(1),
    anchor: 'center',
  },
  // The stickers post whole, on its own purple.
  '/work/noey-brand': {
    ...(SQUARE_TUNES['/work/noey-brand'] as Tune & { fit: 'cover' }),
    shape: RECT_SHAPE,
    fit: 'inset',
    bg: '#a911e1',
    width: fitHeight(1),
    anchor: 'center',
  },
  // One tile on its charcoal.
  '/work/pixel-art': { shape: RECT_SHAPE, fit: 'inset', bg: '#2a2a2e', width: EXPORT_FIT, anchor: 'center' },
  // The pattern carries on past the crop; LIME (about 32 to 68% down) stays in the middle third.
  '/work/nacho-box': { shape: RECT_SHAPE, fit: 'cover' },
  // The whole title card on the teal.
  '/work/how-to-pc': { shape: RECT_SHAPE, fit: 'inset', bg: '#00a2a2', width: EXPORT_FIT, anchor: 'center' },
}

/**
 * The featured five's square crops, for a phone, where every project is a square in one
 * even grid (Nov 30 2026). A card missing here keeps its bento fill in a square box.
 */
const PHONE_SQUARE_TUNES: Record<string, Partial<Tune>> = {
  // The sidebar's top: the window's corner, the nav rows and Projects.
  '/work/no3y-code': { focus: '13% 3%', zoom: 1.5 },
  // The window's top-left corner on the plum, about 8% of it above and beside the window:
  // the tabs, Meridial and the Projects panel.
  '/work/invisible/onboarding': { fit: 'cover', focus: '14.6% 40%', zoom: 1.25 },
  // The builds window a little larger on the yellow, still off the card's floor.
  '/work/stat-builder': { width: 88 },
}

function phoneSquareTuneFor(card: WorkCard): Tune {
  const bento = featuredTuneFor(card)
  return { ...bento, ...PHONE_SQUARE_TUNES[card.href], shape: '1 / 1' } as Tune
}

function rectTuneFor(card: WorkCard): Tune {
  const bento = TUNES[card.href]
  const rect = RECT_TUNES[card.href] ?? { shape: RECT_SHAPE, fit: 'cover' }
  return { ...rect, art: rect.art ?? bento?.art, ring: rect.ring ?? bento?.ring }
}

/**
 * The scrolling home's smaller projects as 3 / 2 rectangles (Dec 9 2026, the user's ask:
 * rectangles, bigger on a big screen). Each keeps its square's look: art inset on its own
 * backdrop keeps the size it had against the card's height, with more backdrop either side;
 * a square picture (the Cinnabars icon, the stickers post) stands whole at the card's height
 * on its own color rather than being cropped top and bottom.
 */
const GRID_RECT_SHAPE = '3 / 2'
const GRID_RECT_TUNES: Record<string, Partial<Tune>> = {
  // Smaller than full height (Dec 10 2026, the user's ask; 67%, the card's height, before).
  '/work/cinnabars': { width: 46 },
  '/work/noey-brand': { width: 46 },
  // The g's art at 70% of the card on its plum (Dec 10 2026, the user's ask: smaller; it covered the card).
  '/work/cinnabar-sans': { width: 70 },
}

function gridRectTuneFor(card: WorkCard): Tune {
  const square = squareTuneFor(card)
  const own = GRID_RECT_TUNES[card.href]
  const sized =
    square.fit === 'inset' ? { ...square, width: Math.round((square.width / 1.5) * 10) / 10 } : square
  return { ...sized, ...own, shape: GRID_RECT_SHAPE } as Tune
}

function squareTuneFor(card: WorkCard): Tune {
  const bento = TUNES[card.href]
  const square = SQUARE_TUNES[card.href] ?? { shape: '1 / 1', fit: 'cover' }
  return { ...square, art: square.art ?? bento?.art, ring: square.ring ?? bento?.ring }
}
const GAP = space.xl
/**
 * A column's widest, at the 1400 panel plus the featured bento's bleed; the
 * `sizes` cuts scale off it.
 */
const COLUMN_MAX = 764
/** A small card's widest, two to a row in the 1400 panel plus the bento's bleed. */
const SQUARE_MAX = 764
/** Between the small cards, and between the featured group and them. */
const SQUARE_GAP = space.lg
const GROUP_GAP = space['3xl']
/** Every gap on a phone, where all the projects run two across. */
const PHONE_GAP = space.md
/** Each column of the small grid a beat behind the one to its left. */
const SQUARE_STAGGER = 60

const RULE_COLOR = 'var(--color-border-default)'
const COLUMN_STAGGER = 90
const CARD_GROW_FROM = 0.9

export default function HomeProjects() {
  if (HOME_LAYOUT === 'featured') return <FeaturedProjects />
  return HOME_BENTO === 'ruled' ? <RuledBento /> : <RoundedBento />
}

/**
 * The five featured projects in the two-column bento, then every other project as
 * a wide 3 / 1 rectangle, two to a row (Dec 2 2026; four squares to a row
 * before), each springing in on its own. A phone runs them all as squares.
 */
function FeaturedProjects() {
  const canHover = useMediaQuery(HOVER_QUERY)
  const single = useMediaQuery(MOBILE_WIDTH_QUERY)

  const card = ({ card, tune }: Placed, delay = 0) => (
    <Reveal key={card.href} delay={delay} scale={CARD_GROW_FROM}>
      <ProjectCard card={card} tune={tune} peek={canHover} />
    </Reveal>
  )
  const perRow = 2

  // A phone runs every project as a square in one even grid, two across on a 12 gap
  // (Nov 30 2026): the featured five first, each cropped square (`PHONE_SQUARE_TUNES`).
  if (single) {
    const all: Placed[] = [
      ...FEATURED_CARDS.map((c) => ({ card: c, tune: phoneSquareTuneFor(c) })),
      ...MORE_CARDS.map((c) => ({ card: c, tune: squareTuneFor(c) })),
    ]
    return (
      <section
        aria-label="Projects"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: PHONE_GAP, alignItems: 'start' }}
      >
        {all.map(({ card, tune }, i) => (
          <Reveal key={card.href} delay={(i % 2) * SQUARE_STAGGER} scale={CARD_GROW_FROM}>
            <ProjectCard card={card} tune={tune} peek={canHover} small />
          </Reveal>
        ))}
      </section>
    )
  }

  return (
    <section aria-label="Projects" style={{ display: 'flex', flexDirection: 'column', gap: GROUP_GAP }}>
      {/* The featured five run wider than the panel (Dec 2 2026): out past it
          each side by `--home-bento-bleed`, which `App` sets off the room to the
          rail; the small squares stay on the panel. */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: GAP,
          alignItems: 'start',
          marginInline: 'calc(-1 * var(--home-bento-bleed, 0px))',
        }}
      >
        {FEATURED_COLUMNS.map((col, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: GAP, minWidth: 0 }}>
            {col.map((placed) => card(placed, i * COLUMN_STAGGER))}
          </div>
        ))}
      </div>
      {/* On the featured bento's width, out past the panel the same way. */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))`,
          gap: SQUARE_GAP,
          alignItems: 'start',
          marginInline: 'calc(-1 * var(--home-bento-bleed, 0px))',
        }}
      >
        {MORE_CARDS.map((c, i) => (
          <Reveal key={c.href} delay={(i % perRow) * SQUARE_STAGGER} scale={CARD_GROW_FROM}>
            <ProjectCard card={c} tune={rectTuneFor(c)} peek={canHover} small />
          </Reveal>
        ))}
      </div>
    </section>
  )
}

/**
 * The scrolling home page's last section (Dec 4 2026): every project outside
 * the big five as a bare square (`squareTuneFor`, the phone grid's crops),
 * `columns` across. Pointing at or focusing one tells `onHover`, so the held
 * copy on the left can flip to its name; leaving the grid clears it.
 */
export function SmallProjectGrid({
  columns,
  gap = SQUARE_GAP,
  onHover,
  rect = false,
  omit,
}: {
  columns: number
  gap?: string
  onHover?: (card: WorkCard | null) => void
  /** 3 / 2 rectangles rather than squares (`gridRectTuneFor`). */
  rect?: boolean
  /** Hrefs to leave out: projects the page already shows in full (Reverie on the scrolling home). */
  omit?: ReadonlySet<string>
}) {
  const cards = omit ? MORE_CARDS.filter((c) => !omit.has(c.href)) : MORE_CARDS
  return (
    <div
      onMouseLeave={() => onHover?.(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onHover?.(null)
      }}
      style={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap, alignItems: 'start' }}
    >
      {cards.map((c, i) => (
        <Reveal key={c.href} delay={(i % columns) * SQUARE_STAGGER} scale={CARD_GROW_FROM}>
          <div onMouseEnter={() => onHover?.(c)} onFocus={() => onHover?.(c)}>
            <ProjectCard card={c} tune={rect ? gridRectTuneFor(c) : squareTuneFor(c)} peek={false} small bare />
          </div>
        </Reveal>
      ))}
    </div>
  )
}

function RoundedBento() {
  const canHover = useMediaQuery(HOVER_QUERY)
  const single = useMediaQuery(MOBILE_WIDTH_QUERY)

  const card = ({ card, tune }: Placed, delay = 0) => (
    <Reveal key={card.href} delay={delay} scale={CARD_GROW_FROM}>
      <ProjectCard card={card} tune={tune} peek={canHover} />
    </Reveal>
  )

  return (
    <section aria-label="Projects">
      {single ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: GAP }}>
          {CARDS.map((c) => card({ card: c, tune: tuneFor(c) }))}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: GAP, alignItems: 'start' }}>
          {COLUMNS.map((col, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: GAP, minWidth: 0 }}>
              {/* The right column a beat behind, for the cards that arrive side by side. */}
              {col.map((placed) => card(placed, i * COLUMN_STAGGER))}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

/**
 * Square cards divided by 1px rules instead of gaps. The horizontal rules run
 * past the panel to the whole dark area (`App` widens the scroller on Hi so
 * they aren't clipped), and the four-leaf mark sits wherever one meets the
 * centre rule. Mobile keeps the two staggered columns too (Nov 5 2026), out to
 * the phone's edges: the grid bleeds past the page's 20px pad
 * (`MOBILE_PAGE_PAD`), so the cards meet the screen's sides and the centre
 * rule. The outer-edge marks would sit half off the screen there, so mobile
 * drops them.
 */
function RuledBento() {
  const canHover = useMediaQuery(HOVER_QUERY)
  const single = useMediaQuery(MOBILE_WIDTH_QUERY)

  // The columns keep their stagger, so a rule can't cross both: each column's
  // rules run from the centre rule out to its own edge of the screen, and each
  // meets the centre rule in a T. The left column's top rule carries the one
  // mark both share.
  return (
    <section
      aria-label="Projects"
      style={{
        display: 'grid',
        gridTemplateColumns: TRACKS,
        // Mobile: the full phone width, out past the page's pad.
        ...(single ? { width: '100vw', marginLeft: -MOBILE_PAGE_PAD } : {}),
      }}
    >
      {COLUMNS.map((col, c) => (
        <div key={c} style={{ gridColumn: c === 0 ? 1 : 3, gridRow: 1, alignSelf: 'start', minWidth: 0 }}>
          <Rule side={c === 0 ? 'left' : 'right'} mark={c === 0} />
          {col.map(({ card, tune }) => (
            <div key={card.href}>
              <ProjectCard card={card} tune={tune} peek={canHover} ruled />
              <Rule side={c === 0 ? 'left' : 'right'} mark outer={!single && OUTER_MARKS.has(card.href)} />
            </div>
          ))}
        </div>
      ))}
      <div aria-hidden style={{ gridColumn: 2, gridRow: 1, background: RULE_COLOR }} />
    </section>
  )
}

/**
 * The cards whose rule underneath also carries a mark on the column's outer
 * edge, where it passes the card's side. A few, not every rule: under
 * onboarding (right), Apply (left) and pixel art (right), so they fall
 * scattered down the page rather than in a row.
 */
const OUTER_MARKS = new Set(['/work/invisible/onboarding', '/work/invisible/apply', '/work/pixel-art'])

/** `App`'s pad round the page on mobile, which the grid bleeds past. */
const MOBILE_PAGE_PAD = 20

/** The two columns and the 1px centre rule between them. */
const TRACKS = 'minmax(0, 1fr) 1px minmax(0, 1fr)'

/**
 * A 1px horizontal rule, drawn past the panel (the scroller, or on mobile the
 * page, clips it at the screen's edge). `both` runs both ways (mobile, one
 * column); `left` / `right` is a column's rule, running from the centre rule
 * out to its side, with the mark on the centre rule if `mark`, and one on the
 * column's outer edge if `outer`.
 */
function Rule({
  side = 'both',
  mark = false,
  outer = false,
}: {
  side?: 'both' | 'left' | 'right'
  mark?: boolean
  outer?: boolean
}) {
  return (
    <div aria-hidden style={{ position: 'relative', height: 1 }}>
      <span
        style={{
          position: 'absolute',
          top: 0,
          height: 1,
          // The right column's reaches back over the 1px centre track to join it.
          left: side === 'right' ? -1 : '-100vw',
          right: side === 'left' ? 0 : '-100vw',
          background: RULE_COLOR,
        }}
      />
      {mark && side !== 'both' && (
        <LeafMark
          style={{
            position: 'absolute',
            // Over a hovered card's ring, which reaches past the rules.
            zIndex: 2,
            top: -LEAF_HALF,
            // Its centre square on the centre track: the left column's right
            // edge, or the pixel just left of the right column.
            left: side === 'left' ? `calc(100% - ${LEAF_HALF}px)` : -1 - LEAF_HALF,
          }}
        />
      )}
      {outer && side !== 'both' && (
        <LeafMark
          style={{
            position: 'absolute',
            zIndex: 2,
            top: -LEAF_HALF,
            // Its centre square on the pixel just past the column's outer edge,
            // mirroring the centre marks.
            left: side === 'left' ? -1 - LEAF_HALF : `calc(100% - ${LEAF_HALF}px)`,
          }}
        />
      )}
    </div>
  )
}

/**
 * The four-leaf mark (`MARK`, 23 × 23), at `LEAF_SQUARE` px a square, so its
 * centre square lands on the 1px rules' crossing.
 */
const LEAF_SQUARE = 1
const LEAF_SIZE = MARK.length * LEAF_SQUARE
const LEAF_HALF = Math.floor(MARK.length / 2) * LEAF_SQUARE

/** The mark's squares merged into horizontal runs, one rect a run. */
const LEAF_RUNS = MARK.flatMap((row, y) => {
  const runs: { x: number; y: number; w: number; fill: string }[] = []
  for (let x = 0; x < row.length; ) {
    const ch = row[x]
    let end = x + 1
    while (end < row.length && row[end] === ch) end++
    if (ch !== '.') runs.push({ x, y, w: end - x, fill: MARK_INK[ch] })
    x = end
  }
  return runs
})

function LeafMark({ style }: { style?: React.CSSProperties }) {
  return (
    <svg
      width={LEAF_SIZE}
      height={LEAF_SIZE}
      viewBox={`0 0 ${MARK.length} ${MARK.length}`}
      shapeRendering="crispEdges"
      style={{ display: 'block', ...style }}
    >
      {LEAF_RUNS.map(({ x, y, w, fill }) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height={1} fill={fill} />
      ))}
    </svg>
  )
}

function ProjectCard({
  card,
  tune,
  peek,
  ruled = false,
  small = false,
  bare = false,
}: {
  card: WorkCard
  tune: Tune
  peek: boolean
  /** Art alone, no caption under it or over it: something else names the card (the scrolling home's held headline). */
  bare?: boolean
  /** Square, its ring too, which sits over the rules round it. */
  ruled?: boolean
  /**
   * One of the `featured` layout's small squares: the featured cards' corner
   * with a compact hover caption (topic pills and the title, no subtitle or View pill).
   */
  small?: boolean
}) {
  const art = tune.art ?? rowArt(card)
  // Touch puts the caption under the art — except on a phone, where the cards
  // stand as art alone (Nov 5 2026); the link's label still names them.
  const phone = useMediaQuery(MOBILE_WIDTH_QUERY)
  const captionUnder = !peek && !phone && !bare
  const corner = ruled ? '0px' : phone ? PHONE_CARD_RADIUS : CARD_RADIUS

  // How wide the art draws against the card, so `sizes` asks for enough pixels:
  // a cover crop draws past the card's sides when the card is narrower than
  // the art, and a zoom scales that again.
  const spread =
    tune.fit === 'cover'
      ? Math.max(1, ratio(art.aspect) / ratio(tune.shape)) * (tune.zoom ?? 1)
      : tune.width / 100
  const sizes = art.srcSet
    ? `${MOBILE_WIDTH_QUERY} ${Math.round((ruled || small || HOME_LAYOUT === 'featured' ? 50 : 100) * spread)}vw, ${Math.round((small ? SQUARE_MAX : COLUMN_MAX) * spread)}px`
    : undefined

  const artBox: React.CSSProperties =
    tune.fit === 'cover'
      ? { position: 'absolute', inset: 0 }
      : {
          position: 'absolute',
          left: '50%',
          width: `${tune.width}%`,
          aspectRatio: art.aspect,
          ...(tune.anchor === 'bottom'
            ? { bottom: 0, transform: 'translateX(-50%)' }
            : { top: '50%', transform: 'translate(-50%, -50%)' }),
          ...(tune.frame ? WINDOW_FRAME : {}),
        }

  const imgStyle: React.CSSProperties =
    tune.fit === 'cover'
      ? {
          objectFit: 'cover',
          objectPosition: tune.focus ?? '50% 50%',
          transform: tune.zoom ? `scale(${tune.zoom})` : undefined,
          transformOrigin: tune.focus ?? '50% 50%',
        }
      : {}

  return (
    // The whole card is the link, so the View pill is a label inside it rather
    // than a second control.
    <AppLink
      href={card.href}
      className="home-project"
      data-ruled={ruled || undefined}
      aria-label={`${card.title}: ${card.subtitle}${card.tags?.length ? ` (${card.tags.join(', ')})` : ''}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: space.lg,
        textDecoration: 'none',
        color: 'inherit',
        borderRadius: corner,
        // Touch puts the caption under the art, inside the cell.
        paddingBottom: ruled && captionUnder ? space.lg : undefined,
      }}
    >
      {/* The art and, behind it, the hover ring (`.home-project-ring` in `index.css`). */}
      <div style={{ position: 'relative' }}>
        {RING_STYLE === 'cream' ? (
          <span
            aria-hidden
            className="home-project-ring"
            style={{
              position: 'absolute',
              inset: `-${RING_REACH}px`,
              borderRadius: ruled ? 0 : `calc(${corner} + ${RING_REACH}px)`,
              border: `${RING_WIDTH}px solid ${CREAM}`,
              // The glow: outward from the ring and into the gap; the card
              // covers it inside.
              boxShadow: `0 0 10px ${CREAM_GLOW}, inset 0 0 4px ${CREAM_GLOW}`,
              pointerEvents: 'none',
              // Ruled, the ring reaches over the rules and the next cards'
              // edges, so it has to sit above them.
              zIndex: ruled ? 1 : undefined,
            }}
          />
        ) : (
          tune.ring && (
            <span
              aria-hidden
              className="home-project-ring"
              style={{
                position: 'absolute',
                inset: `-${RING_REACH}px`,
                padding: `${RING_WIDTH}px`,
                borderRadius: ruled ? 0 : `calc(${corner} + ${RING_REACH}px)`,
                background: `linear-gradient(135deg, ${tune.ring.join(', ')})`,
                // Only the ring: the padding box minus the content box.
                mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                maskComposite: 'exclude',
                WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                WebkitMaskComposite: 'xor',
                pointerEvents: 'none',
              // Ruled, the ring reaches over the rules and the next cards'
              // edges, so it has to sit above them.
              zIndex: ruled ? 1 : undefined,
              }}
            />
          )
        )}
        <div
          style={{
            position: 'relative',
            overflow: 'hidden',
            borderRadius: corner,
            aspectRatio: tune.shape,
            background: tune.fit === 'inset' ? tune.bg : color.bg.raised,
          }}
        >
          {LIVE_ART[card.href] ? (
            LIVE_ART[card.href](ratio(tune.shape) > 1.2)
          ) : (
          <div style={artBox}>
            <img
              src={art.src}
              srcSet={art.srcSet}
              sizes={sizes}
              alt={art.alt}
              loading="lazy"
              decoding="async"
              style={{ display: 'block', width: '100%', height: '100%', ...imgStyle }}
            />
            {/* A tune's own art already holds it. */}
            {card.overlay && !tune.art && (
              <img
                src={card.overlay.src}
                alt=""
                aria-hidden
                loading="lazy"
                decoding="async"
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: card.overlay.width,
                  height: 'auto',
                }}
              />
            )}
          </div>
          )}

          {/* The scrolling home's big cards' dark inner edge (`FloatCard`), over the art and under
              the View label (Dec 10 2026, the user's ask). */}
          {bare && (
            <div
              aria-hidden
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 'inherit',
                boxShadow: 'inset 0 0 0 2px rgb(0 0 0 / 0.16)',
                pointerEvents: 'none',
              }}
            />
          )}

          {/* Bare, a small View label rises in the bottom-right corner on hover or focus, so the
              art reads as something to open (the scrolling home's grid, Dec 4 2026). */}
          {bare && (
            <div
              className="home-project-caption"
              style={{ position: 'absolute', right: space.sm, bottom: space.sm, display: 'flex' }}
            >
              <ViewPill />
            </div>
          )}
          {peek && !bare && (
            <div
              className="home-project-caption"
              style={{
                position: 'absolute',
                // Ruled, a square bar across the card's foot rather than a
                // floating rounded one.
                left: ruled ? 0 : small ? space.sm : space.md,
                right: ruled ? 0 : small ? space.sm : space.md,
                bottom: ruled ? 0 : small ? space.sm : space.md,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: space.lg,
                padding: small ? space.md : `${space.md} ${space.md} ${space.md} ${space.lg}`,
                // 12 against the card's 16: strictly concentric would be 4 (8 on
                // the small squares, inset 8), which reads as squared off this
                // close to the card's curve.
                borderRadius: ruled ? 0 : radius.lg,
                background: `color-mix(in srgb, ${color.bg.primary} 80%, transparent)`,
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
              }}
            >
              <Caption card={card} onScrim compact={small} />
              {!small && <ViewPill />}
            </div>
          )}
        </div>
      </div>

      {captionUnder && (
        <div style={{ paddingInline: ruled ? space.lg : undefined }}>
          <Caption card={card} />
        </div>
      )}
    </AppLink>
  )
}

function Caption({
  card,
  onScrim = false,
  compact = false,
}: {
  card: WorkCard
  onScrim?: boolean
  /** The title alone under the pills, for the small squares' hover caption. */
  compact?: boolean
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      {/* What the project is about (Nov 19 2026), over the title in the hover caption only. */}
      {onScrim && card.tags && card.tags.length > 0 && (
        <span aria-hidden style={{ display: 'flex', flexWrap: 'wrap', gap: space.xs, marginBottom: space.sm }}>
          {card.tags.map((tag) => (
            <span
              key={tag}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                // The `xs` control with `label-m` type, like the pages' `Chip`s (Nov 30
                // 2026; 22 tall at 12px, 8 in, until then).
                height: control.xs,
                padding: `0 ${space.md}`,
                borderRadius: radius.full,
                background: `color-mix(in srgb, ${color.text.primary} 10%, transparent)`,
                color: color.text.secondary,
                ...type['label-m'],
                whiteSpace: 'nowrap',
              }}
            >
              {tag}
            </span>
          ))}
        </span>
      )}
      <span style={{ ...type['body-l'], fontWeight: 500, color: color.text.primary }}>{card.title}</span>
      {!compact && (
        <span
          style={{
            ...type['body-m'],
            // Secondary over the scrim, where muted would sink into the art.
            color: onScrim ? color.text.secondary : color.text.muted,
          }}
        >
          {card.subtitle}
        </span>
      )}
    </div>
  )
}

/** The `secondary` button's palette at the `sm` control, as a label — the row itself is the link. */
function ViewPill() {
  const colors = VARIANTS.secondary.default
  return (
    <span
      aria-hidden
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: space.sm,
        flexShrink: 0,
        height: control.sm,
        boxSizing: 'border-box',
        padding: `0 ${space.lg}`,
        borderRadius: radius.full,
        border: `1px solid ${colors.borderColor}`,
        background: colors.background,
        color: colors.color,
        ...type['label-m'],
        whiteSpace: 'nowrap',
      }}
    >
      View
      <ArrowRight size={14} />
    </span>
  )
}
