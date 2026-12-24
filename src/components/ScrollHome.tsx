import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { ArrowRight, ArrowUp, ArrowUpRight } from '@phosphor-icons/react'
import AppLink from '../AppLink'
import { resolveOpacity, resolvePalette, type ButtonVariant } from '../design-system/buttonStyles'
import { color, control, radius, space, type } from '../design-system/tokens'
import {
  APPLY_CARD,
  NO3Y_CARD,
  ONBOARDING_CARD,
  REVERIE_CARD,
  STAT_BUILDER_CARD,
  SYNAPSE_CARD,
} from '../data/workCards'
import SmallProjects from './SmallProjects'
import { glow } from '../glow'
import { useIsMobile } from '../hooks/useIsMobile'
import { useInView } from '../hooks/useInView'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useTexturePaused } from '../hooks/useTexturePaused'
import { CalmButton, ContactPills } from './ContactButtons'
import FlipText from './FlipText'
import { PICTURE, withoutPicture } from '../flipPicture'
import { HeroParagraphs, NameTag } from './Hero'
import { CareerPanel, ThoughtsPanel } from './HiPanels'
import LeafMark from './LeafMark'
import { ScrollArrow } from './ScrollHint'
import ThemeToggle from './ThemeToggle'
import { TextureCanvas } from './PixelTexture'
import { LANDING_SETTINGS } from '../textureSettings'

/*
  The scrolling home page (Dec 4 2026, `HOME_STYLE = 'scroll'`): one page, no
  tabs. On a desktop the copy is held on the left (`position: fixed`: the
  html / body `overflow-x: hidden` makes body a scroll container, which stops
  `sticky` from sticking) while the sections scroll past on the right, each one
  the window's full height with its mockup floating in it as a card on its own
  backdrop, on the page's own ground. As a section reaches the middle of the
  window the left side's headline and its two lines flip to that section's
  like a departures board (`FlipText`), and the body under them cross-fades. Hi's copy starts in the
  middle of the page and slides to the left column as the first project's card comes up
  (`useIntroSlide`), there before it flips to that project. The project pages are unchanged: each section
  links to its own.

  A phone has no room for a held column, so each section stacks its title and
  lines, its mockup, then the rest of its copy, the headline flipping in from blank as it comes into view.
*/

/*
  The left column's sizes are `--sh-*` CSS variables (index.css, on `:root` so
  the phone layout reads the type ones too), so a
  laptop (16-inch MacBook and down, `max-width: 1728px`) can take a narrower,
  smaller-type column and hand the room to the mockups (Dec 4 2026).
*/
/** The held copy column's width; the sections take the rest. */
const LEFT_W = 'var(--sh-left-w)'
/** Its inset from the window's left edge, clear of the theme switch's 68. */
const LEFT_PAD = 'var(--sh-left-pad)'
/** A project's copy inside it: the measure, or what the column leaves. */
const COPY_W = 'var(--sh-copy-w)'
/** Hi's copy, wider (Dec 6 2026, the user's ask): it runs past the column, over Hi's own empty side. */
const HI_W = 'var(--sh-hi-w)'
/** Room the held column keeps left of the window for Hi's tabs (`HiTabs`). */
const TABS_ROOM = '240px'

/**
 * How much of Hi's copy the scrolling home shows (Dec 4 2026): `short` is one
 * sentence of it; `some` is the first paragraph and the third, on gaming and the
 * tool I built; `full` (the default since Dec 10 2026, when the user rewrote the
 * first two) is all three, as the tabbed home has them, the gaming one last. The
 * contact labels sit under each (Dec 6 2026), in place of a Contact menu at the top.
 */
const HI_COPY = 'full' as 'short' | 'some' | 'full'

const HEADLINE: CSSProperties = {
  margin: 0,
  fontSize: 'var(--sh-headline)',
  fontWeight: 500,
  lineHeight: 1.08,
  letterSpacing: '-0.02em',
  color: color.text.primary,
}

const LINE: CSSProperties = {
  margin: 0,
  fontSize: 'var(--sh-line)',
  fontWeight: 500,
  lineHeight: 1.3,
  letterSpacing: 0,
}

const BODY: CSSProperties = {
  margin: 0,
  fontSize: 'var(--sh-body)',
  fontWeight: 400,
  lineHeight: 1.5,
  color: color.text.secondary,
}

type Section = {
  id: string
  /** Its name in the dash rail's popover. */
  label: string
  /** The dash rail popover's picture (16:9, cropped to fill). */
  thumb: { src: string; position?: string }
  /** `PICTURE` in it draws the photo (`PHOTO`). */
  headline: string
  /** Under the headline: the first on the primary ink, the second muted. */
  lines: [string, string]
  body: ReactNode
  /** What fills the right side. */
  media: ReactNode
  /** A phone's own version of it, laid out in the page rather than in a square panel; null shows none. */
  phoneMedia?: ReactNode
  /** The right side is the grid of smaller projects (`SmallProjects`) rather than one mockup. */
  grid?: boolean
  /** Its project page, if it has one. */
  href?: string
}

/** The photo before my name in Hi's headline (Dec 6 2026), as the tabbed home has it. */
const PHOTO = <img src="/profile-avatar.webp" alt="" width={96} height={128} />
/** The photo and name at rest: underlined, opening the photo, a line about me and how to reach me. */
const NAME = (
  <NameTag gap={0}>
    <span className="flap-link-picture">
      {'\u200b'}
      {PHOTO}
    </span>
    Noah
  </NameTag>
)

