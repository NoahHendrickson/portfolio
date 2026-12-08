import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import PhoneCrop from './PhoneCrop'
import { cropInner, type PhoneCropRect } from '../phoneCrop'
import { WorkflowCarousel, type WorkflowFeature } from './No3yStoryExtras'
import PhoneSwipe from './PhoneSwipe'
import { InsetSurface, Lead, LeadWithLinks, Note, QuietMedia, QuietPage, QuietSection, TextCards } from './Quiet'
import ScrubbableClip from './ScrubbableClip'
import BuildCard from './conflux/BuildCard'
import ItemDetails from './conflux/ItemDetails'
import { EmptyTile, ItemTile, ItemTileSet } from './conflux/ItemTile'
import { ARMOR_TILES, ITEM_TILE_SET } from './conflux/itemData'
import LoadoutCard from './conflux/LoadoutCard'
import PopularityCard from './conflux/PopularityCard'
import StatTargets from './conflux/StatTargets'
import WeaponList from './conflux/WeaponList'
import { SheetImg } from './Sheet'
import { projects, STAT_BUILDER_SITE } from '../data/projects'
import { radius, space } from '../design-system/tokens'
import { useIsMobile } from '../hooks/useIsMobile'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { QUIET_SOFT, QUIET_INNER_RADIUS, quietCardText } from '../quietStyle'
import './D2Conflux.css'

/*
  `/work/stat-builder`, in the quiet layout no3y Code and the onboarding study run (`Quiet.tsx`,
  Dec 7 2026; the curved cards before): big two-tone text in place of headings, the app's windows on
  the home page's D2 yellow, and the live components on the app's own Slate.

  The armor table, loadouts and the clip are the live app signed in with real gear, taken in October
  2026 on the Slate theme in a 2560 × 1440 window (a 27" monitor) at 2×; the hero is the home page's
  1600-wide capture.
*/

const project = projects['stat-builder']

/**
 * The page re-points the accent to a gold off the app's exotic colour
 * (`--exotic` #ceae33 in D2 Conflux's globals.css, which read brown on the
 * button; an orange gold #d69e1f came next, then a pastel #f0d27a, then this yellower one), so Contact matches the product, as
 * onboarding does with Meridial's magenta (Nov 5 2026). Dark ink: white on a
 * pastel is unreadable.
 */
const THEME = {
  '--color-orange': '#f6de62',
  '--color-orange-hover': '#ebd047',
  // Fixed dark ink, not the theme's inverse text, which turns cream in light mode.
  '--color-on-accent': '#0f0e0e',
} as React.CSSProperties
const GITHUB = 'https://github.com/NoahHendrickson/d2-stat-builder'
const ASSET = '/work/stat-builder/conflux'
/**
 * The app's component playground, live: /components/embed is the bare copy the app lets
 * this site frame. `VITE_CONFLUX_ORIGIN` points it at a local app server while working on it.
 */
const CONFLUX = import.meta.env.VITE_CONFLUX_ORIGIN ?? STAT_BUILDER_SITE
const PLAYGROUND_EMBED = new URL('/components/embed#button', CONFLUX).href
const PLAYGROUND = new URL('/components', STAT_BUILDER_SITE).href
/** The app's Slate backdrop (its globals.css), the ground for its own surfaces. */
const SLATE = 'linear-gradient(241.87deg, #374358 2.15%, #2f3841 93.13%)'

/** The home page's ground for D2 Conflux's window. */
const YELLOW = 'radial-gradient(120% 100% at 25% 15%, #ffe68c, #fed65a 55%, #f0bb36)'

