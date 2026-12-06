import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowRight, ArrowUp, ArrowUpRight } from '@phosphor-icons/react'
import AppLink from '../AppLink'
import { resolvePalette, type ButtonVariant } from '../design-system/buttonStyles'
import { color, control, radius, space, type } from '../design-system/tokens'
import {
  APPLY_CARD,
  NO3Y_CARD,
  ONBOARDING_CARD,
  STAT_BUILDER_CARD,
  SYNAPSE_CARD,
  WORK_FILTERS,
  type WorkCard,
} from '../data/workCards'
import { SmallProjectGrid } from './HomeProjects'
import { useIsMobile } from '../hooks/useIsMobile'
import { useInView } from '../hooks/useInView'
import { useMediaQuery } from '../hooks/useMediaQuery'
import ContactButtons from './ContactButtons'
import ContactMenu from './ContactMenu'
import FlipText from './FlipText'
import { HeroParagraphs } from './Hero'
import LeafMark from './LeafMark'
import ThemeToggle from './ThemeToggle'
import { TextureCanvas } from './PixelTexture'
import { Lockup } from './brand/BrandArt'
import { LANDING_SETTINGS } from '../textureSettings'

/*
  The scrolling home page (Dec 4 2026, `HOME_STYLE = 'scroll'`): one page, no
  tabs. On a desktop the copy is held on the left (`position: fixed`: the
  html / body `overflow-x: hidden` makes body a scroll container, which stops
  `sticky` from sticking) while the sections scroll past on the right, each one
  the window's full height with its mockup floating in it as a card on its own
  backdrop, on the page's own ground. As a section reaches the middle of the
  window the left side's headline and its two lines flip to that section's
  like a departures board (`FlipText`), and the body under them cross-fades. The project pages are unchanged: each section
  links to its own.

  A phone has no room for a held column, so each section stacks its copy over
  its mockup, the headline flipping in from blank as it comes into view.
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
/** The copy's measure inside it. */
const COPY_MAX = 'var(--sh-copy-max)'

/**
 * How much of Hi's copy the scrolling home shows (Dec 4 2026): `short` is one
 * sentence of it; `some` (the default since the user wanted more of it back)
 * is the first paragraph, on how I work, and the third, on gaming and the tool
 * I built, with their project popovers; `full` is all three with the contact
 * pills, as the tabbed home has them.
 */
const HI_COPY = 'some' as 'short' | 'some' | 'full'
/** The left column's own right gutter, before the mockups start. */
const LEFT_GAP = 'var(--sh-left-gap)'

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

/** A project's own color for its section's button: the fill, its hover step, and the label on it. */
type Accent = { fill: string; hover: string; ink: string }

/**
 * Each project's button color, the accent its own page puts on Contact (Meridial's magenta
 * on both of its studies, D2 Conflux's gold with dark ink, Synapse's pink). no3y Code's
 * page keeps the site's orange, so its purple is read off the home backdrop's own purple
 * (#a174f3), taken a step deeper so white reads on it.
 */
const ACCENTS = {
  no3y: { fill: '#8b5cf0', hover: '#7a4bdf', ink: '#ffffff' },
  meridial: { fill: '#cb52b9', hover: '#b5449f', ink: '#ffffff' },
  d2: { fill: '#f6de62', hover: '#ebd047', ink: '#0f0e0e' },
  synapse: { fill: '#c03fb4', hover: '#a3339a', ink: '#ffffff' },
} satisfies Record<string, Accent>

type Section = {
  id: string
  /** Its name in the dash rail's popover. */
  label: string
  /** The dash rail popover's picture (16:9, cropped to fill). */
  thumb: { src: string; position?: string }
  headline: string
  /** Under the headline: the first on the primary ink, the second muted. */
  lines: [string, string]
  body: ReactNode
  /** What fills the right side. */
  media: ReactNode
  /** The right side is the grid of smaller projects (`SmallProjectGrid`) rather than one mockup. */
  grid?: boolean
  /** Its project page, if it has one. */
  href?: string
}