const SECTIONS: Section[] = [
  {
    id: 'hi',
    label: 'Hi',
    thumb: { src: '/profile.webp', position: '50% 30%' },
    headline: `Hi, I’m ${PICTURE}Noah`,
    lines: ['Product Designer &', 'Design Engineer x Builder x Diva'],
    // Drawn by `HiCopy`, under the tab `HiTabs` picks.
    body: null,
    media: null,
    phoneMedia: null,
  },
  {
    id: 'no3y-code',
    // Spelled "Noey Code" on this page, at the user's ask (the project page and cards keep no3y).
    label: 'Noey Code',
    thumb: { src: '/work/no3y-code/hero-fluted-1280.webp' },
    headline: 'Noey Code',
    lines: [NO3Y_CARD.subtitle, 'Fork of T3 Code · 2026'],
    body: (
      <>
        {/* The first paragraph of the project page's "What I wanted" (`showcase.copy` in
            `projects.ts`), copied rather than imported so the home bundle doesn't load
            every project's copy. Keep the two in step. */}
        <p style={BODY}>
          As I moved into using LLMs and agentic coding tools more and more for design work, I
          wanted to design my own. I forked an open-source project that I liked functionally, but
          wanted to make huge improvements to its UX and UI.
        </p>
        <Tags items={['Design systems', 'Dev tooling', 'Design tooling']} />
        <Actions>
          <PillLink href={NO3Y_CARD.href} label="View project" variant="secondary" />
        </Actions>
      </>
    ),
    media: <No3yMedia />,
    href: NO3Y_CARD.href,
  },
  {
    id: 'meridial-onboarding',
    label: 'Meridial',
    thumb: { src: '/work/bento/card-invisible-onboarding-900.webp' },
    // Shorter than the card's "Meridial’s Onboarding Redesign", so it holds one line.
    headline: 'Meridial onboarding',
    lines: [ONBOARDING_CARD.subtitle, 'Invisible Technologies'],
    body: (
      <>
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: space.sm }}>
          {(ONBOARDING_CARD.feature?.results ?? []).map((result) => (
            <li key={result} style={{ ...BODY, display: 'flex', alignItems: 'center', gap: space.sm }}>
              <ArrowUp size={16} color={color.accent.default} style={{ flexShrink: 0 }} />
              {result}
            </li>
          ))}
        </ul>
        <Tags items={ONBOARDING_CARD.tags ?? []} />
        <Actions>
          <PillLink href={ONBOARDING_CARD.href} label="View case study" variant="secondary" />
        </Actions>
      </>
    ),
    media: (
      <StudyMedia folder="/work/invisible/onboarding" size={[1620, 1040]} ground={glow('#dd8a9c', '#aa6aa4', '#7650a0', '85% 5%')} shade="#3a1236" alt={ONBOARDING_CARD.art.alt} />
    ),
    href: ONBOARDING_CARD.href,
  },
  {
    id: 'd2-conflux',
    label: 'D2 Conflux',
    thumb: { src: '/work/bento/card-d2-builds-zoom-900.jpg', position: '0% 0%' },
    headline: 'D2 Conflux',
    lines: [STAT_BUILDER_CARD.subtitle, 'Side project · 2026'],
    body: (
      <>
        {/* The project page's intro (`D2Conflux.tsx`). */}
        <p style={BODY}>
          Hardcore Destiny 2 players rely heavily on third-party tools and websites while playing.
          Finding armor, finding weapons and build-crafting aren’t supported well in-game.
        </p>
        <Tags items={STAT_BUILDER_CARD.tags ?? []} />
        <Actions>
          <PillLink href={STAT_BUILDER_CARD.href} label="View project" variant="secondary" />
          {STAT_BUILDER_CARD.extra?.href && <PillLink href={STAT_BUILDER_CARD.extra.href} label={STAT_BUILDER_CARD.extra.label} />}
        </Actions>
      </>
    ),
    media: <D2Media />,
    href: STAT_BUILDER_CARD.href,
  },
  {
    id: 'reverie',
    label: 'Reverie',
    thumb: { src: '/work/reverie/home-chrome-1200.jpg' },
    headline: 'Reverie',
    lines: [REVERIE_CARD.subtitle, 'Side project · 2026'],
    body: (
      <>
        {/* The case study's intro (`Reverie.tsx`). */}
        <p style={BODY}>
          Reverie is a recording and replay software I built for Windows. I use it for when I play
          video games and I want to either clip something that happened within the last minute or
          two, or sometimes record whole gaming sessions.
        </p>
        <Tags items={REVERIE_CARD.tags ?? []} />
        <Actions>
          <PillLink href={REVERIE_CARD.href} label="View case study" variant="secondary" />
        </Actions>
      </>
    ),
    media: <ReverieMedia />,
    href: REVERIE_CARD.href,
  },
  {
    id: 'meridial-apply',
    label: 'Explore & apply',
    thumb: { src: '/work/bento/card-invisible-apply-900.webp' },
    headline: 'Explore & apply',
    lines: [APPLY_CARD.subtitle, 'Meridial · Invisible Technologies'],
    body: (
      <>
        {/* The case study's intro (`InvisibleApply.tsx`). */}
        <p style={BODY}>
          Experts on Meridial had no way to find more work on the platform, so staffing every AI
          training project ran through Greenhouse and external job boards. I designed how experts
          explore and apply to projects inside Meridial.
        </p>
        <Tags items={APPLY_CARD.tags ?? []} />
        <Actions>
          <PillLink href={APPLY_CARD.href} label="View case study" variant="secondary" />
        </Actions>
      </>
    ),
    media: (
      <StudyMedia folder="/work/invisible/apply" size={[2446, 1570]} ground={glow('#e6e0ff', '#d3efff', '#a3e3ea', '10% 95%')} shade="#0d3a5c" alt={APPLY_CARD.art.alt} />
    ),
    href: APPLY_CARD.href,
  },
  {
    id: 'synapse',
    label: 'Synapse',
    thumb: { src: '/work/bento/card-invisible-synapse-zoom-900.webp', position: '0% 0%' },
    headline: 'Synapse',
    lines: ['Annotation platform for AI training', 'Invisible Technologies'],
    body: (
      <>
        {/* The first paragraph of the case study's intro (`InvisibleSynapse.tsx`). */}
        <p style={BODY}>
          I led design for the launch of Synapse, Invisible’s annotation platform. I created reusable
          components for AI training tasks and directed the experience through high-fidelity mockups
          tailored to specific client requirements.
        </p>
        <Tags items={SYNAPSE_CARD.tags ?? []} />
        <Actions>
          <PillLink href={SYNAPSE_CARD.href} label="View case study" variant="secondary" />
        </Actions>
      </>
    ),
    media: (
      <StudyMedia
        folder="/work/invisible/synapse"
        size={[2288, 1400]}
        // The card export's own plate, sampled off it.
        ground={glow('#8a3f70', '#4b3559', '#2a2b4e', '85% 100%')}
        shade="#120818"
        alt={SYNAPSE_CARD.art.alt}
        bar
      />
    ),
    href: SYNAPSE_CARD.href,
  },
  {
    id: 'more',
    label: 'Smaller projects',
    thumb: { src: '/work/brand/post-03-stickers.webp' },
    // Drafted with Gemini 4 Neon from the user's own idea (Dec 4 2026), its first of three options.
    headline: 'Smaller projects',
    lines: ['Personal tools and visual work', 'Side builds and graphic design'],
    body: (
      <p style={BODY}>
        Most of these are small personal projects and tools I made with AI, plus some visual work.
        Since it’s so easy to prompt something into existence now, it feels weird putting any one of
        them on display alone. Together, though, they show what I think designers, and everybody
        really, should be doing now. You build the thing you need so you can do the thing you want
        to do.
      </p>
    ),
    media: null,
    grid: true,
  },
]

/**
 * What a project pertains to, under its description: square-cornered tags
 * (6, not the buttons' full round) on the page's tint with no border, so they
 * read as labels rather than more buttons.
 */
function Tags({ items }: { items: string[] }) {
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: space.sm }}>
      {items.map((item) => (
        <li
          key={item}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            height: control.md,
            boxSizing: 'border-box',
            padding: `0 ${space.md}`,
            borderRadius: radius.sm,
            background: color.bg.tint,
            color: color.text.secondary,
            ...type['label-l'],
            fontSize: 'var(--sh-label)',
            whiteSpace: 'nowrap',
          }}
        >
          {item}
        </li>
      ))}
    </ul>
  )
}

function Actions({ children }: { children: ReactNode }) {
  return <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: space.sm }}>{children}</div>
}

/**
 * A link on the system's pill: `secondary` (black, cream in dark mode) for a
 * section's one way into its project, ghost for the rest. Hand-built because `Button` renders a
 * `<button>`; an in-app href routes through `AppLink`, anything else opens a tab.
 */