/** What it does, on one card under the hero. Written by Gemini from the three paragraphs before it, in the user's voice (Dec 7 2026). */
const OVERVIEW = {
  head: 'D2 Conflux is a web app I built to manage Destiny 2 gear while playing.',
  text: 'The main feature is the build optimizer. Hitting specific armor stat tiers takes math you can’t do in your head, so it runs the combinations and tells you what to equip.',
  rest: 'You can also filter duplicates and clear junk rolls from your vault, search every weapon and its perks to figure out what to farm, and save loadouts to swap on the fly. There’s an items view too for seeing your characters and vault and moving gear around in real time.',
}

/** Tools are what the work was made with, not the code stack (`project.stack`, cut from here Nov 5 2026). */
const FACTS = [
  { head: 'Tools.', text: 'Figma, Cursor, shadcn/ui' },
  { head: 'Skills.', text: 'Product design, interaction design, design systems, design engineering, information architecture' },
]

export default function D2Conflux() {
  const isMobile = useIsMobile()
  const cardText = quietCardText(isMobile)

  return (
    <div style={THEME}>
      <QuietPage>
        <div id="overview">
          <header style={{ paddingTop: isMobile ? space.xl : space['3xl'], paddingBottom: isMobile ? space['2xl'] : space['4xl'] }}>
            <h1 className="sr-only">{project.title}</h1>
            <img src={`${ASSET}/site-icon.svg`} alt="" width={isMobile ? 40 : 48} height={isMobile ? 40 : 48} style={{ display: 'block' }} />
            <LeadWithLinks
              style={{ paddingTop: isMobile ? space['2xl'] : space['3xl'] }}
              head="D2 Conflux."
              text="Hardcore Destiny 2 players rely heavily on third-party tools and websites while playing. Finding armor, finding weapons and build-crafting aren’t supported well in-game."
              links={[
                { label: 'Website', href: STAT_BUILDER_SITE },
                { label: 'Repo', href: GITHUB },
              ]}
            />
          </header>
          <QuietMedia>
            <Hero />
          </QuietMedia>
          <TextCards columns={1}>
            <div style={{ maxWidth: 860, display: 'flex', flexDirection: 'column', gap: space.lg }}>
              <Note head={OVERVIEW.head} text={OVERVIEW.text} style={cardText} />
              {/* All in the second tone, so the two paragraphs read as one piece. */}
              <p style={{ ...cardText, margin: 0, color: QUIET_SOFT }}>{OVERVIEW.rest}</p>
            </div>
          </TextCards>
          <TextCards>
            {FACTS.map((fact) => (
              <Note key={fact.head} {...fact} style={cardText} />
            ))}
          </TextCards>
        </div>

        <QuietSection id="up-close" title="Up close">
          <Lead text="A few of the app’s components, live: drag the stat targets, open and close the build, pick perks, search the list, and open a loadout’s actions." />
          <Wide>
            <Collage />
          </Wide>
        </QuietSection>

        <QuietSection id="dream-build" title="Dream build">
          <Lead
            max={940}
            head="The optimizer shows you what armor pieces to equip"
            text="and what armor pieces you still need to get to achieve the target stats you select."
          />
          <QuietMedia>
            <Stage>
              <Browser path="/" of={isMobile ? CROPPED_BAR : undefined}>
                <Clip
                  phoneCrop={{ x: 0.22, y: 0, w: 0.7, h: 0.85 }}
                  src={`${ASSET}/dream-flow.mp4`}
                  hevc={`${ASSET}/dream-flow-hevc.mp4`}
                  poster={`${ASSET}/dream-flow-poster.jpg`}
                  alt="Screen recording: picking Warlock and Getaway Artist, setting Health 70, Grenade 150 and Class 100, opening the top build, then in Dream build lowering Weapons and raising Super until it suggests replacing the helmet with a Demolitionist helmet"
                />
              </Browser>
            </Stage>
          </QuietMedia>
        </QuietSection>

        <QuietSection id="pages" title="Armor, weapons and loadouts">
          <WorkflowCarousel features={PAGES} quiet label="Armor table, Weapon search and Loadouts" />
        </QuietSection>

        <QuietSection id="components" title="Component library">
          <LeadWithLinks
            head="Component library."
            text="The app’s own components, running live from d2conflux.com. Change their props, force hover, focus and pressed states, switch themes, and copy the code."
            links={[{ label: 'Open full screen', href: PLAYGROUND }]}
            style={{ paddingBottom: isMobile ? 0 : space.lg }}
          />
          <Wide>
            <ComponentStrip />
          </Wide>
        </QuietSection>

        <QuietSection id="feedback" title="Community feedback">
          <InsetSurface
            text={
              <Lead
                head="Built for one very picky player, then shared."
                text="I made it for myself and posted it to a Destiny community. These are some of the messages that came back."
                style={{ paddingBottom: 0 }}
              />
            }
            stage={<Feedback />}
          />
        </QuietSection>

        <QuietSection id="try-it" title="Try it">
          <LeadWithLinks
            head="Try it with your own vault."
            text="Sign in with Bungie. It’s free, and it works on your phone too."
            links={[
              { label: 'Open D2 Conflux', href: STAT_BUILDER_SITE },
              { label: 'More of my work', href: '/work' },
            ]}
          />
        </QuietSection>
      </QuietPage>
    </div>
  )
}

