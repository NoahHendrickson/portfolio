import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { NO3Y_HERO_CROP } from '../phoneCrop'
import CompareSlider from './CompareSlider'
import { CurvedBlocks, CurvedCard, CurvedCopy, CurvedThemed } from './Curved'
import { radius, space, type } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { COPY_MEASURE, CURVED_INNER, curvedInset } from '../sheetStyle'
import { KitGlassComposer, KitGlassPicker, KitGlassProjects, KitGlassThreads } from './No3yKitGlass'
import { KitLiveStory } from './KitLiveStory'
import { KIT_BORDER, KIT_BREAKOUT, KIT_TILE } from '../kitTile'
import { unionPath } from '../interlock'
import { QUIET_MAX, QUIET_PANEL, QUIET_RADIUS, QUIET_SHADOW } from '../quietStyle'
import { LINT_GROUPS, LINT_SHOWN, STORY_INTRO, STORY_STEPS } from '../data/no3yDesignStory'

/*
  no3y Code's design-system chapter, on the page's curved cards (Nov 19 2026, reworked Nov 24):
  1. `Building my agentic design system`: a card holding the page's three-theme slider (the new agent
     screen in Basic, Glass and Inlet), with the story on its tab (the three styles, and why scaling
     them needed a system), then under the tab, the card's full width, one card of steps: Maintenance,
     then the four parts numbered 1 to 4 (Figma UI kit, Code Connect, Storybook, design lint), the
     lint's rules under its step (Nov 30 2026). The Code Connect and Storybook pictures that stood
     under the tab beside the steps (Nov 29) were removed Nov 30.
  2. `The kit, wired to code`: its intro over the kit board.
*/

const DS = '/work/no3y-code/design-system'
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace'

/** The steps beside the themes card's tab (`STORY_STEPS`), the lint's rules under its own. */
const storyBlocks = (rules?: ReactNode): ComponentProps<typeof CurvedBlocks>['blocks'] =>
  STORY_STEPS.map((step) => (step.heading === 'Design lint' ? { ...step, extra: rules } : step))

/** The Flat Glass stage: every kit export sits on it, and the lint's rules pane takes it too. */
const KIT_FILL = '#1d1d1d'


/**
 * The kit grid, straight from Figma (Nov 26 2026): the board is a Figma file of linked instances of
 * the Basic UI kit, in Flat Glass (`xGxs2mCahayLskyTiNfk18`, "no3y Code — UI collage", node `3:6730`).
 * `KIT_ROWS` is that board: its rows in order, each tile's width on the Figma board (a row's tiles
 * share it as `fr`, so they keep the board's proportions) and what it holds. A picture piece is cut
 * out of its tile's 3x Figma export at the bounds Figma placed it
 * (`~/.t3-fork/scratch/no3y-capture/design-system/collage-figma/`: `raw/` the exports,
 * `pieces.json` the bounds, `export.mjs` the cut), so it sits on the tile's own #1d1d1d. Two tiles
 * are live instead (`No3yKitGlass`): the composer and the project rows, built from the board's
 * layers in their Flat Glass state over the Jolly Petal piece the board gives their tiles (`wall`,
 * the part of the piece each tile shows, cropped from the original), so the glass is a real blur.
 * The tile itself is drawn here with the board's values (the kit's `base/background` fill,
 * `base/border` hairline, 16 corners, 32 padding, 16 between pieces). On a desktop the whole board
 * is set at `KIT_SCALE` and capped at `KIT_BOARD_MAX` (so 1555 wide at most, out to the page's breakout;
 * 0.85 of a 1440 board until Nov 26 2026, when the user wanted it smaller and wider); one column at 1x on
 * a phone. Change the board in Figma, re-export the tiles into `raw/`, run `export.mjs`, and update
 * `KIT_ROWS` if a row or piece moved.
 */