function PillLink({
  href,
  label,
  variant = 'ghost',
}: {
  href: string
  label: string
  variant?: ButtonVariant
}) {
  const [hovered, setHovered] = useState(false)
  const state = hovered ? 'hover' : 'default'
  const palette = resolvePalette(variant, state)
  const internal = href.startsWith('/')
  const style: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    // In-app links space their arrow themselves, since it's only there on hover.
    gap: internal ? 0 : space.xs,
    height: control.md,
    boxSizing: 'border-box',
    padding: `0 ${space.lg}`,
    borderRadius: radius.full,
    border: `1px solid ${palette.borderColor}`,
    background: palette.background,
    color: palette.color,
    opacity: resolveOpacity(variant, state),
    ...type['label-l'],
    fontSize: 'var(--sh-label)',
    textDecoration: 'none',
    whiteSpace: 'nowrap',
    transition: 'background 150ms ease, border-color 150ms ease, opacity 150ms ease',
  }
  const hover = { onMouseEnter: () => setHovered(true), onMouseLeave: () => setHovered(false) }
  // An in-app link grows an arrow on hover or focus, sliding in from the label, so it reads as a way in.
  return internal ? (
    <AppLink href={href} className="hit-40 pill-go" style={style} {...hover}>
      {label}
      <span className="pill-go-arrow" aria-hidden>
        <ArrowRight size={16} />
      </span>
    </AppLink>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className="hit-40" style={style} {...hover}>
      {label}
      <ArrowUpRight size={14} />
    </a>
  )
}

/* ---------------------------------------------------------------- media -- */

/*
  Each mockup floats in the middle of its section as a rounded card on its own
  backdrop (the one it was captured or exported on), held inside `FLOAT_INSET`
  and at most `FLOAT_MAX_H` of its panel's height (`cqh`: the panel is a size
  container, the window's height on a desktop and the card's own shape on a phone).
*/
const FLOAT_INSET = 'var(--sh-float-inset)'
const FLOAT_MAX_H = 'var(--sh-float-max-h)'

/** A mockup's card: `ratio` is its width over its height. */
/**
 * The project page a section's card opens, handed down from `Panel`, so the
 * link is the card itself rather than the whole section around it.
 */
const PanelLink = createContext<{ href: string; label: string } | null>(null)

/** `shade` is a deep tone of the ground, which the window's drop is drawn in (`.mock-window`). */
function FloatCard({ ratio, ground, shade, children }: { ratio: number; ground: string; shade: string; children: ReactNode }) {
  const link = useContext(PanelLink)
  const style: CSSProperties = {
    display: 'block',
    pointerEvents: 'auto',
    position: 'relative',
    width: `min(100%, calc(${FLOAT_MAX_H} * ${ratio}))`,
    aspectRatio: String(ratio),
    overflow: 'hidden',
    // Flat on the page, no drop, and squarer than the cards elsewhere (Dec 4 2026).
    borderRadius: radius.lg,
    background: ground,
    ['--mock-shade' as string]: shade,
  }
  const inside = (
    <>
      {children}
      {/* A dark inner edge round the backdrop, drawn over what's in it (light until Dec 7 2026). */}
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
    </>
  )
  // The panel around the card takes no pointer, so only the card itself is hovered and clicked.
  return (
    <div className="scroll-home-lift" style={{ ...CENTRE, padding: `0 ${FLOAT_INSET}`, pointerEvents: 'none' }}>
      {link ? (
        <AppLink href={link.href} aria-label={link.label} className="scroll-home-card" style={style}>
          {inside}
        </AppLink>
      ) : (
        <div style={style}>{inside}</div>
      )}
    </div>
  )
}

/** Scrolled further than this (px), the page has left Hi's rest and the texture goes. */
const TEXTURE_OFF_AT = 4

const subscribeToScroll = (listener: () => void) => {
  window.addEventListener('scroll', listener, { passive: true })
  return () => window.removeEventListener('scroll', listener)
}

/**
 * Hi's texture (Dec 6 2026): a blob of it comes from the pointer, anywhere on the
 * first screen, keeping off the copy, the rail and the switches
 * (`[data-texture-avoid]`). It replaced a wavy strip down the window's right edge.
 * Any scroll scatters it, whatever the "I'm overstimulated" button says, and it
 * grows back at the very top unless that button has paused it. A layer of its own,
 * fixed under the page, so it isn't carried off with the section as it scatters.
 */
function IntroTexture({ still }: { still: boolean }) {
  const calm = useTexturePaused()
  const scrolled = useSyncExternalStore(subscribeToScroll, () => window.scrollY > TEXTURE_OFF_AT)
  return (
    <div aria-hidden className="intro-texture" style={{ visibility: still && scrolled ? 'hidden' : undefined }}>
      <TextureCanvas
        {...LANDING_SETTINGS}
        // Reduced motion holds the blob still with no loop to scatter it and no button, so it's hidden instead.
        paused={!still && (calm || scrolled)}
        follow
        avoid="[data-texture-avoid]"
        fill
        label="A blob of pixel faces, leaves and shapes that follows the pointer"
        wrapStyle={{ position: 'fixed', inset: 0, height: '100vh', pointerEvents: 'none' }}
      />
    </div>
  )
}

/** The last section's right side: Where I've been and How I design, as a list that pages. */
/*
  Hi's tabs (Dec 9 2026, the user's idea, in place of the About me section at the
  foot): a short column of labels left of the headline, About me, Career
  and How I work, each swapping the copy under it. About me is Hi's own copy; Career is
  the work history and How I work (`thoughts` in the code; Thoughts and Strengths until
  Dec 21 2026) how I design and what I'm good at (`data/experience.ts`, the tabbed
  home's), as the pager's rows that open their pages. On a phone the labels run
  in a row over the headline.
*/
type HiTab = 'about' | 'career' | 'thoughts'
const HI_TABS: { id: HiTab; label: string }[] = [
  { id: 'about', label: 'About me' },
  { id: 'career', label: 'Career' },
  { id: 'thoughts', label: 'How I work' },
]

/**
 * The stimmy button then the contact pills, the one place that button sits (Dec 9 2026, the
 * user's ask: never under the tabs). About me ends on it, and Career and Thoughts, which fade
 * About me's copy out, carry it at their foot. Since Dec 10 2026 the stimmy button leads (it
 * followed the labels before) and the pills sit at its height, all on one line (the user's ask:
 * no wrapping), running past the copy's column where it's narrower than the row.
 */
function ContactRow() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', whiteSpace: 'nowrap' }}>
      <CalmButton style={{ height: 'var(--control-sm)', paddingLeft: '7px', flexShrink: 0 }} />
      <ContactPills />
    </div>
  )
}