/**
 * Each message's screenshot, cut to its text (`crop`, export px: some carry a sliver of the next message)
 * and drawn so every one's type is the same size: the desktop app's captures (`scale`) have smaller type
 * than the phone's. `ground` is the screenshot's own, which carries on as its bubble.
 */
type Message = { file: string; size: [number, number]; crop: [x: number, y: number, w: number, h: number]; ground: string; scale?: number }
const MESSAGES: Message[][] = [
  [
    { file: 'owned-only', size: [1016, 881], crop: [28, 8, 960, 862], ground: '#1a191e' },
    { file: 'best-one', size: [996, 251], crop: [30, 4, 905, 244], ground: '#1a191e' },
    { file: 'works-great', size: [811, 248], crop: [12, 2, 700, 184], ground: '#1a191e' },
  ],
  [
    { file: 'thinks-of-everything', size: [1141, 594], crop: [18, 0, 1104, 580], ground: '#191a1c', scale: 960 / 1104 },
    { file: 'table-page', size: [606, 259], crop: [2, 0, 570, 259], ground: '#201f24' },
    { file: 'helpful-links', size: [1206, 262], crop: [200, 44, 872, 182], ground: '#1a191e' },
    { file: 'theoretical-button', size: [666, 66], crop: [14, 5, 646, 46], ground: '#191a1c', scale: 1.35 },
    { file: 'dream-build', size: [554, 78], crop: [26, 14, 494, 44], ground: '#0f0f0f', scale: 1.35 },
  ],
]
/** The widest message, which fills its column. */
const MESSAGE_MAX = 960

