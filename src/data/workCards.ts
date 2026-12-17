import { NO3Y_CODE_DOWNLOAD, STAT_BUILDER_SITE } from './projectLinks'
import { QUICK_CUT_NAME } from './quickCut'

/** Thinking States' repo (private until the user makes it public). */
export const THINKING_STATES_REPO = 'https://github.com/NoahHendrickson/thinking-states'

/**
 * The Work tab's cards and the sections that group them. Declared here rather
 * than in `WorkList` because the rail's Work menu (`HomeRail`) reads the same
 * sections for its labels and counts, and a component file should export
 * only components. Each card is its art exported whole out of Figma (452.5 ×
 * 250 in the file, shipped at 2x — the Invisible cards at 4x so the UI type
 * stays sharp) plus the caption copy that has no home in the `Project` type.
 */

export type WorkCard = {
  /** The page the art and the primary pill both go to. */
  href: string
  title: string
  subtitle: string
  /**
   * `srcSet` lists smaller cuts of a 4x export (see `cuts`), so the browser
   * scales from the nearest one rather than halving the 1810 itself.
   */
  art: {
    src: string
    alt: string
    srcSet?: string
    /**
     * The uncropped export behind a `zoomed` card, for a slot wide enough
     * that the zoom isn't needed (the Hi tab's project column).
     */
    whole?: { src: string; srcSet: string }
  }
  /**
   * Art laid over the export. How to Build a PC's card is a bare field — the
   * Figma file never had its art — so the old thumbnail sits centred at
   * `width`.
   */
  overlay?: { src: string; width?: string }
  /** The pill beside the primary CTA: an external link, or an href-less label
   *  (the file's "@ Invisible Technologies"). */
  extra?: { label: string; href?: string }
  /**
   * What the card adds when it runs as one of All's featured rows — the
   * larger cards over the grid. `results` are its outcomes, a short sentence
   * each; a card without results carries a `blurb` instead.
   */
  feature?: { blurb?: string; results?: string[] }
  /**
   * What the project is about, in a few words each (Nov 19 2026): pills over the title in the
   * home card's hover caption, so a visitor gets a taste before opening it. Not the page's
   * Tools / Skills.
   */
  tags?: string[]
}

/**
 * A 4x export (1810 wide) with its 900 and 1300 cuts beside it, as
 * `<name>-900.<ext>` / `<name>-1300.<ext>`, Lanczos-resized from the export.
 * Left to itself the browser draws an 1810 card into a ~440 box by more than
 * halving it, which crunches the UI type and turns no3y Code's halftone
 * wallpaper into moiré; with the cuts no downscale runs past ~1.5×. Re-cut
 * all three if the export changes. `width` is the master's own width.
 */
function cuts(src: string, width = 1810) {
  const dot = src.lastIndexOf('.')
  const [base, ext] = [src.slice(0, dot), src.slice(dot)]
  return `${base}-900${ext} 900w, ${base}-1300${ext} 1300w, ${src} ${width}w`
}

/**
 * The zoomed cut of a card (`<name>-zoom.<ext>`, 1392 × 769): the export
 * cropped 1.3× in from the window's top-left, so the UI type reads 30%
 * larger in the box and the window runs off the right edge. Its 900 and 1300
 * cuts are lightly sharpened after the resize.
 */
function zoomed(src: string, alt: string) {
  const dot = src.lastIndexOf('.')
  const zoom = `${src.slice(0, dot)}-zoom${src.slice(dot)}`
  return { src: zoom, srcSet: cuts(zoom, 1392), alt, whole: { src, srcSet: cuts(src) } }
}

const no3y: WorkCard = {
  href: '/work/no3y-code',
  tags: ['Design systems', 'Dev & design tooling'],
  title: 'no3y Code',
  subtitle: 'Agent orchestration tool',
  // The page's first hero (`hero-fluted`, the Flat Glass new agent screen
  // retaken Dec 7 2026 on the fluted blue and green piece), with its own
  // 1280 / 1920 / 2560 / 3840 cuts (Nov 30 2026). It replaced
  // `bento/card-no3y-agent.jpg`, a zoomed cut of the Oct 22 Glass capture.
  // Hi's bento crops it in on the sidebar (`TUNES` in `HomeProjects`).
  art: {
    src: '/work/no3y-code/hero-fluted.webp',
    srcSet:
      '/work/no3y-code/hero-fluted-1280.webp 1280w, /work/no3y-code/hero-fluted-1920.webp 1920w, /work/no3y-code/hero-fluted.webp 2560w, /work/no3y-code/hero-fluted-3840.webp 3840w',
    alt: 'no3y Code: the new agent screen on the Flat Glass theme, its sidebar listing projects and threads, on a fluted blue, green and yellow gradient',
  },
  extra: { label: 'Download from GitHub', href: NO3Y_CODE_DOWNLOAD },
  feature: {
    blurb:
      'A fork of T3 Code with the sidebar I wanted for juggling several agents at once, and a design mode built right in.',
  },
}