function HiTabs({ tab, onPick, row = false }: { tab: HiTab; onPick: (tab: HiTab) => void; row?: boolean }) {
  return (
    <div className="hi-tabs" data-row={row || undefined} data-texture-avoid="buttons">
      <nav aria-label="About me" className="hi-tabs-nav">
        {HI_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className="hi-tab hit-40"
            aria-pressed={t.id === tab}
            onClick={() => onPick(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}

/** Hi's own copy, the About me tab. */
function AboutCopy() {
  return (
    <>
      {HI_COPY === 'short' ? (
        <p style={BODY}>
          I have multiple years of experience using data, UX research, and empathy to solve business
          problems with product design.
        </p>
      ) : (
        <HeroParagraphs
          maxWidth={HI_W}
          include={HI_COPY === 'some' ? [0, 2] : undefined}
          fontSize="var(--sh-body)"
          color={color.text.secondary}
        />
      )}
      <ContactRow />
    </>
  )
}

/**
 * The copy under Hi's headline. On a desktop that's About me's alone: Career and
 * Thoughts take the headline's place instead (`HiWide`). On phones, only About me shows the headline.
 */
function HiCopy({ tab, phone = false }: { tab: HiTab; phone?: boolean }) {
  if (!phone) return <AboutCopy />
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {tab === 'about' && <AboutCopy />}
      {tab === 'career' && <CareerPanel phone />}
      {tab === 'thoughts' && <ThoughtsPanel phone />}
    </div>
  )
}

/**
 * Career and Thoughts on a desktop (Dec 9 2026): laid over the spot Hi's headline,
 * lines and copy hold (which fade out under them), from the headline's top, wider
 * than Hi's copy, so all of it fits the window with no scrolling. Both stay mounted.
 */
/** The least room a Career or Thoughts panel keeps off the window's top and bottom edges (the mark's top). */
const WIDE_EDGE = 40

/** How far under the top of its box a one-line label's, or a paragraph's first, baseline sits. */
function firstBaseline(el: Element) {
  const style = getComputedStyle(el)
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return 0
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText('x')
  return (parseFloat(style.lineHeight) + up - down) / 2
}

function HiWide({ tab }: { tab: HiTab }) {
  const refs = useRef<Partial<Record<HiTab, HTMLDivElement | null>>>({})
  // A panel takes the window's whole height (Dec 9 2026, the user's ask; it ran from the
  // headline's top until then): centred top to bottom, never closer than `WIDE_EDGE` to the
  // top. It fades out as the page scrolls (`.hi-wide-layer`, faded by `useIntroSlide`), so
  // the window is the room.
  useLayoutEffect(() => {
    const el = tab === 'about' ? null : refs.current[tab]
    if (!el) return
    const place = () => {
      const from = el.parentElement?.getBoundingClientRect().top ?? 0
      const centred = Math.max(WIDE_EDGE, (window.innerHeight - el.offsetHeight) / 2)
      // How I work's first line sits on the first tab's line instead, so the two columns share a
      // top (the user's ask), unless the window is too short for it to start that low.
      const label = tab === 'thoughts' && document.querySelector('.hi-tab')
      const line = label && el.querySelector('.hi-thought-title')
      const level = label && line ? label.getBoundingClientRect().top + firstBaseline(label) - firstBaseline(line) : centred
      const want = level + el.offsetHeight > window.innerHeight - WIDE_EDGE ? centred : level
      el.style.top = `${Math.round(want - from)}px`
    }
    place()
    // A role switch on Career changes its height.
    const ro = new ResizeObserver(place)
    ro.observe(el)
    window.addEventListener('resize', place)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', place)
    }
  }, [tab])
  return (
    // Faded out as the column slides, so a picked panel never runs into the first project's card.
    <div className="hi-wide-layer" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {(['career', 'thoughts'] as const).map((id) => (
        <div
          key={id}
          ref={(el) => {
            refs.current[id] = el
          }}
          className="hi-wide"
          data-shown={tab === id || undefined}
          aria-hidden={tab !== id}
          inert={tab !== id}
          data-texture-avoid={tab === id ? 'text' : undefined}
        >
          {id === 'career' && <CareerPanel />}
          {id === 'thoughts' && <ThoughtsPanel />}
          <ContactRow />
        </div>
      ))}
    </div>
  )
}

/*
  Every mockup is one size (Dec 6 2026, the user's ask), no3y Code's: a card of
  `CARD_RATIO`, its gradient's own 2000 × 1293, with a window `WINDOW_SHARE` of
  its width centred on it, whole, in the no3y window's shape and corner. The
  Meridial and Synapse cards were their 1810 × 1000 exports until then, windows
  running off the foot, and D2 Conflux's card and window were larger.
*/
const CARD_RATIO = 2000 / 1293
const WINDOW_SHARE = '76%'

/*
  The Flat Glass window alone, `hero-fluted-window.webp` (1976 × 1283, on
  transparency with its drop baked round it), cut to the window's own box
  (measured off its alpha: 18, 19, 1940 × 1245) so the baked drop can't show
  its edges on a new ground; the card draws its own. The clip rounds at 24,
  the window's own corner (a 40 clip rounded it well past its real shape).
*/
const NO3Y_WINDOW = { x: 18, y: 19, w: 1940, h: 1245, imageW: 1976, imageH: 1283, corner: 24 }

/** A mockup's window, the same box on every card; `children` fill it and `cqw` inside is a share of its width. */
function MockWindow({ background, children, eager = false }: { background?: string; children: ReactNode; eager?: boolean }) {
  const { w, h, corner } = NO3Y_WINDOW
  // Native lazy loading can fetch four sections at once on a slow connection.
  // Keep each window's geometry in place, with one screen of runway for its contents.
  const [ref, near] = useInView<HTMLDivElement>('1000px')
  return (
    <div ref={eager ? undefined : ref} style={CENTRE}>
      <div
        className="mock-window"
        style={{
          position: 'relative',
          width: WINDOW_SHARE,
          aspectRatio: `${w} / ${h}`,
          containerType: 'inline-size',
          overflow: 'hidden',
          borderRadius: `${(corner / w) * 100}% / ${(corner / h) * 100}%`,
          background,
        }}
      >
        {(eager || near) && children}
        {/* And its light inner edge, drawn over the capture (an inset shadow on the
            wrapper would sit under the image). */}
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            boxShadow: 'inset 0 0 0 1px rgb(255 255 255 / 0.16)',
            pointerEvents: 'none',
          }}
        />
      </div>
    </div>
  )
}

/**
 * A slim dark window bar with its lights and, where the app has one, its
 * address. `height` is in px of a window `of` px wide, so it scales with it.
 */
function WindowBar({ height, of, label }: { height: number; of: number; label?: string }) {
  const unit = (px: number) => `${(px / of) * 100}cqw`
  // The lights and the pill are drawn for a 36 bar.
  const part = (px: number) => unit((px * height) / 36)
  return (
    <div
      aria-hidden
      style={{
        height: unit(height),
        display: 'flex',
        alignItems: 'center',
        gap: part(8),
        padding: `0 ${part(14)}`,
        boxSizing: 'border-box',
      }}
    >
      {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
        <span key={c} style={{ width: part(11), height: part(11), borderRadius: '50%', background: c }} />
      ))}
      {label && (
        <>
          <span
            style={{
              margin: '0 auto',
              width: part(420),
              height: part(22),
              borderRadius: part(6),
              background: 'rgb(255 255 255 / 0.07)',
              color: 'rgb(255 255 255 / 0.6)',
              fontSize: part(12),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {label}
          </span>
          {/* Balances the lights, so the address sits centred. */}
          <span style={{ width: part(49) }} />
        </>
      )}
    </div>
  )
}