const SECTIONS: Section[] = [
  {
    id: 'hi',
    label: 'Hi',
    thumb: { src: '/profile.webp', position: '50% 30%' },
    headline: 'Hi, I’m Noah',
    lines: ['Product Designer &', 'Design Engineer x Builder x Diva'],
    body:
      HI_COPY === 'full' ? (
        <>
          <HeroParagraphs maxWidth={COPY_MAX} fontSize="var(--sh-body)" color={color.text.secondary} />
          <ContactButtons calm={false} />
        </>
      ) : HI_COPY === 'some' ? (
        <HeroParagraphs maxWidth={COPY_MAX} include={[0, 2]} fontSize="var(--sh-body)" color={color.text.secondary} />
      ) : (
        <p style={BODY}>
          I have multiple years of experience using data, UX research, and empathy to solve business
          problems with product design.
        </p>
      ),
    media: <IntroMedia />,
  },
  {
    id: 'no3y-code',
    // Spelled "Noey Code" on this page, at the user's ask (the project page and cards keep no3y).
    label: 'Noey Code',
    thumb: { src: '/work/no3y-code/hero-flat-solo-1280.webp' },
    headline: 'Noey Code',
    lines: [NO3Y_CARD.subtitle, 'Fork of T3 Code · 2026'],
    body: (
      <>
        {/* The first paragraph of the project page's "What I wanted" (`showcase.copy` in
            `projects.ts`), copied rather than imported so the home bundle doesn't load
            every project's copy. Keep the two in step. */}
        <p style={BODY}>
          As I moved into using LLMs and agentic coding tools more and more for design work, I
          wanted to design my own. I forked an open source project that I liked functionally, but
          wanted to make huge improvements to UX and UI-wise.
        </p>
        <Tags items={['Design systems', 'Dev tooling', 'Design tooling']} />
        <Actions>
          <PillLink href={NO3Y_CARD.href} label="View project" variant="primary" accent={ACCENTS.no3y} />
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
          <PillLink href={ONBOARDING_CARD.href} label="View case study" variant="primary" accent={ACCENTS.meridial} />
        </Actions>
      </>
    ),
    media: <CardMedia card={ONBOARDING_CARD} ground="#aa6aa4" />,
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
          <PillLink href={STAT_BUILDER_CARD.href} label="View project" variant="primary" accent={ACCENTS.d2} />
          {STAT_BUILDER_CARD.extra?.href && <PillLink href={STAT_BUILDER_CARD.extra.href} label={STAT_BUILDER_CARD.extra.label} />}
        </Actions>
      </>
    ),
    media: <D2Media />,
    href: STAT_BUILDER_CARD.href,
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
          <PillLink href={APPLY_CARD.href} label="View case study" variant="primary" accent={ACCENTS.meridial} />
        </Actions>
      </>
    ),
    media: <CardMedia card={APPLY_CARD} ground="#d3efff" />,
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
          <PillLink href={SYNAPSE_CARD.href} label="View case study" variant="primary" accent={ACCENTS.synapse} />
        </Actions>
      </>
    ),
    media: <CardMedia card={SYNAPSE_CARD} ground="#7a4f9e" />,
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

/** The projects the last section's grid shows: everything that isn't one of the sections above. */
const SECTION_HREFS = new Set(SECTIONS.map((s) => s.href).filter(Boolean))
const SMALL_CARDS = WORK_FILTERS[0].cards.filter((card) => !SECTION_HREFS.has(card.href))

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
 * A link on the system's pill: `primary` for a section's one way into its
 * project, ghost for the rest. Hand-built because `Button` renders a
 * `<button>`; an in-app href routes through `AppLink`, anything else opens a tab.
 */