/** The messages as chat bubbles on the yellow, two columns that end about level. */
function Feedback() {
  const isMobile = useIsMobile()
  const shots = project.landing?.feedback?.shots ?? []
  const pad = 14
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))',
        alignItems: 'start',
        gap: space.md,
        padding: isMobile ? space.md : space['2xl'],
        background: YELLOW,
        borderRadius: QUIET_INNER_RADIUS,
      }}
    >
      {MESSAGES.map((column) => (
        <div key={column[0].file} style={{ display: 'flex', flexDirection: 'column', gap: space.md }}>
          {column.map(({ file, size: [w, h], crop, ground, scale = 1 }) => {
            const src = `/work/stat-builder/feedback-${file}.jpg`
            const rect = { x: crop[0] / w, y: crop[1] / h, w: crop[2] / w, h: crop[3] / h }
            return (
              <div
                key={file}
                style={{
                  boxSizing: 'border-box',
                  width: `calc((100% - ${pad * 2}px) * ${(crop[2] * scale) / MESSAGE_MAX} + ${pad * 2}px)`,
                  padding: pad,
                  borderRadius: radius.lg,
                  background: ground,
                }}
              >
                <div style={{ position: 'relative', overflow: 'hidden', aspectRatio: `${crop[2]} / ${crop[3]}` }}>
                  <div style={cropInner(rect)}>
                    <img
                      src={src}
                      alt={shots.find((shot) => shot.src === src)?.alt ?? ''}
                      loading="lazy"
                      decoding="async"
                      style={{ display: 'block', width: '100%', height: '100%' }}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

/** The ground the clip's window stands on; on a phone 8 round a window the screen's width. */
function Stage({ children }: { children: ReactNode }) {
  const isMobile = useIsMobile()
  if (isMobile) return <div style={{ background: YELLOW, padding: 8 }}>{children}</div>
  return (
    <div style={{ display: 'grid', alignItems: 'center', aspectRatio: '3 / 2', background: YELLOW }}>
      <div style={{ width: '90%', margin: '0 auto' }}>{children}</div>
    </div>
  )
}

/** The optimizer, the home page's window; on a phone two screens wide, swiped between its halves over the yellow. */
function Hero() {
  const window = (
    <Browser path="/">
      {/* Its foot, the sidebar's account row, is cut off as on the home page. */}
      <div style={{ aspectRatio: '1600 / 990', overflow: 'hidden' }}>
        <img
          src="/work/stat-builder/home-optimizer.webp"
          srcSet="/work/stat-builder/home-optimizer-1600.webp 1600w, /work/stat-builder/home-optimizer.webp 3200w"
          sizes="(max-width: 900px) 200vw, 1000px"
          alt="D2 Conflux's stat optimizer on a Warlock: Grenade 90, Super 150, Class 30 and Weapons 180 targets, three major mods, Mataiodoxía and the Hezen Lords set required, and the second of two builds opened: its stats, mods, tuning and the masterwork left to finish"
          width={3200}
          height={2132}
          fetchPriority="high"
          style={{ display: 'block', width: '100%', height: 'auto' }}
        />
      </div>
    </Browser>
  )
  return (
    <PhoneSwipe
      plate={YELLOW}
      pad={8}
      label="The optimizer, two screens wide: swipe for the other side"
      fallback={
        <div style={{ display: 'grid', alignItems: 'center', aspectRatio: '16 / 9', background: YELLOW }}>
          <div style={{ width: '77%', margin: '0 auto' }}>{window}</div>
        </div>
      }
    >
      {window}
    </PhoneSwipe>
  )
}

/**
 * One of the switcher's slides: a full-window capture drawn larger than its stage, running off its right
 * (where the 2560 window is empty) and its foot, so the UI reads. `whole` keeps its full width, for a page that fills it. A phone shows `crop` of it.
 */
function PageSlide({ path, src, alt, crop, whole = false }: { path: string; src: string; alt: string; crop: PhoneCropRect; whole?: boolean }) {
  const isMobile = useIsMobile()
  const still = (
    <PhoneCrop crop={crop} aspect={16 / 9}>
      <SheetImg shot={{ src, alt, aspect: '3200 / 1800' }} />
    </PhoneCrop>
  )
  if (isMobile)
    return (
      <Stage>
        <Browser path={path} of={CROPPED_BAR}>
          {still}
        </Browser>
      </Stage>
    )
  return (
    <div style={{ position: 'relative', aspectRatio: '16 / 9', background: YELLOW, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: '6%', top: '9%', width: whole ? '88%' : '110%' }}>
        <Browser path={path} side={!whole}>
          {still}
        </Browser>
      </div>
    </div>
  )
}

/** The app's other pages, each with its text above. The phone crops share one ratio, so the slides are level. */
const PAGES: WorkflowFeature[] = [
  {
    id: 'armor',
    heading: 'The quickest and easiest armor filters and sorts',
    label: 'Sort your armor',
    body: 'Filtering and sorting your armor is a huge use case for players. Armor recently underwent a major rework which changed how players look for armor. Other tools did not update their complex filtering and searching tools to address this change and weren’t solving the need players now had.',
    media: (
      <PageSlide
        whole
        path="/armor"
        src={`${ASSET}/armor-table.jpg`}
        alt="The armor table: 973 pieces with name, class, archetype, tertiary and tuned stats, set bonus, a Searches count, and the six stat columns, filters and Cleanup and Duplicates views along the top"
        crop={{ x: 0.1, y: 0, w: 0.52, h: 0.7 }}
      />
    ),
  },
  {
    // Recaptured Oct 28 2026 off the app's own verify-d2 harness (stubbed sign-in, its full fixture
    // vault) after the details pane split into Stats / Perks / Popularity cards.
    id: 'weapons',
    heading: 'Find the roll',
    body: 'Every weapon in the game, filterable by trait, perk combo, barrel and magazine, or champion. Click perks to build a roll and the stat bars move with it. Hover any perk for community-tested numbers on what it really does. The popularity card shows how often players run each perk and combo, and one click tries the most popular roll.',
    media: (
      <PageSlide
        path="/weapons"
        src={`${ASSET}/weapon-search.jpg`}
        alt="Weapon search: the full catalog of 1,335 weapons as colored nameplates by element, and Fatebringer (Timelost) open in three cards: its stats, its perk grid with the most popular roll picked, and how popular each perk and combo is"
        crop={{ x: 0.318, y: 0, w: 0.462, h: 0.622 }}
      />
    ),
  },
  {
    id: 'loadouts',
    heading: 'Save it, then equip it in one click',
    body: 'Any build saves as a loadout with its subclass, mods, weapons and artifact. Equip pulls every piece out of the vault, slots the mods and swaps the exotic. Activity sets write a whole group of loadouts into the game’s own loadout slots at once.',
    media: (
      <PageSlide
        path="/loadouts"
        src={`${ASSET}/loadouts.jpg`}
        alt="The Loadouts page: two activity sets with Save in-game buttons, a list of 27 loadout names, and saved loadouts as cards, each with its subclass, aspects and fragments, five armor pieces with their mods, stat totals and an Equip button"
        crop={{ x: 0.335, y: 0.15, w: 0.52, h: 0.7 }}
      />
    ),
  },
].map((page) => ({ ...page, caption: <Lead max={1080} head={`${page.heading}.`} text={page.body} style={{ paddingBottom: 0 }} /> }))

/**
 * The app's component playground across the column: not a mockup but the app itself,
 * whose Slate backdrop is the band's colour (switching its theme repaints it).
 * The embed posts its content height and the frame takes it, so it never scrolls. Back
 * the other way goes the slice of the frame that's on screen, so the app's dialogs,
 * drawers and toasts open in view rather than halfway down a frame taller than the
 * window (the app's embed-bridge.ts has the other end).
 */
function ComponentStrip() {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState<number>()

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const origin = new URL(CONFLUX).origin
    let raf = 0
    const sendViewport = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const rect = frame.getBoundingClientRect()
        const top = Math.max(0, -rect.top)
        const bottom = Math.min(rect.height, window.innerHeight - rect.top)
        frame.contentWindow?.postMessage(
          { type: 'd2-components:viewport', top, height: Math.max(0, bottom - top) },
          origin,
        )
      })
    }
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== frame.contentWindow) return
      if (e.data?.type !== 'd2-components:height' || typeof e.data.height !== 'number') return
      setHeight(e.data.height)
      sendViewport()
    }
    let listening = false
    const attach = () => {
      if (listening) return
      listening = true
      window.addEventListener('scroll', sendViewport, { capture: true, passive: true })
      window.addEventListener('resize', sendViewport)
      sendViewport()
    }
    const detach = () => {
      if (!listening) return
      listening = false
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', sendViewport, { capture: true })
      window.removeEventListener('resize', sendViewport)
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) attach()
        else detach()
      },
      { rootMargin: '200px 0px' },
    )
    io.observe(frame)
    window.addEventListener('message', onMessage)
    return () => {
      io.disconnect()
      detach()
      window.removeEventListener('message', onMessage)
    }
  }, [])

  return (
    // The ground shows only while the app loads; the frame paints its own Slate.
    <div style={{ background: SLATE }}>
      <iframe
        ref={frameRef}
        src={PLAYGROUND_EMBED}
        title="D2 Conflux component library"
        loading="lazy"
        style={{ display: 'block', width: '100%', height: height ?? 1100, border: 0 }}
      />
    </div>
  )
}