const WINDOW_SIZES = '(max-width: 900px) 70vw, 42vw'

/**
 * no3y Code's mockup: the project page's hero, its window and its fluted blue and green
 * piece (Dec 7 2026, the user's ask; `home-fluted.webp`, lossless, is the whole piece, which the
 * 16 / 9 hero crops). A pink, yellow and purple gradient (`home-backdrop.webp`) before.
 */
function No3yMedia() {
  const win = NO3Y_WINDOW
  return (
    <FloatCard ratio={CARD_RATIO} ground="#1fb3cf" shade="#04303d">
      <img
        src="/work/no3y-code/home-fluted.webp"
        srcSet="/work/no3y-code/home-fluted-1200.webp 1200w, /work/no3y-code/home-fluted.webp 2000w"
        sizes="(max-width: 900px) 90vw, 55vw"
        alt=""
        width={2000}
        height={1293}
        loading="lazy"
        decoding="async"
        style={COVER}
      />
      <MockWindow eager>
        <img
          src="/work/no3y-code/hero-fluted-window.webp"
          fetchPriority="high"
          alt={NO3Y_CARD.art.alt}
          width={win.imageW}
          height={win.imageH}
          decoding="async"
          style={{
            position: 'absolute',
            left: `${(-win.x / win.w) * 100}%`,
            top: `${(-win.y / win.h) * 100}%`,
            width: `${(win.imageW / win.w) * 100}%`,
            height: `${(win.imageH / win.h) * 100}%`,
            maxWidth: 'none',
          }}
        />
      </MockWindow>
    </FloatCard>
  )
}

/**
 * D2 Conflux as the whole app (Dec 5 2026): the stat optimizer captured off the real
 * app (the verify-d2 harness: stubbed backend, synthetic profile, no real account;
 * `~/.t3-fork/scratch/d2-home-capture/optimizer.mjs`) set up as the user plays it: a
 * Warlock with Mataiodoxía and the Hezen Lords set (added to the synthetic profile with
 * their stats and masterwork, plus a second pair of gloves so two builds qualify), the
 * Collective Power set bonus required, Grenade 90, Super 150, Class 30 and Weapons 180
 * targets and three major mods, the second build open, and the user's emblems (Prismatic
 * Inferno, Timeline's Blade), in a slim dark browser window on the D2 yellow. The capture
 * is 1600 × 1066 at 2x and the window cuts its foot off (the sidebar's account row).
 */
function D2Media() {
  return (
    <FloatCard ratio={CARD_RATIO} ground={glow('#ffb873', '#fed65a', '#e6cf3c', '20% 0%')} shade="#6b4000">
      <MockWindow background="#20242b">
        <WindowBar height={36} of={1600} label="d2conflux.com" />
        <img
          src="/work/stat-builder/home-optimizer.webp"
          srcSet="/work/stat-builder/home-optimizer-1600.webp 1600w, /work/stat-builder/home-optimizer.webp 3200w"
          sizes={WINDOW_SIZES}
          alt="D2 Conflux's stat optimizer on a Warlock: Grenade 90, Super 150, Class 30 and Weapons 180 targets, three major mods, Mataiodoxía and the Hezen Lords set required, and the second of two builds opened: Mataiodoxía with four Hezen Lords pieces, their stats, mods, tuning and the masterwork left to finish"
          width={3200}
          height={2132}
          loading="lazy"
          decoding="async"
          style={{ display: 'block', width: '100%', height: 'auto' }}
        />
      </MockWindow>
    </FloatCard>
  )
}

/**
 * Reverie (Dec 17 2026): its Alt+O panel (the download page's demo, Clips tab, 2x) on a still of
 * the unreleased version E download page's liquid-chrome shader, like the case study's hero. The
 * panel is squarer than the shared window box, so it takes the box's height rather than its width.
 */
const REVERIE_PANEL = { w: 1840, h: 1648, corner: 16 }
/** The shared window's height as a share of the card's: 76% of the width at its 1940 / 1245. */
const WINDOW_H_SHARE = 0.76 * (NO3Y_WINDOW.h / NO3Y_WINDOW.w) * CARD_RATIO
function ReverieMedia() {
  const { w, h, corner } = REVERIE_PANEL
  const [ref, near] = useInView<HTMLDivElement>('1000px')
  return (
    <FloatCard ratio={CARD_RATIO} ground="#2f6bea" shade="#071a52">
      <img
        src="/work/reverie/home-chrome.jpg"
        srcSet="/work/reverie/home-chrome-1200.jpg 1200w, /work/reverie/home-chrome.jpg 2000w"
        sizes="(max-width: 900px) 90vw, 55vw"
        alt=""
        width={2000}
        height={1293}
        loading="lazy"
        decoding="async"
        style={COVER}
      />
      <div ref={ref} style={CENTRE}>
        <div
          className="mock-window"
          style={{
            position: 'relative',
            height: `${WINDOW_H_SHARE * 100}%`,
            aspectRatio: `${w} / ${h}`,
            overflow: 'hidden',
            borderRadius: `${(corner / w) * 100}% / ${(corner / h) * 100}%`,
            background: '#2b2b2b',
          }}
        >
          {near && (
            <img
              src="/work/reverie/home-panel.webp"
              srcSet="/work/reverie/home-panel-920.webp 920w, /work/reverie/home-panel.webp 1840w"
              sizes="(max-width: 900px) 50vw, 30vw"
              alt="Reverie’s panel on blue liquid chrome: Save clip, Start recording and Pause replay over a grid of recent clips"
              width={w}
              height={h}
              decoding="async"
              style={{ display: 'block', width: '100%', height: '100%' }}
            />
          )}
        </div>
      </div>
    </FloatCard>
  )
}

/**
 * An Invisible study's window on its own color: `<folder>/home-window.webp`
 * (with a 1300 cut), baked to the shared window box by
 * `~/.t3-fork/scratch/home-mockups-dec6/bake.mjs`. Both Meridial ones carry
 * their browser bar in the picture; Synapse's task window (Figma `293:18293`
 * at 4x) is shorter than the box, and `bar` makes up the difference.
 */
function StudyMedia({ folder, size, ground, shade, alt, bar }: { folder: string; size: [number, number]; ground: string; shade: string; alt: string; bar?: boolean }) {
  const [w, h] = size
  return (
    <FloatCard ratio={CARD_RATIO} ground={ground} shade={shade}>
      <MockWindow background={bar ? '#202327' : '#fff'}>
        {bar && <WindowBar height={w * (NO3Y_WINDOW.h / NO3Y_WINDOW.w) - h} of={w} />}
        <img
          src={`${folder}/home-window.webp`}
          srcSet={`${folder}/home-window-1300.webp 1300w, ${folder}/home-window.webp ${w}w`}
          sizes={WINDOW_SIZES}
          alt={alt}
          width={w}
          height={h}
          loading="lazy"
          decoding="async"
          style={{ display: 'block', width: '100%', height: 'auto' }}
        />
      </MockWindow>
    </FloatCard>
  )
}