function PillLink({
  href,
  label,
  variant = 'ghost',
  accent,
}: {
  href: string
  label: string
  variant?: ButtonVariant
  /** Fills the pill in its project's own color in place of the system's palette. */
  accent?: Accent
}) {
  const [hovered, setHovered] = useState(false)
  const system = resolvePalette(variant, hovered ? 'hover' : 'default')
  const palette = accent
    ? { background: hovered ? accent.hover : accent.fill, borderColor: hovered ? accent.hover : accent.fill, color: accent.ink }
    : system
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
    ...type['label-l'],
    fontSize: 'var(--sh-label)',
    textDecoration: 'none',
    whiteSpace: 'nowrap',
    transition: 'background 150ms ease, border-color 150ms ease',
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
  container, the window's height on a desktop and a square on a phone).
*/
const FLOAT_INSET = 'var(--sh-float-inset)'
const FLOAT_MAX_H = 'var(--sh-float-max-h)'

/** A mockup's card: `ratio` is its width over its height. */
/**
 * The project page a section's card opens, handed down from `Panel`, so the
 * link is the card itself rather than the whole section around it.
 */
const PanelLink = createContext<{ href: string; label: string } | null>(null)

function FloatCard({ ratio, ground, children }: { ratio: number; ground: string; children: ReactNode }) {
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
  }
  const inside = (
    <>
      {children}
      {/* A light inner edge round the backdrop, drawn over what's in it. */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          boxShadow: 'inset 0 0 0 2px rgb(255 255 255 / 0.4)',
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

/**
 * Hi's mockup (Dec 4 2026, in place of the polaroid): the intro's lockup, the
 * four-leaf mark and "no3y", over the home texture's follow blob, which chases
 * the pointer round the card and presses up against the lockup rather than
 * running under it (`avoid`). The texture is the Landing preset on the page's
 * own ground. It never reads the stored pause, since this page has no button
 * to play it again.
 */
function IntroMedia() {
  return (
    <FloatCard ratio={4 / 5} ground={color.bg.primary}>
      <TextureCanvas
        {...LANDING_SETTINGS}
        mirror
        fill
        follow
        avoid="[data-hi-lockup]"
        label="A blob of pixel faces, leaves and shapes that follows the pointer, round the no3y logo"
        wrapStyle={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      />
      <div style={{ ...CENTRE, pointerEvents: 'none' }}>
        <div data-hi-lockup data-texture-avoid="self" style={{ color: color.text.primary }}>
          <Lockup square={4} />
        </div>
      </div>
    </FloatCard>
  )
}

/*
  The Flat Glass window alone, `hero-flat-window.webp` (1976 × 1283, on
  transparency with its drop baked round it), cut to the window's own box
  (measured off its alpha: 18, 19, 1940 × 1245) so the baked drop can't show
  its edges on a new ground; the card draws its own. The clip rounds at 24,
  the window's own corner (a 40 clip rounded it well past its real shape).
*/
const NO3Y_WINDOW = { x: 18, y: 19, w: 1940, h: 1245, imageW: 1976, imageH: 1283, corner: 24 }

/**
 * no3y Code's mockup: the page's hero window on the fluted pink, yellow and
 * purple gradient the user picked for the home page (Dec 4 2026,
 * `home-backdrop.webp`, lossless).
 */
function No3yMedia() {
  const win = NO3Y_WINDOW
  // The backdrop at its own 2000 × 1293, uncropped, so the window has room above and below.
  return (
    <FloatCard ratio={2000 / 1293} ground="#5a2a55">
      <img
        src="/work/no3y-code/home-backdrop.webp"
        srcSet="/work/no3y-code/home-backdrop-1200.webp 1200w, /work/no3y-code/home-backdrop.webp 2000w"
        sizes="(max-width: 900px) 90vw, 55vw"
        alt=""
        width={2000}
        height={1293}
        loading="lazy"
        decoding="async"
        style={COVER}
      />
      <div style={CENTRE}>
        <div
          style={{
            position: 'relative',
            width: '76%',
            aspectRatio: `${win.w} / ${win.h}`,
            overflow: 'hidden',
            borderRadius: `${(win.corner / win.w) * 100}% / ${(win.corner / win.h) * 100}%`,
            // A macOS window's dark outer hairline, then its drop.
            boxShadow: '0 0 0 1px rgb(0 0 0 / 0.3), 0 24px 60px rgb(0 0 0 / 0.35), 0 6px 18px rgb(0 0 0 / 0.2)',
          }}
        >
          <img
            src="/work/no3y-code/hero-flat-window.webp"
            alt={NO3Y_CARD.art.alt}
            width={win.imageW}
            height={win.imageH}
            loading="lazy"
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
    </FloatCard>
  )
}

/** The D2 Conflux capture's size: the app at 1600 × 1000, shot at 2x. */
const D2_SHOT = { w: 1600, h: 1000 }
/** How much of its height the window shows: the foot (the masterwork total) is cut off. */
const D2_VIEW_H = 920
/** Its browser bar's height, in the capture's CSS px. */
const D2_BAR = 36

/**
 * D2 Conflux as the whole app (Dec 5 2026): the stat optimizer captured off the real
 * app (the verify-d2 harness: stubbed backend, synthetic profile, no real account;
 * `~/.t3-fork/scratch/d2-home-capture/optimizer.mjs`) set up as the user plays it: a
 * Warlock with Mataiodoxía and the Hezen Lords set (added to the synthetic profile with
 * their stats and masterwork, plus a second pair of gloves so two builds qualify), the
 * Collective Power set bonus required, Grenade 90, Super 150, Class 30 and Weapons 180
 * targets and three major mods, the second build open, and the user's emblems (Prismatic
 * Inferno, Timeline's Blade), in a slim dark browser window on the D2 yellow, its foot
 * cropped off.
 * The window is laid out in `cqw` so its bar scales with it.
 */
function D2Media() {
  const total = D2_VIEW_H + D2_BAR
  const unit = (px: number) => `${(px / D2_SHOT.w) * 100}cqw`
  // Taller than the other cards' backdrop, with the window larger on it (Dec 5 2026).
  return (
    <FloatCard ratio={1.42} ground="radial-gradient(120% 100% at 25% 15%, #ffe68c, #fed65a 55%, #f0bb36)">
      <div style={CENTRE}>
        <div
          style={{
            position: 'relative',
            width: '86%',
            aspectRatio: `${D2_SHOT.w} / ${total}`,
            containerType: 'inline-size',
            overflow: 'hidden',
            borderRadius: `${(12 / D2_SHOT.w) * 100}% / ${(12 / total) * 100}%`,
            background: '#20242b',
            boxShadow: '0 0 0 1px rgb(0 0 0 / 0.3), 0 24px 60px rgb(80 50 0 / 0.3), 0 6px 18px rgb(80 50 0 / 0.18)',
          }}
        >
          <div
            aria-hidden
            style={{
              height: unit(D2_BAR),
              display: 'flex',
              alignItems: 'center',
              gap: unit(8),
              padding: `0 ${unit(14)}`,
              boxSizing: 'border-box',
            }}
          >
            {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
              <span key={c} style={{ width: unit(11), height: unit(11), borderRadius: '50%', background: c }} />
            ))}
            <span
              style={{
                margin: '0 auto',
                width: unit(420),
                height: unit(22),
                borderRadius: unit(6),
                background: 'rgb(255 255 255 / 0.07)',
                color: 'rgb(255 255 255 / 0.6)',
                fontSize: unit(12),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              d2conflux.com
            </span>
            {/* Balances the lights, so the address sits centred. */}
            <span style={{ width: unit(49) }} />
          </div>
          <img
            src="/work/stat-builder/home-optimizer.webp"
            srcSet="/work/stat-builder/home-optimizer-1600.webp 1600w, /work/stat-builder/home-optimizer.webp 3200w"
            sizes="(max-width: 900px) 90vw, 50vw"
            alt="D2 Conflux's stat optimizer on a Warlock: Grenade 90, Super 150, Class 30 and Weapons 180 targets, three major mods, Mataiodoxía and the Hezen Lords set required, and the second of two builds opened: Mataiodoxía with four Hezen Lords pieces, their stats, mods, tuning and the masterwork left to finish"
            width={3200}
            height={2000}
            loading="lazy"
            decoding="async"
            style={{ display: 'block', width: '100%', height: 'auto' }}
          />
          <div
            aria-hidden
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 'inherit',
              boxShadow: 'inset 0 0 0 1px rgb(255 255 255 / 0.12)',
              pointerEvents: 'none',
            }}
          />
        </div>
      </div>
    </FloatCard>
  )
}

/**
 * A project's card art floating on its own ground: the whole 1810 × 1000
 * export (not the zoomed crop the bento shows), its window running off the
 * card's foot.
 */
function CardMedia({ card, ground }: { card: WorkCard; ground: string }) {
  const art = card.art.whole ?? card.art
  return (
    <FloatCard ratio={1810 / 1000} ground={ground}>
      <img
        src={art.src}
        srcSet={art.srcSet}
        sizes="(max-width: 900px) 90vw, 55vw"
        alt={card.art.alt}
        width={1810}
        height={1000}
        loading="lazy"
        decoding="async"
        style={COVER}
      />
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

/**
 * The window's scrollbar takes the colors of the section on screen (Dec 5 2026):
 * a top-to-bottom gradient on its thumb, sampled off each mockup's backdrop
 * (no3y Code's gradient wallpaper, Meridial's magenta and blue, D2's yellow,
 * Synapse's purples), and Hi's the texture's leaves. Written to `--sb-1..3` on
 * the root; the look is `:root.sh-bars` in `index.css`.
 */
const SCROLLBAR_COLORS: Record<string, [string, string, string]> = {
  hi: ['#26b846', '#fcb01a', '#44aaf8'],
  'no3y-code': ['#a174f3', '#fda57d', '#fdd17a'],
  'meridial-onboarding': ['#cb52b9', '#aa6aa4', '#7cc8f6'],
  'd2-conflux': ['#fed65a', '#f6c84a', '#e2a92e'],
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
const HEADLINES = [...SECTIONS.map((s) => s.headline), ...SMALL_CARDS.map((c) => c.title)]
const FIRST_LINES = [...SECTIONS.map((s) => s.lines[0]), ...SMALL_CARDS.map((c) => c.subtitle)]
const SECOND_LINES = [...SECTIONS.map((s) => s.lines[1]), ...SMALL_CARDS.map((c) => (c.tags ?? []).join(' · '))]

/** The smaller projects' grid: its inset from the section's sides, and its widest. */
const GRID_INSET = 'clamp(32px, 8%, 120px)'
const GRID_MAX = 760

export default function ScrollHome() {
  const isMobile = useIsMobile()
  return isMobile ? <PhoneHome /> : <DesktopHome />
}

function DesktopHome() {
  const active = useActiveSection(SECTION_IDS, true)
  useSectionScrollbar(active)
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const short = useMediaQuery('(max-height: 820px)')
  const section = SECTIONS[active]
  // In the smaller projects' grid, the card under the pointer (or focus) takes the
  // headline and lines over: its name, what it is, and its tags.
  const [hovered, setHovered] = useState<WorkCard | null>(null)
  const shown = section.grid && hovered ? hovered : null
  const headline = shown ? shown.title : section.headline
  const lines: [string, string] = shown ? [shown.subtitle, (shown.tags ?? []).join(' · ')] : section.lines

  const goTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })

  return (
    <div style={{ background: color.bg.primary, minHeight: '100vh' }}>
      <aside
        style={{
          position: 'fixed',
          top: 0,
          bottom: 0,
          left: 0,
          width: LEFT_W,
          zIndex: 1,
          boxSizing: 'border-box',
          padding: `40px ${LEFT_GAP} 40px ${LEFT_PAD}`,
          display: 'flex',
          flexDirection: 'column',
          background: color.bg.primary,
          // A window too short for Hi's copy scrolls the column rather than clipping it. Only
          // then: the copy's closed popovers overhang it, so it would always scroll a little.
          overflowY: short ? 'auto' : undefined,
          scrollbarWidth: 'none',
        }}
      >
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: space.lg }}>
          <button
            type="button"
            onClick={() => goTo(SECTION_IDS[0])}
            aria-label="Back to the top"
            style={{ display: 'flex', padding: 0, border: 'none', background: 'none', cursor: 'pointer' }}
          >
            <LeafMark size={24} />
          </button>
          <ContactMenu />
        </header>

        <div
          style={{
            flex: '1 0 auto',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '24px',
            maxWidth: COPY_MAX,
            paddingBlock: '24px',
          }}
        >
          <Reserve texts={HEADLINES} style={HEADLINE}>
            <FlipText as="h1" text={headline} style={HEADLINE} />
          </Reserve>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <Reserve texts={FIRST_LINES} style={LINE}>
              <FlipText as="p" text={lines[0]} style={{ ...LINE, color: color.text.primary }} />
            </Reserve>
            <Reserve texts={SECOND_LINES} style={LINE}>
              <FlipText as="p" text={lines[1]} style={{ ...LINE, color: color.text.muted }} />
            </Reserve>
          </div>

          {/* Every section's copy in one cell, so the column holds the tallest's height and
              nothing under the headline moves as they swap. */}
          <div style={{ display: 'grid', marginTop: '8px' }}>
            {SECTIONS.map((s, i) => (
              <div
                key={s.id}
                className="scroll-home-copy"
                data-active={i === active || undefined}
                aria-hidden={i !== active}
                style={{ gridArea: '1 / 1', display: 'flex', flexDirection: 'column', gap: '20px' }}
              >
                {s.body}
              </div>
            ))}
          </div>
        </div>

      </aside>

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
                  padding: `96px ${GRID_INSET}`,
                }}
              >
                <div style={{ width: '100%', maxWidth: GRID_MAX }}>
                  <SmallProjectGrid columns={3} onHover={setHovered} />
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
  return (
    <nav aria-label="Sections" className="scroll-rail">
      {SECTIONS.map((s, i) => (
        <button
          key={s.id}
          type="button"
          className="scroll-rail-mark"
          aria-label={`${s.label}: ${s.lines[0]}`}
          aria-current={i === active || undefined}
          onClick={() => onPick(s.id)}
        >
          <span aria-hidden className="scroll-rail-dash" />
          <span aria-hidden className="scroll-rail-pop">
            <img
              src={s.thumb.src}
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

function PhoneSection({ section, first }: { section: Section; first: boolean }) {
  const [ref, inView] = useInView<HTMLElement>()
  const shown = first || inView
  return (
    <section ref={ref} id={section.id} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '0 20px' }}>
        <Reserve texts={[section.headline]} style={{ ...HEADLINE, fontSize: '32px' }}>
          <FlipText as={first ? 'h1' : 'h2'} text={shown ? section.headline : ''} style={{ ...HEADLINE, fontSize: '32px' }} />
        </Reserve>
        <div>
          <p style={{ ...LINE, color: color.text.primary }}>{section.lines[0]}</p>
          <p style={{ ...LINE, color: color.text.muted }}>{section.lines[1]}</p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>{section.body}</div>
      </div>
      {section.grid ? (
        <div style={{ padding: '0 20px' }}>
          <SmallProjectGrid columns={2} gap="12px" />
        </div>
      ) : (
        <Panel section={section} style={{ aspectRatio: '1 / 1' }} />
      )}
    </section>
  )
}

function PhoneHome() {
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
        <div style={{ display: 'flex', alignItems: 'center', gap: space.sm }}>
          <ThemeToggle inline />
          <ContactMenu />
        </div>
      </header>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '72px' }}>
        {SECTIONS.map((section, i) => (
          <PhoneSection key={section.id} section={section} first={i === 0} />
        ))}
      </div>
    </div>
  )
}