/**
 * The app's own components, live, on its Slate (Nov 5 2026) — not pictures of
 * them: the coded replicas in `components/conflux/` (stat targets you can drag
 * and type into, an expanded build card that collapses, the popularity card's
 * picks, the Weapon search list's search and sort, a full loadout card with its
 * actions menu, and single item tiles), every value read off the running app.
 * They replaced 3× element captures, which were sharp but couldn't be touched.
 * Two columns at the app's own widths (popularity 384 beside the build card's
 * 649, so each draws at about its own size), the loadout card across the foot,
 * one column on mobile. Under the tiles, the item details card (`ItemDetails`)
 * for whichever tile is picked — clicking a tile opens its card, as on Items.
 */
function Collage() {
  const isMobile = useIsMobile()
  // The tile whose details card shows under the grid; clicking a tile picks it. Opens on
  // Mint Retrograde (Nov 5 2026), the tier 5 roll with alternatives to preview.
  const [item, setItem] = useState('mint-retrograde')
  const selectedTile = ITEM_TILE_SET.find((t) => t.id === item) ?? ITEM_TILE_SET[0]
  const stack: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: space.lg, minWidth: 0 }
  return (
    <div data-theme="dark" style={{ ...stack, background: SLATE, padding: isMobile ? '16px' : '48px' }}>
      {isMobile ? (
        <>
          <StatTargets />
          <BuildCard />
          <WeaponList />
          <PopularityCard />
          <ItemTileSet size={72} selected={item} onSelect={setItem} />
          <ItemDetails item={selectedTile} />
          <LoadoutCard />
        </>
      ) : (
        <ScaledLayout>
          {(three) =>
            three ? (
              <>
                <div style={{ display: 'grid', gap: space.lg, gridTemplateColumns: COLUMNS_3, alignItems: 'start' }}>
                  <div style={stack}>
                    <PopularityCard style={{ width: '100%' }} />
                    <FitItemTiles selected={item} onSelect={setItem} />
                  </div>
                  <div style={stack}>
                    <BuildCard width="100%" />
                    <WeaponList style={{ width: '100%' }} />
                  </div>
                  <div style={stack}>
                    {/* The item card at its own 384, flush right, with the loadout's armor
                        stacked in the strip left of it; the stat targets under both take the
                        column's full width. */}
                    <div style={{ display: 'flex', gap: space.lg, alignItems: 'start' }}>
                      <div role="group" aria-label="Armor" style={{ display: 'flex', flexDirection: 'column', gap: 8 * (ARMOR_STACK / 60), flexShrink: 0 }}>
                        {ARMOR_TILES.map((tile) => (
                          <ItemTile key={tile.id} item={tile} size={ARMOR_STACK} />
                        ))}
                        {/* The app's empty cell, closing the stack out to the item card's foot. */}
                        <EmptyTile size={ARMOR_STACK} />
                      </div>
                      <ItemDetails item={selectedTile} style={{ width: 384, flexShrink: 0 }} />
                    </div>
                    <StatTargets width="100%" />
                  </div>
                </div>
                <LoadoutCard />
              </>
            ) : (
              <>
                <div style={{ display: 'grid', gap: space.lg, gridTemplateColumns: COLUMNS_2, alignItems: 'start' }}>
                  <div style={stack}>
                    <PopularityCard style={{ width: '100%' }} />
                    <FitItemTiles selected={item} onSelect={setItem} />
                    <ItemDetails item={selectedTile} />
                  </div>
                  {/* One width down the column: the list's own 560 stopped short of the cards above it. */}
                  <div style={stack}>
                    <BuildCard width="100%" />
                    <StatTargets width="100%" />
                    <WeaponList style={{ width: '100%' }} />
                  </div>
                </div>
                <LoadoutCard />
              </>
            )
          }
        </ScaledLayout>
      )}
    </div>
  )
}