const COVER: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  maxWidth: 'none',
  objectFit: 'cover',
}

const CENTRE: CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}

/** A section's right side: its floating mockup, whose card (not the whole side) links to its project page where it has one. */
function Panel({ section, style }: { section: Section; style?: CSSProperties }) {
  const panel: CSSProperties = {
    position: 'relative',
    display: 'block',
    overflow: 'hidden',
    // `FLOAT_MAX_H` is a share of this box's height.
    containerType: 'size',
    ...style,
  }
  return (
    <PanelLink.Provider value={section.href ? { href: section.href, label: `Open ${section.headline}` } : null}>
      <div className="scroll-home-panel" style={panel}>
        {section.media}
      </div>
    </PanelLink.Provider>
  )
}

/* ---------------------------------------------------------------- page -- */

/**
 * Holds room for the tallest of `texts` at this style, so the copy under a
 * flipping headline doesn't jump when the new one wraps to more or fewer lines.
 */
function Reserve({ texts, style, children }: { texts: string[]; style: CSSProperties; children: ReactNode }) {
  return (
    <div style={{ display: 'grid' }}>
      {[...new Set(texts)].map((text) => (
        <span key={text} aria-hidden style={{ ...style, gridArea: '1 / 1', visibility: 'hidden' }}>
          {text}
        </span>
      ))}
      <div style={{ gridArea: '1 / 1' }}>{children}</div>
    </div>
  )
}

/** Which section crosses the window's middle line; it also sets each one's `--enter` as it scrolls in. */
function useActiveSection(ids: string[], enabled: boolean) {
  const [active, setActive] = useState(0)
  useEffect(() => {
    if (!enabled) return
    let frame = 0
    // The last `--enter` written to each section's mockup, so a frame only writes the ones that moved.
    const written = new Map<HTMLElement, string>()
    const read = () => {
      frame = 0
      const height = window.innerHeight
      const middle = height / 2
      let found = 0
      // Every read before any write, so the loop never forces a style recalc between sections.
      const tops = ids.map((id) => document.getElementById(id)?.getBoundingClientRect().top)
      ids.forEach((id, i) => {
        const top = tops[i]
        if (top === undefined) return
        if (top <= middle) found = i
        // How far in the panel has come, for its mockup's settle (`.scroll-home-lift`). Set on
        // the lift itself rather than the section, so only it restyles.
        const lift = document.getElementById(id)?.querySelector<HTMLElement>('.scroll-home-lift')
        if (!lift) return
        const enter = Math.min(1, Math.max(0, 1 - top / height)).toFixed(3)
        if (written.get(lift) === enter) return
        written.set(lift, enter)
        lift.style.setProperty('--enter', enter)
      })
      setActive(found)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [ids, enabled])
  return active
}

const SECTION_IDS = SECTIONS.map((section) => section.id)

function goTo(id: string) {
  const section = document.getElementById(id)
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  section?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })
  return section
}

/** The desktop intro is pinned. On phones its copy can run past the fold, so the arrow follows it. */
function WorkHint({ pinned = false, hidden = false }: { pinned?: boolean; hidden?: boolean }) {
  function showWork() {
    const project = goTo(SECTION_IDS[1])
    if (!project) return
    // The pinned button becomes inert on scroll. Let Tab carry on at the first project.
    project.tabIndex = -1
    project.focus({ preventScroll: true })
  }

  return (
    <button
      type="button"
      className="work-hint"
      data-pinned={pinned || undefined}
      data-texture-avoid="self"
      aria-label="Scroll to work"
      inert={hidden}
      onClick={showWork}
    >
      <ScrollArrow hidden={hidden} />
    </button>
  )
}

/** The first project's panel starts at least this far down, so there's scroll left for the slide before the headline flips at half. */
const FIRST_TOP_MIN = 0.66

/**
 * Where the first project starts and the scroll Hi's copy slides over (Dec 7 2026, the user's ask:
 * a whole screen of Hi left about 220px of scroll where nothing moved). Hi is cut short so the
 * card's top edge waits right at the window's foot, and the first pixel of scroll brings it in and
 * starts the slide, which is over as the card reaches the copy's foot, and before the headline
 * flips. The card's settle is counted (`.scroll-home-lift`: 48px low and at 94% a whole screen away).
 */
function introLayout(held: HTMLElement, still: boolean): { top: number; slide: number } {
  const height = window.innerHeight
  const card = document.getElementById(SECTION_IDS[1])?.querySelector<HTMLElement>('.scroll-home-card')?.offsetHeight ?? height * 0.65
  const foot = held.querySelector('.scroll-home-copy > :last-child')?.getBoundingClientRect().bottom ?? height * 0.7
  // The card's top edge at `y` puts its panel's top here.
  const panelAt = (y: number) => (height * (y - (height - card) / 2)) / (still ? height : height + 0.03 * card + 48)
  const top = Math.round(Math.min(height, Math.max(height * FIRST_TOP_MIN, panelAt(height))))
  const flip = top - height / 2
  return { top, slide: Math.max(height * 0.12, Math.min(top - panelAt(foot), flip - height * 0.02)) }
}

/**
 * A keyboard user scrolling (Page Down, arrows) with a Hi tab or a Career role focused would
 * lose focus to the page's top as that control is hidden or made inert. Move it to the held
 * column instead, so Tab carries on from where they were.
 */
function keepFocus(held: HTMLElement, hiding: Element | null) {
  if (!hiding || !hiding.contains(document.activeElement)) return
  if (!held.hasAttribute('tabindex')) held.tabIndex = -1
  held.focus({ preventScroll: true })
}

/** Sets Hi's height, and slides the held copy from the middle of the page to the left with the scroll (`--slide`, 0 to 1; `.scroll-home-held`). */
function useIntroSlide(still: boolean) {
  const held = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = held.current
    if (!el) return
    let frame = 0
    let written = ''
    const hi = document.getElementById(SECTION_IDS[0])
    let slideOver = 1
    const layout = () => {
      const next = introLayout(el, still)
      slideOver = next.slide
      if (hi) hi.style.height = `${next.top}px`
    }
    layout()
    const read = () => {
      frame = 0
      const t = Math.min(1, Math.max(0, window.scrollY / slideOver))
      // Under reduced motion it changes sides once, with no slide.
      const slide = (still ? Math.round(t) : t * t * (3 - 2 * t)).toFixed(4)
      if (slide === written) return
      written = slide
      el.style.setProperty('--slide', slide)
      // Hi's tabs only show while the copy is in the middle (`.hi-tabs`).
      const slid = Number(slide) > 0.02
      if (slid) keepFocus(el, el.querySelector('.hi-tabs'))
      el.toggleAttribute('data-slid', slid)
      // A picked Career or Thoughts panel fades out over the first part of the slide.
      const layer = el.querySelector<HTMLElement>('.hi-wide-layer')
      if (layer) {
        const fade = Math.max(0, 1 - Number(slide) * 2.5)
        layer.style.opacity = String(fade)
        if (fade === 0) keepFocus(el, layer)
        layer.inert = fade === 0
      }
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(read)
    }
    const measure = () => {
      layout()
      schedule()
    }
    read()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', measure)
    // The copy's height moves as the font loads, and the card's as the scrollbar takes its room.
    const observer = new ResizeObserver(measure)
    el.querySelectorAll('.scroll-home-copy').forEach((copy) => observer.observe(copy))
    const card = document.getElementById(SECTION_IDS[1])?.querySelector('.scroll-home-card')
    if (card) observer.observe(card)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', measure)
      observer.disconnect()
    }
  }, [still])
  return held
}