const KIT_SCALE = 0.72
/** The board's widest, in its own pixels: 2160 × 0.72 is the page's 1560 breakout (Nov 26 2026; 1440 before). */
const KIT_BOARD_MAX = 2160
const KIT_DIR = `${DS}/kit-figma`
type KitPiece = { id: string; w: number; alt: string }
/** `story`: live pieces off the fork's Storybook (`KitLiveStory`, Nov 30 2026), drawn before any `pieces`. */
type KitTile = {
  id: string
  w: number
  pieces?: readonly KitPiece[]
  live?: 'composer' | 'projects' | 'threads' | 'picker'
  story?: readonly { name: string; label?: string; panel?: boolean; scale?: number }[]
  wall?: string
  label?: string
}
// Three rows since Nov 26 2026 (five before): the board runs out to the page's 1560 breakout at the same
// scale, so the tiles are reordered into fewer, wider rows rather than made bigger. A tile's `w` is its
// share of its row (the rows' totals differ; each row fills the board's width).
const KIT_ROWS: readonly (readonly KitTile[])[] = [
  [
    // The new project selector (custom #533: search, pins and sort), live and read off the app since
    // Nov 26 2026 (No3yKitGlass), first in the row on its own wallpaper, the user's blue and purple piece.
    { id: 'picker', w: 469.33, live: 'picker', wall: 'wall-picker', label: 'The project selector in Flat Glass, live over the wallpaper' },
    // Not from the Figma board: the thread hook row (Nov 30 2026, in place of the Petals view menu), the
    // threads a reply started as the conversation lists them. Five rows of Storybook's Fork/Thread hook
    // row › States off custom 1b69c6b643 in Flat Glass, cut at 3x on the story's own 26px pitch
    // (~/.t3-fork/scratch/no3y-capture/design-system/thread-hook-row/cut.mjs). Kit node 563:10388.
    // Live since Nov 30 2026 (the user wanted every tile's hover states): these and the tiles marked `story`
    // below are the fork's Storybook components (custom 57c152cfbb, Flat Glass), dumped by
    // ~/.t3-fork/scratch/no3y-capture/design-system/kit-live-story/dump-story.mjs. Their pictures stay on disk.
    {
      id: 'hook',
      w: 469.33,
      story: [{ name: 'hook' }],
      label: 'Thread hook rows, the threads a reply started as the conversation lists them: idle, needs input, failed with its reason, two pull requests, and working with CI running',
    },
    { id: 'model', w: 469.33, story: [{ name: 'model' }], label: 'The model picker: Pinned and provider tabs, model search, and the effort inline on each model' },
    { id: 'usage', w: 469.33, story: [{ name: 'usage' }], label: 'The usage limits menu: session and weekly limits per provider with their reset times' },
    // Live since Nov 26 2026, read off the app (No3yKitGlass): the sidebar's compact cards, in place of the
    // Figma board's three full cards; the wallpaper is the hero's (the Jolly Petal piece, mirrored), zoomed in.
    { id: 'threads', w: 469.33, live: 'threads', wall: 'wall-threads', label: 'Compact thread cards in Flat Glass, live over the wallpaper' },
  ],
  [
    {
      id: 'background',
      w: 469.33,
      story: [{ name: 'background' }],
      label: 'The background work popover: a subagent and a CI watch',
      // Dictation stays a picture (the app's own, from the composer close-ups): Storybook draws its check as a
      // square hanging off the capsule, where the app keeps it inside.
      pieces: [{ id: 'dictation', w: 128, alt: 'Dictation while recording, a white capsule with a level meter' }],
    },
    { id: 'composer', w: 954.67, live: 'composer', wall: 'wall-composer', label: 'The new agent composer in Flat Glass, live over the wallpaper' },
    {
      id: 'pills',
      w: 469.33,
      pieces: [{ id: 'pills', w: 358, alt: 'Composer pills: pull request chips open, merged and draft, background work, queued and subagents' }],
    },
    { id: 'launchpad', w: 469.33, story: [{ name: 'launchpad' }], label: 'Launchpad suggestions to start something new' },
  ],
  [
    // Nov 30 2026: the hooked question (the thread's hook row over its question card) in place of the bare
    // question card, so the question isn't shown twice; live off Storybook's Thread request card the same day.
    {
      id: 'question',
      w: 840,
      story: [{ name: 'question' }],
      label: 'A thread’s question shown in the conversation: its hook row over the question card, its options, Submit and Open thread',
    },
    {
      id: 'subagent',
      w: 820,
      // Not from the Figma board: a turn rendered in the app itself (Nov 26 2026), the mock studio's
      // `subagent-turn` scene off custom 25984b41b7, cut to the turn at 3x.
      pieces: [
        {
          id: 'subagent-turn',
          w: 740,
          alt: 'A finished turn: it changed PricingToggle.tsx, started an Accessibility review subagent on Opus 5.5 at High, then the review finished and the reply says the badge passed',
        },
      ],
    },
    { id: 'projects', w: 720, live: 'projects', wall: 'wall-petals', label: 'The sidebar’s projects in Flat Glass, live over the wallpaper' },
  ],
  // Nov 30 2026: the sprint thread cards (on the sidebar's own fill) and the answered card hooked under its
  // thread; Figma exports at first (`kit-additions-nov30/export.mjs`), live off Storybook the same day.
  [
    {
      id: 'sprint',
      w: 469.33,
      // Four of the story's seven cards, straight on the tile and a touch larger (the user's ask, Nov 30 2026).
      story: [{ name: 'sprint', scale: 1.15 }],
      label: 'Project thread cards: working with and without a pull request, waiting on CI, and done',
    },
    {
      id: 'answered',
      w: 840,
      story: [{ name: 'answered' }],
      label: 'A thread’s answered question in the conversation, under its hook row, with the answer picked',
    },
  ],
]

/** One piece, 3x with a 1.5x cut, at its own 1x width (or the tile's, if that's narrower). */
function KitImg({ piece }: { piece: KitPiece }) {
  const src = `${KIT_DIR}/${piece.id}.webp`
  return (
    <img
      src={src}
      srcSet={`${KIT_DIR}/${piece.id}-half.webp ${Math.round(piece.w * 1.5)}w, ${src} ${piece.w * 3}w`}
      sizes={`${piece.w}px`}
      alt={piece.alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      style={{ display: 'block', width: piece.w, maxWidth: '100%', height: 'auto' }}
    />
  )
}

/** One tile of the board, in the board's own pixels (set inside a `zoom` on a desktop). */
/** `scale` draws a live piece larger in its tile: an app piece (the composer, projects, thread cards, project
    selector) by that much, a Storybook piece up to that much where the tile has room. */
function KitTileBox({ tile, pad, scale }: { tile: KitTile; pad?: number; scale?: number }) {
  const live = (node: ReactNode) => (scale ? <div style={{ zoom: scale }}>{node}</div> : node)
  const isMobile = useIsMobile()
  return (
    <div
      role={tile.live ? 'group' : undefined}
      aria-label={tile.live ? tile.label : undefined}
      style={{
        position: 'relative',
        // A wallpaper is sized to the whole tile, border included (border-box): sized inside it, the
        // 1px border strip showed the dark fill along the top and bottom.
        background: tile.wall ? `${KIT_TILE} url(${KIT_DIR}/${tile.wall}.webp) center / cover no-repeat border-box` : KIT_TILE,
        border: `1px solid ${KIT_BORDER}`,
        borderRadius: CURVED_INNER,
        padding: pad ?? (isMobile ? 20 : 32),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        minWidth: 0,
        overflow: 'hidden',
      }}
    >
      {tile.live === 'composer' ? live(<KitGlassComposer />) : null}
      {tile.live === 'projects' ? live(<KitGlassProjects />) : null}
      {tile.live === 'threads' ? live(<KitGlassThreads />) : null}
      {tile.live === 'picker' ? live(<KitGlassPicker />) : null}
      {tile.story?.map((piece) => (
        <KitLiveStory key={piece.name} name={piece.name} label={piece.label ?? tile.label ?? piece.name} panel={piece.panel} scale={scale ?? piece.scale} />
      ))}
      {tile.pieces?.map((piece) => (
        <KitImg key={piece.id} piece={piece} />
      ))}
    </div>
  )
}

/**
 * On a phone the board is two across, every tile at half scale (`PHONE_KIT_ZOOM`), in this order so
 * the half tiles pair up with no gaps; the wide pieces (`PHONE_KIT_SPAN`) take a whole row.
 */
const PHONE_KIT_ORDER = ['picker', 'model', 'usage', 'threads', 'composer', 'background', 'pills', 'launchpad', 'sprint', 'hook', 'question', 'subagent', 'projects', 'answered'] as const
const PHONE_KIT_SPAN = new Set<string>(['composer', 'hook', 'question', 'subagent', 'projects', 'answered'])
const PHONE_KIT_ZOOM = 0.5
const PHONE_KIT_GAP = 8

/** The Figma board: `KIT_ROWS`, each row its tiles at the board's proportions; two across on a phone. */
function KitBoard() {
  const isMobile = useIsMobile()
  const gap = isMobile ? 12 : 16
  return (
    <div
      role="group"
      aria-label="no3y Code components from the Figma kit, in Flat Glass"
      // Its fields run 16px on touch (`[data-kit-board]` in index.css), so iOS doesn't zoom on focus.
      data-kit-board=""
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap,
        // `zoom` scales the board as a picture (type, pieces, padding and gaps together); its
        // KIT_BOARD_MAX cap is in the zoomed board's own pixels.
        // `width: 100%`: auto side margins alone shrink a flex child to its content, 13px short of the copy's edges.
        ...(isMobile ? {} : { zoom: KIT_SCALE, width: '100%', maxWidth: KIT_BOARD_MAX, marginInline: 'auto' }),
      }}
    >
      {isMobile ? (
        // A phone: one grid two tiles across (Nov 30 2026, the user's ask). Every tile lays out at twice
        // its cell's width and is zoomed to half, so its pieces scale down as a picture, all at one scale;
        // the widest (`PHONE_KIT_SPAN`) take a whole row, at the same scale.
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: PHONE_KIT_GAP }}>
          {PHONE_KIT_ORDER.map((id) => {
            const tile = kitTile(id)
            return (
              <div key={id} style={{ zoom: PHONE_KIT_ZOOM, display: 'grid', gridColumn: PHONE_KIT_SPAN.has(id) ? '1 / -1' : undefined }}>
                <KitTileBox tile={tile} />
              </div>
            )
          })}
        </div>
      ) : (
        KIT_ROWS.map((row, r) => (
          <div key={r} style={{ display: 'grid', gridTemplateColumns: row.map((tile) => `minmax(0, ${tile.w}fr)`).join(' '), gap }}>
            {row.map((tile) => (
              <KitTileBox key={tile.id} tile={tile} />
            ))}
          </div>
        ))
      )}
    </div>
  )
}