/**
 * The collage drawn like a picture of the app (Nov 5 2026): laid out at the app's own
 * card widths — popularity 384, the build card 649, the search list's 560 — and scaled
 * as a whole (CSS `zoom`) to the room it has, never past 1:1. Stretching the cards to
 * fill a wide column instead blew them up on a laptop (and zooming the type alone left
 * them stretched). Where the scaled three-column layout still reads (`THREE_COL_MIN`,
 * the wide band) it runs three columns, split so they end about level: popularity over
 * the tiles 3×2 (384), the build card over the search list at 624 — the narrowest the
 * build card's header holds one line at (560, the list's own, wrapped it; 649, the card's,
 * left the list mostly empty; at 384 the list's names cut off) — the item card over the
 * stat targets, the column 472 so the stat targets (its full width) jut out past the
 * item card (its own 384, flush right), the loadout's five armor pieces stacked as tiles in
 * the strip that leaves left of the card (`ARMOR_STACK`) — the weapon tiles stacked beside the item card, with it zoomed to their
 * height and the stat targets wider under both, was tried and backed out the same day;
 * narrower, two
 * (popularity and the tiles beside the build card), as before. The cards' tooltips and menus are portalled out and
 * placed off `getBoundingClientRect`, which reports the zoomed boxes, so they still
 * land on their triggers.
 */