const statBuilder: WorkCard = {
  href: '/work/stat-builder',
  tags: ['Data-heavy UI', 'Community tools'],
  title: 'D2 Conflux',
  subtitle: 'Community tool for Destiny 2',
  // Not a Figma export: the optimizer's builds column alone, every card
  // collapsed, captured at 3x in a 2560-wide window (narrower and the column
  // drops under its 649px max and the card headers wrap) from the app's
  // verify-d2 harness (stubbed backend, its fixture reshaped to 550-power
  // Armor 3.0 so the masterwork costs resolve) and laid on the old
  // card's yellow, clipped at the foot like no3y Code's. Baked at 2x with
  // headless Chrome, JPEG 4:4:4 so the small UI type holds.
  art: zoomed(
    '/work/bento/card-d2-builds.jpg',
    'D2 Conflux: the builds column, a list of stat builds, on yellow',
  ),
  extra: { label: 'View the site', href: STAT_BUILDER_SITE },
}

const onboarding: WorkCard = {
  href: '/work/invisible/onboarding',
  tags: ['Onboarding UX', 'Growth', 'A/B testing'],
  title: 'Meridial’s Onboarding Redesign',
  subtitle: 'Research & Product Design',
  art: {
    src: '/work/bento/card-invisible-onboarding.webp',
    srcSet: cuts('/work/bento/card-invisible-onboarding.webp'),
    alt: 'Meridial: the onboarding profile step in a browser, on mauve',
  },
  extra: { label: '@ Invisible Technologies' },
  // The study's "Measureable outcomes", from its 50/50 experiment.
  feature: {
    results: [
      'Doubled overall funnel conversion',
      // A non-breaking hyphen, so a narrow column doesn't split "drop-off".
      'Increased conversion 4× at the biggest drop‑off',
      'Lifted mobile profile completion by 50%',
    ],
  },
}

const synapse: WorkCard = {
  href: '/work/invisible/synapse',
  tags: ['0-to-1 launch', 'AI data tooling', 'Design systems'],
  title: 'Annotation Platform for AI Training',
  subtitle: 'Launching the Synapse platform',
  // The file's card only ever came out at 2x, so it was rebuilt at 4x: the
  // task window from its vector frame (`293:18293`, the annotations platform
  // page) laid on the old card's purple, upscaled, at the old card's
  // placement to the pixel.
  art: zoomed(
    '/work/bento/card-invisible-synapse.webp',
    'Synapse: three model responses beside the task panel, on purple',
  ),
  extra: { label: '@ Invisible Technologies' },
}

const apply: WorkCard = {
  href: '/work/invisible/apply',
  tags: ['Marketplace UX', 'Search & discovery'],
  title: 'Meridial’s Explore & Apply',
  subtitle: 'Finding and applying to AI projects',
  art: {
    src: '/work/bento/card-invisible-apply.webp',
    srcSet: cuts('/work/bento/card-invisible-apply.webp'),
    alt: 'Meridial: Explore split view in a browser, on a light-blue field',
  },
  extra: { label: '@ Invisible Technologies' },
}

/**
 * Thinking States: no export behind it. The home bento draws the card live
 * (`ChipShowcase`, chips animating on the page's opposite colour), so `art`
 * is only the project's mark, for anything that still reads a picture.
 */
const thinkingStates: WorkCard = {
  href: '/work/thinking-states',
  tags: ['Motion design'],
  title: 'Thinking States',
  subtitle: 'Fun loading animations, made with Opus',
  art: {
    src: '/work/thinking-states/icon.svg',
    alt: 'Thinking States: animated loader chips on a dark field',
  },
  extra: { label: 'View the repo', href: THINKING_STATES_REPO },
}

/**
 * The Noey brand guidelines (`/work/noey-brand`, Nov 12 2026): a hand-built page
 * with no `projects` entry. Its card art is a thumbnail made for it in the
 * brand file (`Thumbnail · Noey brand` on the Social page, 1500 × 1000): the
 * page's hero in small, the surface with its notch and two posts in it.
 */