/**
 * The window's scrollbar takes the colors of the section on screen (Dec 5 2026):
 * a top-to-bottom gradient on its thumb, sampled off each mockup's backdrop
 * (no3y Code's gradient wallpaper, Meridial's magenta and blue, D2's yellow,
 * Synapse's purples), and Hi's the texture's leaves. Written to `--sb-1..3` on
 * the root; the look is `:root.sh-bars` in `index.css`.
 */
const SCROLLBAR_COLORS: Record<string, [string, string, string]> = {
  hi: ['#26b846', '#fcb01a', '#44aaf8'],
  'no3y-code': ['#f5dc8c', '#3fdab9', '#199dee'],
  'meridial-onboarding': ['#cb52b9', '#aa6aa4', '#7cc8f6'],
  'd2-conflux': ['#fed65a', '#f6c84a', '#e2a92e'],
  reverie: ['#7fd8ff', '#3e75f5', '#8a6cf0'],
  'meridial-apply': ['#7cc8f6', '#b9e3fd', '#cb52b9'],
  synapse: ['#c03fb4', '#9a5bc0', '#7a4f9e'],
  more: ['#f95b1c', '#fc82af', '#a174f3'],
}

/** Colors the window's scrollbar for the active section while the desktop home is up. */
function useSectionScrollbar(active: number) {
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('sh-bars')
    return () => {
      root.classList.remove('sh-bars')
      ;['--sb-1', '--sb-2', '--sb-3'].forEach((name) => root.style.removeProperty(name))
    }
  }, [])
  useEffect(() => {
    const colors = SCROLLBAR_COLORS[SECTION_IDS[active]]
    if (!colors) return
    colors.forEach((value, i) => document.documentElement.style.setProperty(`--sb-${i + 1}`, value))
  }, [active])
}

/** Everything the held headline and lines can show, so each `Reserve` holds the tallest. */
const HEADLINES = SECTIONS.map((s) => withoutPicture(s.headline))
const FIRST_LINES = SECTIONS.map((s) => s.lines[0])
const SECOND_LINES = SECTIONS.map((s) => s.lines[1])

/**
 * The smaller projects' grid: its inset from the section's sides, and its widest, which
 * grows past a laptop's 760 on a bigger screen (Dec 9 2026, the user's ask) up to 1400.
 */
const GRID_INSET = 'clamp(32px, 8%, 120px)'
const GRID_MAX = 'clamp(760px, 56vw, 1400px)'

/** The home page: the phone's or the desktop's. */
export default function ScrollHome() {
  return useIsMobile() ? <PhoneHome /> : <DesktopHome />
}

function DesktopHome() {
  const active = useActiveSection(SECTION_IDS, true)
  useSectionScrollbar(active)
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const short = useMediaQuery('(max-height: 820px)')
  const held = useIntroSlide(still)
  const section = SECTIONS[active]
  const [hiTab, setHiTab] = useState<HiTab>('about')
  // Career and Thoughts take Hi's headline's place for as long as Hi is up, a scroll
  // included: they fade as the column slides (`useIntroSlide`), and the tab is kept, so
  // back at the top the picked one is still there (Dec 9 2026, the user's ask; a scroll
  // turned the tab back to About me until then).
  const wide = active === 0 && hiTab !== 'about'
  const { headline, lines } = section

  const scrolled = useSyncExternalStore(subscribeToScroll, () => window.scrollY > 8)

  return (
    <div style={{ background: color.bg.primary, minHeight: '100vh' }}>
      <IntroTexture still={still} />
      {/* The mark holds its corner while the copy slides. */}
      <button
        type="button"
        onClick={() => goTo(SECTION_IDS[0])}
        aria-label="Back to the top"
        data-texture-avoid="self"
        style={{
          position: 'fixed',
          top: '40px',
          left: LEFT_PAD,
          zIndex: 1,
          display: 'flex',
          padding: 0,
          border: 'none',
          background: 'none',
          cursor: 'pointer',
        }}
      >
        <LeafMark size={24} />
      </button>
      <aside
        ref={held}
        className="scroll-home-held"
        data-wide={wide || undefined}
        style={{
          position: 'fixed',
          // Under the mark.
          top: '64px',
          bottom: 0,
          // Reaching `TABS_ROOM` past the window's left edge, so Hi's tabs, hanging off the
          // copy's left, are still inside it when a short window makes it scroll (and clip).
          left: `-${TABS_ROOM}`,
          // As wide as Hi's copy, over the sections' left edge; only what's in it takes the pointer.
          width: `calc(${TABS_ROOM} + ${LEFT_PAD} + max(${HI_W}, ${COPY_W}))`,
          pointerEvents: 'none',
          zIndex: 1,
          boxSizing: 'border-box',
          padding: `0 0 40px calc(${TABS_ROOM} + ${LEFT_PAD})`,
          display: 'flex',
          flexDirection: 'column',
          // A window too short for Hi's copy scrolls the column rather than clipping it. Only
          // then: the copy's closed popovers overhang it, so it would always scroll a little.
          overflowY: short && !wide ? 'auto' : undefined,
          scrollbarWidth: 'none',
        }}
      >
        <div
          style={{
            flex: '1 0 auto',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '24px',
            paddingBlock: '24px',
          }}
        >
          {/* Hi's tabs hang off this block's left, and Career and Thoughts lie over it from its top. */}
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <HiTabs tab={hiTab} onPick={setHiTab} />
          <HiWide tab={wide ? hiTab : 'about'} />
          <div className="hi-fade" inert={wide} style={{ position: 'relative', width: COPY_W, pointerEvents: 'auto' }}>
            <Reserve texts={HEADLINES} style={HEADLINE}>
              <div data-texture-avoid="text">
                <FlipText as="h1" text={headline} picture={PHOTO} link={NAME} style={HEADLINE} />
              </div>
            </Reserve>
          </div>
          <div className="hi-fade" inert={wide} style={{ width: COPY_W, display: 'flex', flexDirection: 'column', pointerEvents: 'auto' }}>
            <Reserve texts={FIRST_LINES} style={LINE}>
              <div data-texture-avoid="text">
                <FlipText as="p" text={lines[0]} style={{ ...LINE, color: color.text.primary }} />
              </div>
            </Reserve>
            <Reserve texts={SECOND_LINES} style={LINE}>
              <div data-texture-avoid="text">
                <FlipText as="p" text={lines[1]} style={{ ...LINE, color: color.text.muted }} />
              </div>
            </Reserve>
          </div>

          {/* Every section's copy in one cell, so the column holds the tallest's height and
              nothing under the headline moves as they swap. */}
          <div className="hi-fade" inert={wide} style={{ display: 'grid', marginTop: '8px' }}>
            {SECTIONS.map((s, i) => (
              <div
                key={s.id}
                className="scroll-home-copy"
                data-active={i === active || undefined}
                aria-hidden={i !== active}
                data-texture-avoid={i === 0 ? 'text' : undefined}
                style={{
                  gridArea: '1 / 1',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '20px',
                  width: i === 0 ? HI_W : COPY_W,
                  pointerEvents: 'auto',
                }}
              >
                {i === 0 ? <HiCopy tab={hiTab} /> : s.body}
              </div>
            ))}
          </div>
          </div>
        </div>

      </aside>

      <WorkHint pinned hidden={scrolled} />
      <SectionRail active={active} onPick={goTo} />

      <main style={{ marginLeft: LEFT_W }}>
        {SECTIONS.map((s, i) => (
          <section key={s.id} id={s.id} aria-label={s.label} style={s.grid ? { minHeight: '100vh' } : { height: '100vh' }}>
            {/* The section's own name for a screen reader; the held headline is the visible one. */}
            {i > 0 && <h2 className="sr-only">{s.headline}</h2>}
            {s.grid ? (
              <div
                style={{
                  minHeight: '100vh',
                  boxSizing: 'border-box',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: `64px ${GRID_INSET}`,
                }}
              >
                <div style={{ width: '100%', maxWidth: GRID_MAX }}>
                  <SmallProjects columns={3} gap="28px 16px" />
                </div>
              </div>
            ) : (
              <Panel section={s} style={{ height: '100%' }} />
            )}
          </section>
        ))}
      </main>
    </div>
  )
}