const COLUMNS_2 = '384fr 649fr'
/** The armor tiles' size in the strip left of the item card: the column's 472 less the card's 384 and a gap. */
const ARMOR_STACK = 472 - 384 - 16
const COLUMNS_3 = '384fr 624fr 472fr'
/** The layouts' design widths: the columns' own widths and the 16 gaps between them. */
const DESIGN_2 = 384 + 649 + 16
const DESIGN_3 = 384 + 624 + 472 + 32
/**
 * How much smaller than a room-filling fit the collage draws (Nov 5 2026: "scale them
 * down even more" — 1 filled the room, ~0.87× on a 16-inch MacBook; 1.25 gives ~0.70×).
 * The cards keep their own widths — the layout isn't stretched to fill the band — so
 * the collage sits centred on the band at that size, the Slate running on either side.
 */
const SCALE_DOWN = 1.25
/** Below this much room (CSS px) the three columns would scale too small; two instead. */
const THREE_COL_MIN = 1200

function ScaledLayout({ children }: { children: (three: boolean) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setRoom(el.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const three = room >= THREE_COL_MIN
  const design = three ? DESIGN_3 : DESIGN_2
  const zoom = room ? Math.min(1, room / (design * SCALE_DOWN)) : 1
  return (
    <div ref={ref}>
      {/* The layout at its cards' own widths, scaled, centred in the room. */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: space.lg, zoom, width: design, maxWidth: '100%', margin: '0 auto' }}>
        {children(three)}
      </div>
    </div>
  )
}

/** Past this the live pieces break out of the column (Nov 5 2026): the collage needs more room to draw at its cards' own widths. */
const WIDE_QUERY = '(min-width: 1440px)'
/** The width no3y Code's kit board breaks out to. */
const WIDE_MAX = 'min(100vw - 32px, 1560px)'

/** Live UI on the app's Slate, rounded, broken out of the column on a wide screen and edge to edge on a phone. */
function Wide({ children }: { children: ReactNode }) {
  const wide = useMediaQuery(WIDE_QUERY)
  const width = `max(100%, ${WIDE_MAX})`
  return (
    <div style={wide ? { width, marginLeft: `calc(50% - ${width} / 2)` } : undefined}>
      <QuietMedia>{children}</QuietMedia>
    </div>
  )
}

/**
 * The tile grid sized to its column, so its edges meet the popularity card's above
 * it: three tiles and two of the app's gaps (8 at a 60 tile, scaling with it) across
 * the measured width.
 */
function FitItemTiles({
  columns = 3,
  selected,
  onSelect,
}: {
  columns?: number
  selected: string
  onSelect: (id: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(96)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => setSize(Math.floor((el.clientWidth / (columns + ((columns - 1) * 8) / 60)) * 10) / 10)
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    return () => observer.disconnect()
  }, [columns])
  return (
    <div ref={ref}>
      <ItemTileSet size={size} columns={columns} selected={selected} onSelect={onSelect} />
    </div>
  )
}

/** The bar's scale on a phone's cropped window: at the whole window's it would be 8px tall. */
const CROPPED_BAR = 640

/**
 * A slim dark browser window round a capture (Dec 5 2026, the home page's mockup frame, which the user
 * preferred to a Chrome one): traffic lights and a centred address pill on the route. `of` is the window
 * width its bar is drawn for; `side` has the address clear of a right edge that runs off its stage
 * (`D2Conflux.css`).
 */
function Browser({ path, of, side = false, children }: { path: string; of?: number; side?: boolean; children: ReactNode }) {
  return (
    <figure className="cfx-browser">
      <div className="cfx-browser-window" data-theme="dark" style={of ? ({ '--of': of } as CSSProperties) : undefined}>
        <div className="cfx-browser-bar" aria-hidden>
          <span className="cfx-browser-lights">
            <i />
            <i />
            <i />
          </span>
          <span className="cfx-browser-address">d2conflux.com{path === '/' ? '' : path}</span>
          {/* Balances the lights, so the address sits centred (on the part that shows, with `side`). */}
          <span className="cfx-browser-balance" style={side ? { width: 'calc(280 * var(--s))' } : undefined} />
        </div>
        {children}
      </div>
    </figure>
  )
}

/**
 * A looping screen recording across the column with a seek bar (`ScrubbableClip`): muted
 * and inline so mobile Safari plays it, started only once it scrolls into view (and paused
 * when it leaves), HEVC first with H.264 behind it, and the poster alone under
 * `prefers-reduced-motion`.
 */
function Clip({ src, hevc, poster, alt, phoneCrop }: { src: string; hevc: string; poster: string; alt: string; phoneCrop?: PhoneCropRect }) {
  const stillOnly = useMediaQuery('(prefers-reduced-motion: reduce)')
  const isMobile = useIsMobile()
  // A desktop leaves off the window's empty right end, so the rest draws larger.
  const fill: CSSProperties = {
    display: 'block',
    width: '100%',
    height: 'auto',
    aspectRatio: isMobile ? '2560 / 1440' : '2220 / 1440',
    objectFit: 'cover',
    objectPosition: 'left',
  }

  if (stillOnly)
    return (
      <PhoneCrop crop={phoneCrop} aspect={16 / 9}>
        <img src={poster} alt={alt} loading="lazy" decoding="async" style={fill} />
      </PhoneCrop>
    )
  return (
    <ScrubbableClip threshold={0.35} poster={poster} aria-label={alt} style={fill} phoneCrop={phoneCrop && { rect: phoneCrop, aspect: 16 / 9 }}>
      <source src={hevc} type='video/mp4; codecs="hvc1"' />
      <source src={src} type="video/mp4" />
    </ScrubbableClip>
  )
}