const brand: WorkCard = {
  href: '/work/noey-brand',
  tags: ['Brand identity', 'Social'],
  title: 'Noey brand',
  subtitle: 'Brand guidelines and social posts',
  art: {
    src: '/work/brand/card-thumbnail-edge.webp',
    alt: 'Noey brand: the leaf mark and word on a dark surface with the moving texture, glyph tiles, and two bright social posts in a notch',
  },
}

/**
 * Cinnabar Interface (`/work/cinnabar-sans`, Nov 25 2026; the route keeps the font's
 * old name so links hold): a hand-built page with no `projects` entry. The card is the
 * font's lowercase g at Medium, white, centred on the page's plum `#771345` (`card-plum.svg`;
 * the magenta `card.svg` until Nov 30 2026, when the user wanted the page's colour; before that a
 * day on the page's hero, `g-stack.svg`, the g over its stacked shadow).
 */
const cinnabar: WorkCard = {
  href: '/work/cinnabar-sans',
  tags: ['Type design', 'Tool building'],
  title: 'Cinnabar Interface',
  subtitle: 'My typeface, and the tool I built to edit it',
  art: {
    src: '/work/cinnabar/card-plum.svg',
    alt: 'Cinnabar Interface: a white lowercase g on plum',
  },
}

/** The iOS workout log (`Cinnabars.tsx`, from the `cinnabars-page` branch); no `projects` entry. */
const cinnabars: WorkCard = {
  href: '/work/cinnabars',
  tags: ['iOS design'],
  title: 'Cinnabars',
  subtitle: 'iOS workout tracker',
  art: {
    src: '/work/cinnabars/card-thumbnail.webp',
    alt: 'Cinnabars: the Today screen in an iPhone on electric blue, showing logged muscle-group pills and days since each group was last trained',
  },
}

/**
 * Dither Studio (`DitherStudio.tsx`, Dec 6 2026); no `projects` entry. The card is a square
 * of the page's first wallpaper, smooth (the user's ask; a dithered close-up read weird), with
 * the app's mark in white over its middle.
 */
const ditherStudio: WorkCard = {
  href: '/work/dither-studio',
  tags: ['Tool building', 'Wallpapers'],
  title: 'Dither Studio',
  subtitle: 'A tool I built for making wallpapers',
  art: {
    // The whole violet bend, both turns of the ribbon (Dec 10 2026, the user's ask: the 800 square crop of its
    // left side read zoomed in). `smoothpng/06.png` in ~/.t3-fork/scratch/dither-page, resized.
    src: '/work/dither-studio/card-violet-whole.jpg',
    srcSet: '/work/dither-studio/card-violet-whole-900.jpg 900w, /work/dither-studio/card-violet-whole.jpg 1500w',
    alt: 'Dither Studio: a yellow and pink ribbon bending round violet, seen through fluted glass',
  },
  // The app's mark in white over the middle (Dec 9 2026, the user's ask; Figma `YtjWsoLbNYJkI6s3W2V5eF` node `27:75`),
  // 30% smaller since the card shows the whole piece (Dec 10 2026, the user's ask; 25.5% before).
  overlay: { src: '/work/dither-studio/logo-white.svg', width: '17.85%' },
}

/**
 * Quick Cut (`QuickCut.tsx`, Dec 9 2026); no `projects` entry. The card is the page's dither ground
 * with the app's logo small over it (Dec 10 2026; the player in Watch mode on it, `card.webp`, and its
 * square `card-square.webp` before, now unreferenced).
 */
const quickCut: WorkCard = {
  href: '/work/clipster',
  tags: ['Windows app', 'Tool building'],
  title: QUICK_CUT_NAME,
  subtitle: 'A fast video player and editor for game clips',
  art: {
    // The logo's own gradient (blue, pink, orange, its stops and direction, corner to corner) with the
    // logo over it (Dec 10 2026, the user's ask: no dither; the player on the dither ground, `card.webp`,
    // before, and the bare dither ground, `card-ground.webp`, for an hour).
    src: '/work/quick-cut/card-gradient-smooth.svg',
    alt: `${QUICK_CUT_NAME}: the app's logo on a blue, pink and orange gradient`,
  },
  // The app's icon (its `src-tauri/icons/icon.svg`), small over the middle like Dither Studio's mark.
  overlay: { src: '/work/quick-cut/logo.svg', width: '14%' },
}

/**
 * Reverie (`Reverie.tsx`, Dec 16 2026), the Windows game recorder's case study; no `projects` entry.
 * The card is the left half of its new download page (version E, unreleased): a still of the
 * liquid-chrome shader in blue, cyan and violet, with the white mark small over the middle.
 */