/**
 * The dash rail on the window's far left edge (Dec 4 2026, after the turn
 * markers down the side of a no3y Code thread): a short dash for each section,
 * the one on screen brighter and longer. Hovering or focusing a dash opens a
 * popover beside it with the section's picture, name and first line; a click
 * scrolls to it. The look is `.scroll-rail-*` in `index.css`.
 */
function SectionRail({ active, onPick }: { active: number; onPick: (id: string) => void }) {
  // The rail is fixed, so native lazy loading fetches every hidden preview on mount.
  // Keep each image once requested so it can fade out as the next one opens.
  const [previews, setPreviews] = useState<Set<number>>(() => new Set())
  const loadPreview = (i: number) => setPreviews((seen) => seen.has(i) ? seen : new Set(seen).add(i))
  return (
    <nav aria-label="Sections" className="scroll-rail" data-texture-avoid="buttons">
      {SECTIONS.map((s, i) => (
        <button
          key={s.id}
          type="button"
          className="scroll-rail-mark"
          aria-label={`${s.label}: ${s.lines[0]}`}
          aria-current={i === active || undefined}
          onPointerEnter={() => loadPreview(i)}
          onFocus={() => loadPreview(i)}
          onClick={() => onPick(s.id)}
        >
          <span aria-hidden className="scroll-rail-dash" />
          <span aria-hidden className="scroll-rail-pop">
            <img
              src={previews.has(i) ? s.thumb.src : undefined}
              alt=""
              loading="lazy"
              decoding="async"
              style={{ objectPosition: s.thumb.position }}
            />
            <span className="scroll-rail-pop-text">
              <span className="scroll-rail-pop-title">
                <span className="scroll-rail-pop-index">{String(i + 1).padStart(2, '0')}</span>
                {s.label}
              </span>
              <span className="scroll-rail-pop-line">{s.lines[0]}</span>
            </span>
          </span>
        </button>
      ))}
    </nav>
  )
}

/* --------------------------------------------------------------- phone -- */

/** A phone's mockup fills the text's width, its panel the card's own shape with nothing round it. */
const PHONE_PANEL = {
  aspectRatio: String(CARD_RATIO),
  '--sh-float-inset': '0px',
  '--sh-float-max-h': '100cqh',
} as CSSProperties

/**
 * Hi's gaps on a phone (Dec 23 2026, the user's ask: more room round the intro): the tabs to
 * the headline, the headline to its two lines, and the lines to the copy. The tabs' own 8px
 * bottom margin (`.hi-tabs[data-row]`) counts toward the first.
 */
const HI_PHONE_GAPS = { tabs: 40, lines: 24, body: 40 }

/** `top` sits over the headline (Hi's tabs), and `body` stands in for the section's own (Hi's copy). */
function PhoneSection({ section, first, showHeading, top, body }: {
  section: Section
  first: boolean
  showHeading: boolean
  top?: ReactNode
  body?: ReactNode
}) {
  const [ref, inView] = useInView<HTMLElement>()
  const shown = first || inView
  // A project's mockup comes right under its title and lines, ahead of the rest (Dec 6 2026, the
  // user's ask). The grid and the pager are long, so they stay under the copy.
  const mockup = !section.grid && section.phoneMedia === undefined
  return (
    <section ref={ref} id={section.id} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: first ? 0 : '16px', padding: '0 20px' }}>
        {top && <div style={{ marginBottom: HI_PHONE_GAPS.tabs - 8 }}>{top}</div>}
        {showHeading && (
          <>
            <Reserve texts={[withoutPicture(section.headline)]} style={{ ...HEADLINE, fontSize: '24px' }}>
              <FlipText
                as={first ? 'h1' : 'h2'}
                text={shown ? section.headline : ''}
                picture={PHOTO}
                link={NAME}
                style={{ ...HEADLINE, fontSize: '24px' }}
              />
            </Reserve>
            <div style={first ? { marginTop: HI_PHONE_GAPS.lines, marginBottom: HI_PHONE_GAPS.body } : undefined}>
              <p style={{ ...LINE, color: color.text.primary }}>{section.lines[0]}</p>
              <p style={{ ...LINE, color: color.text.muted }}>{section.lines[1]}</p>
            </div>
          </>
        )}
        {mockup && <Panel section={section} style={PHONE_PANEL} />}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>{body ?? section.body}</div>
      </div>
      {first && <WorkHint />}
      {section.grid ? (
        <div style={{ padding: '0 20px' }}>
          <SmallProjects columns={2} gap="20px 12px" />
        </div>
      ) : (
        section.phoneMedia && <div style={{ padding: '0 20px' }}>{section.phoneMedia}</div>
      )}
    </section>
  )
}

function PhoneHome() {
  const [hiTab, setHiTab] = useState<HiTab>('about')
  return (
    <div style={{ background: color.bg.primary, minHeight: '100vh', paddingTop: '24px', paddingBottom: '64px' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 20px',
          marginBottom: '32px',
        }}
      >
        <LeafMark size={24} />
        <ThemeToggle inline />
      </header>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '72px' }}>
        {SECTIONS.map((section, i) => (
          <PhoneSection
            key={section.id}
            section={section}
            first={i === 0}
            showHeading={i !== 0 || hiTab === 'about'}
            top={i === 0 ? <HiTabs tab={hiTab} onPick={setHiTab} row /> : undefined}
            body={i === 0 ? <HiCopy tab={hiTab} phone /> : undefined}
          />
        ))}
      </div>
    </div>
  )
}