/** The rules the callout is about, picked out in the grid too. */
const LINT_KEY_RULES = new Set(['B5', 'B6'])
function LintRules({ narrow = false }: { narrow?: boolean }) {
  const isMobile = useIsMobile()
  // In the around layout's 744 block (Nov 30 2026) three columns wrapped the rule names, so the groups
  // stack and each group's rules run two to a row.
  const stacked = isMobile || narrow
  const pad = isMobile ? 20 : 32
  return (
    <div style={{ background: KIT_FILL, color: '#e8e8e8', borderRadius: radius.lg, padding: pad, display: 'flex', flexDirection: 'column', gap: space.xl }}>
      {/* Plain on the pane (Nov 30 2026; a green outline and tint until then), 8 more under it than the
          pane's gap so it still leads the groups. */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: space.xs, marginBottom: space.sm }}>
        <span style={{ ...type['label-m'], fontSize: 16, color: '#f2f2f2' }}>Every component is built in Storybook and checked in Figma</span>
        <span style={{ ...type['body-s'], fontSize: 14, lineHeight: 1.5, color: 'rgba(255, 255, 255, 0.72)' }}>
          A component can’t ship without its Storybook story, and a change to a story fails the lint until its Figma component is checked in the same change.
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: stacked ? 'minmax(0, 1fr)' : 'repeat(3, minmax(0, 1fr))', gap: stacked ? space.xl : space['2xl'] }}>
        {LINT_GROUPS.map((group) => (
          <div key={group.id} style={{ display: 'flex', flexDirection: 'column', gap: space.md, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: space.md, paddingBottom: space.sm, borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <span style={{ ...type['label-m'], color: '#f2f2f2' }}>{group.title}</span>
              <span style={{ ...type['body-s'], fontSize: 13, color: 'rgba(255, 255, 255, 0.48)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{group.rules.length} rules</span>
            </div>
            <ol
              style={{
                margin: 0,
                padding: 0,
                listStyle: 'none',
                ...(narrow && !isMobile
                  ? { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: space.xl, rowGap: 6 }
                  : { display: 'flex', flexDirection: 'column', gap: 6 }),
              }}
            >
              {group.rules.map((rule, i) => {
                const id = `${group.id}${i + 1}`
                if (!LINT_SHOWN.has(id)) return null
                const key = LINT_KEY_RULES.has(id)
                return (
                  <li key={rule} style={{ display: 'flex', gap: space.md, alignItems: 'baseline', fontSize: 14, lineHeight: 1.4, color: key ? '#f2f2f2' : 'rgba(255, 255, 255, 0.72)' }}>
                    <span style={{ fontFamily: MONO, fontSize: 12, color: '#f2f2f2', flexShrink: 0, width: 20 }}>{id}</span>
                    {rule}
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Out of the text column to the brand and Cinnabars pages' width, 48 clear of the window either side. */
function WideBoard({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile()
  if (isMobile) return <>{children}</>
  const width = KIT_BREAKOUT
  return <div style={{ width, marginLeft: `calc((100% - ${width}) / 2)` }}>{children}</div>
}

/**
 * `The kit, wired to code` (Nov 19 2026; one section since Nov 24): a heading with the kit's
 * numbers, the components on one board (`KitBoard`) with the Figma copy under it, then (Nov 26 2026)
 * Storybook, Code Connect and the design lint as a row of three off the board, each pane over its own
 * copy. Until then all four parts' copy was one row over a board that held the three panes too. The
 * rows before that, each part a tab over its own picture, are kept in
 * ~/.t3-fork/scratch/no3y-capture/design-system/No3yDesignSystemStory.before-board.tsx.
 */
function KitSection() {
  // The board keeps to its own width (zoomed to KIT_SCALE, up to the page's 1560 breakout). Its heading,
  // "The kit, wired to code", and intro paragraph were removed Nov 30 2026; the chapter's own gap spaces it.
  const kitWidth = { width: '100%', maxWidth: KIT_BOARD_MAX * KIT_SCALE, marginInline: 'auto' } as const
  return (
    <section>
      <WideBoard>
        <div style={kitWidth}>
          <KitBoard />
        </div>
      </WideBoard>
    </section>
  )
}

/**
 * Which way the steps and the kit's tiles are laid out (Nov 30 2026, on trial): `around` sets the steps
 * as a narrower block in the middle with the tiles packed round it, one composition; `board` is the
 * layout before it, the steps under the card's tab at its full width and the board below on its own.
 * A phone always runs the `board` order.
 */
const KIT_LAYOUT: 'around' | 'board' = 'around'
/** The composition's inset from the window's edges (it runs edge to edge, uncapped). */
const AROUND_EDGE = 16
/** A tile's width in board px at 1x: the widest small piece (the launchpad, 398) plus the board's 32 padding a side. */
const AROUND_TILE = 464
/** The board's padding plus its 1px border, a side, in board px. */
const AROUND_TILE_PAD = 33
/** The steps block lines up with the themes card's tab above it (the user's ask, Nov 30 2026): its left edge and width. */
const AROUND_BLOCK = COPY_MEASURE + curvedInset(false) * 2
/** Screen px between the sides and the block. */
const AROUND_GAP = 12
/** A side narrower than this (screen px) is left empty; a side this many tiles wide (at 1x) or more takes two across. */
const AROUND_MIN_SIDE = 220
const AROUND_TWO_ACROSS = 1.5
/** The tiles never draw smaller than this. */
const AROUND_MIN_ZOOM = 0.6
/**
 * Each tile's piece at 1x (board px, measured Nov 30 2026: the pictures off their exports, the live
 * pieces off the page). A picture scales down to fit a narrower tile (to 60% at most); a live piece needs
 * its whole width.
 */
const AROUND_PIECES: Record<string, { w: number; h: number; live?: boolean }> = {
  picker: { w: 271, h: 262, live: true },
  hook: { w: 380, h: 128 },
  'hook-short': { w: 326, h: 48 },
  'sprint-short': { w: 368, h: 159 },
  // The Storybook pieces scale down to fit like the pictures did (`KitLiveStory`), so none is `live` here.
  model: { w: 288, h: 258 },
  background: { w: 320, h: 175 },
  threads: { w: 254, h: 188, live: true },
  pills: { w: 358, h: 139 },
  usage: { w: 256, h: 203 },
  launchpad: { w: 288, h: 150 },
  question: { w: 576, h: 340 },
  sprint: { w: 368, h: 336 },
  answered: { w: 576, h: 102 },
  subagent: { w: 740, h: 296 },
  projects: { w: 415, h: 187, live: true },
  composer: { w: 632, h: 130, live: true },
}
/** The order the packer places them in: what most wants to sit beside the steps goes first. */
const AROUND_ORDER = ['picker', 'hook', 'model', 'background', 'threads', 'pills', 'usage', 'launchpad', 'question', 'subagent', 'projects', 'sprint', 'answered']
/** Pinned at the top of the right side across its width (the user's ask, Nov 30 2026), the right side's
    tiles packed as before and pushed down under it; with no right side, it runs in the row under. */
const AROUND_TOP_RIGHT = 'composer'
/** Tiles only the collage uses: the 16" layout's shorter hook and sprint tiles (Nov 30 2026). */
const AROUND_EXTRA_TILES: readonly KitTile[] = [
  {
    id: 'hook-short',
    w: 469.33,
    story: [{ name: 'hook-short' }],
    label: 'Thread hook rows, the threads a reply started as the conversation lists them: one needing input, one working with CI running',
  },
  {
    id: 'sprint-short',
    w: 469.33,
    story: [{ name: 'sprint-short', scale: 1.15 }],
    label: 'Project thread cards: one working with a pull request, one done with two',
  },
]
const kitTile = (id: string) => [...KIT_ROWS.flat(), ...AROUND_EXTRA_TILES].find((tile) => tile.id === id)!

type AroundColumn = { side: 'left' | 'right'; zoom: number; inner: number; height: number; ids: readonly string[]; weight?: number }

/**
 * Packs the tiles round the block: each side gets one or two columns of tiles (by its width) at the
 * zoom that fits a tile there, and each tile, in `AROUND_ORDER`, goes to the shortest column it fits in
 * that it wouldn't take past the block's height (8% over at most, and 2px for the heights' rounding). What fits nowhere runs in the row
 * under them. Heights are worked out from `AROUND_PIECES`, in screen px.
 */
function packAround(left: number, right: number, target: number) {
  const sides = (
    [
      ['left', left],
      ['right', right],
    ] as const
  )
    .filter(([, width]) => width >= AROUND_MIN_SIDE)
    .map(([side, width]) => ({ side, width, across: width >= AROUND_TWO_ACROSS * AROUND_TILE ? 2 : 1 }))
  // One scale for both sides: the smaller of what each side's tiles would take to fit.
  const zoom = Math.max(
    AROUND_MIN_ZOOM,
    Math.min(1, ...sides.map(({ width, across }) => width / (across * AROUND_TILE + (across - 1) * 16))),
  )
  const columns: (AroundColumn & { ids: string[] })[] = sides.flatMap(({ side, width, across }) => {
    const tile = (width / zoom - (across - 1) * 16) / across
    return Array.from({ length: across }, () => ({ side, zoom, inner: tile - 2 * AROUND_TILE_PAD, height: 0, ids: [] as string[] }))
  })
  const below: string[] = []
  for (const id of AROUND_ORDER) {
    const piece = AROUND_PIECES[id]
    const added = (c: AroundColumn) =>
      c.zoom * ((c.ids.length ? 16 : 0) + 2 * AROUND_TILE_PAD + piece.h * Math.min(1, c.inner / piece.w))
    const fits = (c: AroundColumn) =>
      (piece.live ? c.inner >= piece.w : c.inner >= piece.w * 0.6) && c.height + added(c) <= target * 1.08 + 2
    const open = columns.filter(fits)
    if (!open.length) {
      below.push(id)
      continue
    }
    const column = open.reduce((a, b) => (b.height < a.height ? b : a))
    column.height += added(column)
    column.ids.push(id)
  }
  return { columns, below, zoom }
}

/**
 * A big screen's collage, placed by hand (Nov 30 2026; the user liked the 27" shot and wanted it
 * seamless): from `AROUND_HAND_MIN` wide (a 27" monitor's 2560 is the one tuned), two columns a side
 * with every tile beside the block and none in a row under it. Left: the project selector with the
 * thread hook row beside it, the rest under them; right: the composer across the top, then the
 * question over the launchpad beside the subagent turn over the projects. Each side has its own zoom
 * (`AROUND_HAND_ZOOM`); the left's never more than keeps the project selector (a live piece, 271 wide)
 * whole in a left column.
 */
const AROUND_HAND_MIN = 2300
/** Each side's scale, capped, tuned at 2560 so the sides come out about level (0.84 / 0.92 until the sprint
    and answered cards came in, Nov 30 2026). The left is also held to what keeps the picker whole. */
const AROUND_HAND_ZOOM = { left: 0.8, right: 0.92 }
const AROUND_HAND = {
  // Re-sorted Nov 30 2026 when the live Storybook pieces came in at their own sizes: the assignment whose
  // columns end most level (searched over every split, the project selector and hook rows kept at the top).
  // The sprint cards (four, a touch larger, Nov 30 2026) in the wider left column so they keep their size.
  left: [
    ['picker', 'sprint', 'usage'],
    // The thread cards two down (the user's ask, Nov 30 2026), so their purple wallpaper isn't beside the
    // project selector's blue one.
    ['hook', 'background', 'pills', 'threads', 'launchpad'],
  ],
  right: [
    ['model', 'question'],
    ['subagent', 'projects', 'answered'],
  ],
  /** The right columns' shares. */
  rightWeights: [1, 1],
  /** The left columns' shares: the second (pictures only) a little narrower, so its five tiles end with the first's three. */
  leftWeights: [1.12, 0.88],
}

function handAround(left: number) {
  // A left column's inner width at zoom z is (left / z - 16) / 2 - 2 * pad; it has to hold the picker.
  const picker = AROUND_PIECES.picker.w + 2
  const leftZoom = Math.min(AROUND_HAND_ZOOM.left, left / (2 * (picker + 2 * AROUND_TILE_PAD) + 16))
  const rightZoom = AROUND_HAND_ZOOM.right
  const columns: AroundColumn[] = [
    ...AROUND_HAND.left.map((ids, i) => ({ side: 'left' as const, zoom: leftZoom, inner: 0, height: 0, ids, weight: AROUND_HAND.leftWeights[i] })),
    ...AROUND_HAND.right.map((ids, i) => ({ side: 'right' as const, zoom: rightZoom, inner: 0, height: 0, ids, weight: AROUND_HAND.rightWeights[i] })),
  ]
  return { columns, below: [] as string[], zoom: rightZoom }
}

/**
 * A laptop's collage, placed by hand (Nov 30 2026; the user wanted the 14" MacBook touched up): under
 * `AROUND_LAPTOP.max` wide (a composition under about a 1830 window; 1512 is the one tuned). The left
 * strip beside the block (about 110 at 1512) stays empty, since the block keeps to the tab's edge. The
 * right side: the composer across the top (its whole width, so it's never cropped), then the small tiles
 * two across in `cols`, then the wide pieces across the side (`spans`), each only while the side stays
 * within the block's height (6% over at most); under the block, the rest in columns (`below`). The zoom is
 * the largest, up to `zoom`, that keeps the project selector whole in a column.
 */
const AROUND_LAPTOP = {
  max: 1800,
  zoom: 0.8,
  // Re-sorted Nov 30 2026 when the live Storybook pieces came in at their own sizes: the split (searched over
  // all of them) where the two columns match, the side ends with the block and the columns under it level.
  // Re-sorted again when the rules were trimmed (Nov 30 2026): the side now ends with the block (1258 to its
  // 1264) so the rows under it start right under it, not under the side's foot. The thread cards sit after
  // the model picker, away from the project selector.
  cols: [
    ['picker', 'model', 'threads'],
    ['hook', 'background', 'usage', 'launchpad'],
  ],
  spans: ['question'],
  /** Under the block, in columns: a span that doesn't fit beside the block joins the shortest. The sprint
      cards stand alone in theirs, wide enough to draw a touch larger. */
  below: [['sprint'], ['subagent', 'answered'], ['pills', 'projects']],
  /** Two across draws smaller than this on a narrow right side (1280, about 330 wide): it goes to `packAround`'s one column. */
  minTwoUpZoom: 0.65,
}

function laptopAround(left: number, right: number, target: number) {
  const picker = AROUND_PIECES.picker.w + 2
  const fit = right / (2 * (picker + 2 * AROUND_TILE_PAD) + 16)
  if (fit < AROUND_LAPTOP.minTwoUpZoom) return { ...packAround(left, right, target), composerBelow: true }
  const zoom = Math.min(AROUND_LAPTOP.zoom, fit)
  const side = right / zoom
  const colInner = (side - 16) / 2 - 2 * AROUND_TILE_PAD
  const spanInner = side - 2 * AROUND_TILE_PAD
  // A tile's height in board px: its padding and its piece, scaled down if the tile is narrower.
  const tileHeight = (id: string, inner: number) => {
    const piece = AROUND_PIECES[id]
    return 2 * AROUND_TILE_PAD + piece.h * Math.min(1, inner / piece.w)
  }
  const columnHeight = (ids: readonly string[]) => ids.reduce((sum, id, i) => sum + (i ? 16 : 0) + tileHeight(id, colInner), 0)
  let height = tileHeight(AROUND_TOP_RIGHT, spanInner) + 16 + Math.max(...AROUND_LAPTOP.cols.map(columnHeight))
  const spans: string[] = []
  const below: string[] = []
  for (const id of AROUND_LAPTOP.spans) {
    const added = 16 + tileHeight(id, spanInner)
    if (below.length === 0 && (height + added) * zoom <= target * 1.06 + 2) {
      spans.push(id)
      height += added
    } else below.push(id)
  }
  const columns: AroundColumn[] = AROUND_LAPTOP.cols.map((ids) => ({ side: 'right' as const, zoom, inner: colInner, height: 0, ids }))
  const belowCols = AROUND_LAPTOP.below.map((ids) => [...ids])
  // Under the block the columns run from its left edge to the right (Nov 30 2026), not the window's edge.
  const belowInner = (right + AROUND_GAP + AROUND_BLOCK) / zoom / belowCols.length - 2 * AROUND_TILE_PAD
  for (const id of below) {
    const heights = belowCols.map((ids) => ids.reduce((sum, i) => sum + 16 + tileHeight(i, belowInner), 0))
    belowCols[heights.indexOf(Math.min(...heights))].push(id)
  }
  return { columns, below: [] as string[], belowCols, zoom, spans, composerBelow: false }
}

/**
 * A 16" screen's collage (the user's ask, Nov 30 2026): a composition from `AROUND_SIXTEEN.min` to the
 * laptop band's top, about a 1630 to 1830 window (1728 the one tuned). Everything sits beside the block on
 * the right, with nothing under it: the launchpad, the background work + dictation tile, the projects and
 * the usage menu aren't shown, the hook rows drop to two (`hook-short`) in the launchpad's stead and the
 * sprint cards to two (`sprint-short`), and the answered card goes; the subagent turn runs across the
 * side's foot. The tiles run tighter (`pad`, 20 against the board's 32) and
 * a little under the board's 0.72, the largest scale where all of it fits beside the block. Searched for
 * the split whose side ends with the block (1264).
 */
const AROUND_SIXTEEN = {
  min: 1600,
  zoom: 0.7,
  pad: 20,
  cols: [
    ['picker', 'hook-short', 'threads'],
    ['model', 'pills', 'sprint-short'],
  ],
  spans: ['question', 'subagent'],
  /** The project selector, the thread cards and the two hook rows drawn larger in their tiles (the user found them too small),
      and the model picker and sprint cards beside them a little larger, so the two columns end level. */
  scale: { picker: 1.25, threads: 1.25, 'hook-short': 1.35, model: 1.2, 'sprint-short': 1.4 } as Record<string, number>,
}

function sixteenAround(right: number) {
  const zoom = Math.min(AROUND_SIXTEEN.zoom, right / (2 * (AROUND_PIECES.picker.w + 2 + 2 * AROUND_SIXTEEN.pad) + 16))
  const columns: AroundColumn[] = AROUND_SIXTEEN.cols.map((ids) => ({ side: 'right' as const, zoom, inner: 0, height: 0, ids }))
  return { columns, below: [] as string[], zoom, spans: AROUND_SIXTEEN.spans, pad: AROUND_SIXTEEN.pad, scale: AROUND_SIXTEEN.scale, composerBelow: false }
}

/** Watches an element's width (or height) and returns it, starting from `initial`. */
function useBoxSize(ref: { current: HTMLElement | null }, initial: number, axis: 'width' | 'height' = 'width') {
  const [size, setSize] = useState(initial)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setSize(axis === 'width' ? el.clientWidth : el.offsetHeight)
    read()
    const observer = new ResizeObserver(read)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, axis])
  return size
}

/**
 * The around layout (Nov 30 2026): the window's width, 16 off each edge. The steps block (the steps
 * only) lines up under the themes card's tab, at its left edge and width; the kit's tiles fill the
 * room either side at their natural size (nothing stretched: a first pass stretched one tile a side to
 * the block's height and read empty), packed by `packAround`, with the composer pinned across the top
 * of the right side; the tiles that don't fit beside it wrap in rows under all three. The design lint's
 * rules sit in the block under their step, so it runs on past the tiles. The block stays at 1x.
 */
function KitAround() {
  const columnRef = useRef<HTMLDivElement>(null)
  const ref = useRef<HTMLDivElement>(null)
  const blockRef = useRef<HTMLDivElement>(null)
  const column = useBoxSize(columnRef, 951)
  const width = useBoxSize(ref, 1480)
  const blockHeight = useBoxSize(blockRef, 800, 'height')
  // The rules sit in the block (Nov 30 2026) and run it past the tiles on purpose: the packer still aims
  // at the steps' own height (the block less the rules and the 24 over them), so the tiles don't move.
  const rulesRef = useRef<HTMLDivElement>(null)
  const rulesHeight = useBoxSize(rulesRef, 0, 'height')
  const stepsHeight = blockHeight - (rulesHeight ? rulesHeight + 24 : 0)
  // The page's column is centred in the window, as the breakout below assumes.
  const offset = (width - column) / 2
  const block = Math.min(AROUND_BLOCK, column)
  const left = offset - AROUND_GAP
  const right = width - offset - block - AROUND_GAP
  const placed: {
    columns: AroundColumn[]
    below: string[]
    belowCols?: string[][]
    zoom: number
    spans?: readonly string[]
    composerBelow?: boolean
    pad?: number
    scale?: Record<string, number>
  } =
    width >= AROUND_HAND_MIN
      ? handAround(left)
      : width >= AROUND_SIXTEEN.min && width < AROUND_LAPTOP.max
        ? sixteenAround(right)
        : width < AROUND_LAPTOP.max
          ? laptopAround(left, right, blockHeight)
          : packAround(left, right, stepsHeight)
  const { columns, below, zoom } = placed
  // What runs under the block starts at its left edge, so nothing pokes out past it on the left (the user's
  // ask, Nov 30 2026). Set as padding outside the zoomed rows, so it's in screen px.
  const underBlock = { paddingLeft: Math.max(0, offset), marginTop: 16 }
  const hasRight = columns.some((c) => c.side === 'right')
  const sideView = (side: AroundColumn['side']) => {
    const cols = columns.filter((c) => c.side === side)
    if (!cols.length) return <div />
    return (
      <div style={{ zoom: cols[0].zoom, display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
        {side === 'right' && !placed.composerBelow && <KitTileBox tile={kitTile(AROUND_TOP_RIGHT)} pad={placed.pad} />}
        <div style={{ display: 'grid', gridTemplateColumns: cols.map((c) => `minmax(0, ${c.weight ?? 1}fr)`).join(' '), gap: 16, alignItems: 'start', minWidth: 0 }}>
          {cols.map((c, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
              {c.ids.map((id) => (
                <KitTileBox key={id} tile={kitTile(id)} pad={placed.pad} scale={placed.scale?.[id]} />
              ))}
            </div>
          ))}
        </div>
        {side === 'right' && placed.spans?.map((id) => <KitTileBox key={id} tile={kitTile(id)} pad={placed.pad} />)}
      </div>
    )
  }
  // The composer runs under the block when there's no right side, or one too narrow to hold it whole.
  const belowTiles = (hasRight && !placed.composerBelow ? below : [AROUND_TOP_RIGHT, ...below]).map(kitTile)
  // At least the column's width, so the block can always reach the tab's left edge.
  const breakout = `max(100%, calc(100vw - ${AROUND_EDGE * 2}px))`
  return (
    <div ref={columnRef}>
      <div ref={ref} style={{ width: breakout, marginLeft: `calc((100% - ${breakout}) / 2)` }}>
        <div role="group" aria-label="The design system's parts among no3y Code components from the Figma kit, in Flat Glass">
          {/* No grid gap: the side tracks carry it as padding, so an empty side takes no room. */}
          <div style={{ display: 'grid', gridTemplateColumns: `${Math.max(0, offset)}px ${block}px minmax(0, 1fr)`, alignItems: 'start' }}>
            <div style={{ paddingRight: AROUND_GAP, minWidth: 0 }}>{sideView('left')}</div>
            <CurvedThemed style={{ minWidth: 0 }}>
              <div ref={blockRef}>
                <CurvedBlocks
                  blocks={storyBlocks(
                    <div ref={rulesRef}>
                      <LintRules narrow />
                    </div>,
                  )}
                  joined
                />
              </div>
            </CurvedThemed>
            <div style={{ paddingLeft: AROUND_GAP, minWidth: 0 }}>{sideView('right')}</div>
          </div>
          {/* The laptop layout's pieces under the block, in columns of their own. */}
          {placed.belowCols && (
            <div style={underBlock}>
              <div
                style={{
                  zoom,
                  display: 'grid',
                  gridTemplateColumns: `repeat(${placed.belowCols.length}, minmax(0, 1fr))`,
                  gap: 16,
                  alignItems: 'start',
                }}
              >
                {placed.belowCols.map((ids, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
                    {ids.map((id) => (
                      <KitTileBox key={id} tile={kitTile(id)} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* What didn't fit beside the block, in rows like the board's: a tile a track, a wide piece two. */}
          {belowTiles.length > 0 && (
            <div style={underBlock}>
              <div
                style={{
                  zoom,
                  display: 'grid',
                  gridTemplateColumns: `repeat(auto-fill, minmax(${AROUND_TILE}px, 1fr))`,
                  gridAutoFlow: 'row dense',
                  gap: 16,
                }}
              >
                {belowTiles.map((tile) => (
                  <div key={tile.id} style={{ display: 'grid', minWidth: 0, gridColumn: AROUND_PIECES[tile.id].w > AROUND_TILE - 2 * AROUND_TILE_PAD ? 'span 2' : undefined }}>
                    <KitTileBox tile={tile} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * The design-system chapter. The opening curved card holds the three-theme slider with the story on
 * its tab; then the kit's heading, numbers and four parts over one board (`KitSection`).
 */
export default function No3yDesignSystemStory({ compare }: { compare?: ComponentProps<typeof CompareSlider> }) {
  const isMobile = useIsMobile()
  const around = KIT_LAYOUT === 'around' && !isMobile
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 48 : 96 }}>
      {/* The page's three-theme slider (Nov 19 2026; the opener until then) leads the chapter, where
          the themes are talked about. The live token bridge it replaced is kept in
          ~/.t3-fork/scratch/no3y-capture/design-system/No3yDesignSystemStory.with-token-bridge.tsx. */}
      {/* The steps run under the tab at the card's full width (Nov 30 2026), each a row, so the design
          lint's three groups fit side by side under its step. Beside a narrowed tab they left a tall gap
          under it once the pictures that filled it (Code Connect, Storybook) were removed. */}
      {around ? (
        <>
          <CurvedCard
            bleed
            media={compare ? <CompareSlider {...compare} phoneCrop={NO3Y_HERO_CROP} /> : null}
            copy={<CurvedCopy heading="Building my agentic design system" body={STORY_INTRO} />}
          />
          <KitAround />
        </>
      ) : (
        <>
          <CurvedCard
            bleed
            media={compare ? <CompareSlider {...compare} phoneCrop={NO3Y_HERO_CROP} /> : null}
            copy={<CurvedCopy heading="Building my agentic design system" body={STORY_INTRO} />}
            stack={<CurvedBlocks blocks={storyBlocks(<LintRules />)} joined wide />}
            stackBelow
          />
          <KitSection />
        </>
      )}

    </div>
  )
}

/** The quiet board's rows, by tile: every tile of the kit, each row's pieces near one height. `fr` is a tile's share. */
const QUIET_ROWS: readonly (readonly (readonly [id: string, fr: number])[])[] = [
  [['picker', 1], ['model', 1], ['usage', 1], ['threads', 1], ['launchpad', 1]],
  [['composer', 1], ['answered', 1]],
  [['hook', 484], ['pills', 462], ['projects', 508], ['background', 438]],
  [['question', 660], ['subagent', 760], ['sprint', 460]],
]
/** The concave turn where the card under the board meets its foot, as on the sidebar's (`InsetSurface`). */
const FOOT_CURVE = 28
/** Between tiles, in board px. */
const QUIET_KIT_GAP = 24
/** A tile's corner in board px: 20 on screen, at the board's scale. */
const QUIET_KIT_RADIUS = 28
/**
 * A row's columns. The third row's first two tiles fill the row above's left half exactly, so the projects
 * start on the same line as the answered card and the surface turns cleanly between the two wallpapers.
 */
const quietColumns = (row: (typeof QUIET_ROWS)[number], width: number) => {
  const inner = (tiles: typeof row, room: number) => {
    const total = tiles.reduce((sum, [, fr]) => sum + fr, 0)
    return tiles.map(([, fr]) => ((room - QUIET_KIT_GAP * (tiles.length - 1)) * fr) / total)
  }
  if (row.length !== 4) return inner(row, width)
  const half = (width - QUIET_KIT_GAP) / 2
  return [...inner(row.slice(0, 2), half), ...inner(row.slice(2), half)]
}
/** The board at its full scale: narrower than this, in its own px, it scales down whole. */
const QUIET_BOARD = 1940

/**
 * The kit board in the quiet project layout (Dec 6 2026): the same live pieces, the glass ones on their
 * wallpapers and the rest on the page's light fill, each on a dark card of the app's own fill. Since
 * Dec 7 2026 (the user's ask) the light tiles are one connected surface (`KitSurface`), not a card each.
 * `text` runs under the board on the page's column, and `card` hangs off the board's foot at its right, part
 * of the same surface. On a phone the card follows the text on its own.
 */
export function KitQuietBoard({ text, card }: { text: ReactNode; card: ReactNode }) {
  const isMobile = useIsMobile()
  const ref = useRef<HTMLDivElement>(null)
  const width = useBoxSize(ref, 1416)
  const phoneRef = useRef<HTMLDivElement>(null)
  const phoneWidth = useBoxSize(phoneRef, 358)
  const tile = (id: string) => <QuietTile key={id} tile={kitTile(id)} />
  const group = { role: 'group', 'aria-label': 'no3y Code components from the Figma kit, in Flat Glass', 'data-kit-board': '' }
  if (isMobile) {
    return (
      <>
      <div {...group} ref={phoneRef} style={{ position: 'relative', isolation: 'isolate', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: PHONE_KIT_GAP }}>
        <KitSurface width={phoneWidth} gap={PHONE_KIT_GAP} radius={QUIET_KIT_RADIUS * PHONE_KIT_ZOOM} />
        {QUIET_PHONE_ORDER.map((id) => (
          <div key={id} style={{ zoom: PHONE_KIT_ZOOM, display: 'grid', gridColumn: PHONE_KIT_SPAN.has(id) ? '1 / -1' : undefined }}>
            {tile(id)}
          </div>
        ))}
      </div>
      {text}
      <div style={{ background: QUIET_PANEL, borderRadius: QUIET_RADIUS, padding: 20 }}>{card}</div>
      </>
    )
  }
  const zoom = Math.min(KIT_SCALE, width / QUIET_BOARD)
  const board = width / zoom
  return (
    <WideBoard>
      <div ref={ref} style={{ isolation: 'isolate' }}>
        <div {...group} style={{ zoom, position: 'relative', isolation: 'isolate', display: 'flex', flexDirection: 'column', gap: QUIET_KIT_GAP }}>
          <KitSurface width={board} gap={QUIET_KIT_GAP} radius={QUIET_KIT_RADIUS} />
          {QUIET_ROWS.map((row) => (
            <div key={row[0][0]} style={{ display: 'grid', gridTemplateColumns: quietColumns(row, board).map((w) => `minmax(0, ${w}fr)`).join(' '), gap: QUIET_KIT_GAP }}>
              {row.map(([id]) => tile(id))}
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) clamp(280px, 28%, 420px)', columnGap: space['4xl'], alignItems: 'start' }}>
          <div style={{ paddingLeft: `calc((${width}px - ${QUIET_MAX}) / 2)` }}>{text}</div>
          <div style={{ position: 'relative', padding: `${space.lg} 32px 32px` }}>
            {/* Under the board (its pieces' shadows fall on it), reaching up past the board's rounded corner. */}
            <span aria-hidden style={{ position: 'absolute', zIndex: -1, inset: `${-QUIET_KIT_RADIUS - 4}px 0 0`, background: QUIET_PANEL, borderRadius: `0 0 ${QUIET_RADIUS}px ${QUIET_RADIUS}px` }} />
            <span
              aria-hidden
              style={{
                position: 'absolute',
                zIndex: -1,
                top: -1,
                right: 'calc(100% - 1px)',
                width: FOOT_CURVE + 1,
                height: FOOT_CURVE + 1,
                background: `radial-gradient(circle ${FOOT_CURVE}px at 0 100%, transparent ${FOOT_CURVE - 0.5}px, ${QUIET_PANEL} ${FOOT_CURVE}px)`,
              }}
            />
            {card}
          </div>
        </div>
      </div>
    </WideBoard>
  )
}

/** The phone's order, with the usage menu under the model menu so the two join. */
const QUIET_PHONE_ORDER = ['picker', 'model', 'threads', 'usage', ...PHONE_KIT_ORDER.slice(4)]

/**
 * The light surface under the board: the whole board in one shape, cut back a gap round each wallpaper
 * tile, every outside corner the tiles' own and every notch concentric with the tile in it. Drawn in the
 * board's own px (`width`) and measured as shares of it, so neither its zoom nor `Reveal`'s scale matters.
 */
function KitSurface({ width, gap, radius: corner }: { width: number; gap: number; radius: number }) {
  const ref = useRef<SVGSVGElement>(null)
  const [shape, setShape] = useState({ d: '', h: 0 })
  useLayoutEffect(() => {
    const board = ref.current?.parentElement
    if (!board) return
    const measure = () => {
      const box = board.getBoundingClientRect()
      if (!box.width) return
      const unit = width / box.width
      // Edges within a px are one edge: a sliver of a step would leave a square corner.
      const edges: number[] = [0, width, box.height * unit]
      const snap = (v: number) => {
        const near = edges.find((e) => Math.abs(e - v) < 1.5)
        if (near === undefined) edges.push(v)
        return near ?? v
      }
      const carve = [...board.querySelectorAll('[data-kit-wall]')].map((el) => {
        const b = el.getBoundingClientRect()
        const x = snap((b.left - box.left) * unit - gap)
        const y = snap((b.top - box.top) * unit - gap)
        return { x, y, w: snap((b.right - box.left) * unit + gap) - x, h: snap((b.bottom - box.top) * unit + gap) - y }
      })
      const h = box.height * unit
      const d = unionPath([{ x: 0, y: 0, w: width, h }], corner, corner + gap, carve)
      setShape((prev) => (prev.d === d && prev.h === h ? prev : { d, h }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(board)
    for (const el of board.querySelectorAll('[data-kit-wall]')) observer.observe(el)
    return () => observer.disconnect()
  }, [width, gap, corner])
  return (
    <svg ref={ref} aria-hidden viewBox={`0 0 ${width} ${shape.h || 1}`} preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none' }}>
      <path d={shape.d} style={{ fill: QUIET_PANEL }} />
    </svg>
  )
}

/** Pieces with a fill of their own (their corner, in px) stand straight on the light card. */
const QUIET_OWN_FILL: Record<string, number> = { model: 18, usage: 12, launchpad: 12 }

function QuietTile({ tile }: { tile: KitTile }) {
  const isMobile = useIsMobile()
  const live = tile.live
  const ownFill = QUIET_OWN_FILL[tile.id]
  const cardPad = ownFill ? 0 : 20
  return (
    <div
      role={live ? 'group' : undefined}
      aria-label={live ? tile.label : undefined}
      data-kit-wall={tile.wall}
      style={{
        // The rest stand on the board's one surface (`KitSurface`).
        background: tile.wall ? `url(${KIT_DIR}/${tile.wall}.webp) center / cover no-repeat` : undefined,
        borderRadius: QUIET_KIT_RADIUS,
        padding: isMobile ? 24 : live ? 32 : 36,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 0,
        overflow: tile.wall ? 'hidden' : undefined,
      }}
    >
      {live === 'composer' && <KitGlassComposer />}
      {live === 'projects' && <KitGlassProjects />}
      {live === 'threads' && <KitGlassThreads />}
      {live === 'picker' && <KitGlassPicker />}
      {!live && (
        <div
          style={{
            // `KitLiveStory` scales to the room it's given, so the card takes its piece's own width.
            width: AROUND_PIECES[tile.id].w + cardPad * 2,
            maxWidth: '100%',
            boxSizing: 'border-box',
            padding: cardPad,
            borderRadius: ownFill ?? 16,
            background: ownFill ? undefined : KIT_TILE,
            boxShadow: QUIET_SHADOW,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: isMobile ? 12 : 16,
          }}
        >
          {tile.story?.map((piece) => <KitLiveStory key={piece.name} name={piece.name} label={piece.label ?? tile.label ?? piece.name} />)}
          {tile.pieces?.map((piece) => <KitImg key={piece.id} piece={piece} />)}
        </div>
      )}
    </div>
  )
}