const reverie: WorkCard = {
  href: '/work/reverie',
  tags: ['Windows app', 'Tool building'],
  title: 'Reverie',
  subtitle: 'A game recorder for Windows',
  art: {
    src: '/work/reverie/card-chrome.jpg',
    alt: "Reverie: the app's white mark on blue liquid chrome",
  },
  overlay: { src: '/work/reverie/mark-white.svg', width: '22%' },
}

const nachoBox: WorkCard = {
  href: '/work/nacho-box',
  tags: ['Packaging', 'Print'],
  title: 'Nacho Box',
  subtitle: 'Packaging and graphic design project',
  art: {
    src: '/work/nacho-box/thumbnail.webp',
    alt: 'Nacho Box: the “Lime” lockup on a chip-pattern yellow',
  },
}

const howToPc: WorkCard = {
  href: '/work/how-to-pc',
  tags: ['Infographic', 'Print'],
  title: 'How to Build a PC',
  subtitle: 'Graphic design project',
  art: {
    src: '/work/bento/card-how-to-pc-teal.webp',
    alt: 'How to Build a PC: the title and graphics-card illustration on teal',
  },
  // A flat field in the infographic's own teal (#00A5A5), not the Figma
  // card's magenta gradient. The old card's placement: the title art centred
  // on a 76% measure.
  overlay: { src: '/work/how-to-pc/thumbnail.webp', width: '76%' },
}

const pixelArt: WorkCard = {
  href: '/work/pixel-art',
  tags: ['Pixel art', 'Illustration'],
  title: 'Pixel art',
  subtitle: 'Destiny 2 gear, one pixel at a time',
  art: {
    src: '/work/bento/card-pixel-art.webp',
    alt: 'All ten pixel art Destiny 2 inventory icons in two rows on charcoal',
  },
}

/**
 * The sections, in the order the rail's Work menu lists them (Figma
 * `373:12447`). "All" runs the same sections in that order, except that it
 * leads with `ALL_LEAD`; the ids are the ones the old filter pills wrote to
 * sessionStorage, so a stored value stays valid.
 */
export type WorkFilter = 'all' | 'fun' | 'career' | 'graphic'

const SECTIONS: { id: Exclude<WorkFilter, 'all'>; label: string; cards: WorkCard[] }[] = [
  { id: 'career', label: 'Case studies', cards: [onboarding, synapse, apply] },
  { id: 'fun', label: 'Personal projects', cards: [no3y, statBuilder, thinkingStates, cinnabar, cinnabars, ditherStudio, quickCut, reverie] },
  { id: 'graphic', label: 'Graphic design', cards: [brand, pixelArt, nachoBox, howToPc] },
]

/**
 * The cards All opens on, larger and ahead of the grid (which then leaves
 * them out). The other filters list them in their own sections as usual.
 */
export const FEATURED: WorkCard[] = [onboarding, no3y]

/** The Meridial onboarding study, which a popover in the Me tab's copy links to. */
export const ONBOARDING_CARD: WorkCard = onboarding

/** no3y Code, which another popover in the Me tab's copy links to. */
export const NO3Y_CARD: WorkCard = no3y

/** D2 Conflux, which the Me tab's "built a tool" popover links to. */
export const STAT_BUILDER_CARD: WorkCard = statBuilder

/** Meridial's Explore & Apply study, a section of the scrolling home page. */
export const APPLY_CARD: WorkCard = apply

/** The Synapse launch study, a section of the scrolling home page. */
export const SYNAPSE_CARD: WorkCard = synapse
/** Reverie, one of the scrolling home's full sections (Dec 17 2026). */
export const REVERIE_CARD: WorkCard = reverie

/** All's opening run: the featured pair, then D2 Conflux heading the grid. */
const ALL_LEAD: WorkCard[] = [...FEATURED, statBuilder]

export const WORK_FILTERS: { id: WorkFilter; label: string; cards: WorkCard[] }[] = [
  {
    id: 'all',
    label: 'All',
    cards: [
      ...ALL_LEAD,
      ...SECTIONS.flatMap((section) => section.cards).filter((card) => !ALL_LEAD.includes(card)),
    ],
  },
  ...SECTIONS,
]

/** Survives refresh — the whole home page lives on `/`, so the filter isn't in the path. */
const WORK_FILTER_KEY = 'work-filter'

export function readWorkFilter(): WorkFilter {
  const id = sessionStorage.getItem(WORK_FILTER_KEY)
  return WORK_FILTERS.some((filter) => filter.id === id) ? (id as WorkFilter) : 'all'
}

export function writeWorkFilter(id: WorkFilter) {
  sessionStorage.setItem(WORK_FILTER_KEY, id)
}
